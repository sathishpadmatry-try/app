from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'bharatpos')]

# Create the main app
app = FastAPI(title="BharatPOS API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class UserRole(str, Enum):
    ADMIN = "Admin"
    CASHIER = "Cashier"
    WAITER = "Waiter"
    KITCHEN = "Kitchen"

# Models
class UserMaster(BaseModel):
    code: str
    name: str
    username: str
    password: str
    role: UserRole
    status: bool = True

class LoginRequest(BaseModel):
    username: str
    password: str

class CompanyMaster(BaseModel):
    name: str
    address1: str
    address2: str
    address3: str
    gstNumber: str
    isGstEnabled: bool = True
    showItemTaxDetails: bool = True

class HSNMaster(BaseModel):
    code: str
    hsnNumber: str
    gstValue: float
    status: bool = True

class ModeMaster(BaseModel):
    code: str
    name: str
    status: bool = True

class GroupMaster(BaseModel):
    code: str
    name: str
    status: bool = True

class KitchenMaster(BaseModel):
    code: str
    name: str
    printerIp: str
    printKOT: bool = True
    printBill: bool = False
    copies: int = 1
    status: bool = True

class ItemMaster(BaseModel):
    code: str
    name: str
    groupCode: str
    kitchenCode: str
    rates: Dict[str, Any]
    hsnCode: str
    gstRate: float
    status: bool = True

class TableMaster(BaseModel):
    code: str
    name: str
    modeCode: str
    status: bool = True

class WaiterMaster(BaseModel):
    code: str
    name: str
    phone: str
    status: bool = True

class CaptainMaster(BaseModel):
    code: str
    name: str
    phone: str
    username: str
    password: Optional[str] = None
    status: bool = True

class OrderItem(BaseModel):
    id: str
    itemCode: str
    name: str
    qty: float
    rate: float
    hsn: str
    gstPercent: float
    kitchenCode: str
    isKOTPrinted: bool = False

class Order(BaseModel):
    id: str
    billNo: int
    dailyNo: int
    tableCode: str
    waiterCode: str
    modeCode: str
    items: List[OrderItem]
    status: str  # 'Open', 'Closed', 'Cancelled'
    createdAt: float
    closedAt: Optional[float] = None
    totalAmount: float
    taxAmount: float
    roundOff: float
    paymentMode: Optional[str] = None

# Helper function to exclude _id from MongoDB
def exclude_id(doc):
    if doc and '_id' in doc:
        del doc['_id']
    return doc

# Initialize default data
async def init_default_data():
    # Check if data exists
    user_count = await db.users.count_documents({})
    if user_count == 0:
        # Insert default users
        default_users = [
            {"code": "1", "name": "Administrator", "username": "ADMIN", "password": "nssoft", "role": "Admin", "status": True},
            {"code": "2", "name": "Cashier User", "username": "CASHIER", "password": "cash123", "role": "Cashier", "status": True}
        ]
        await db.users.insert_many(default_users)
    
    company_count = await db.company.count_documents({})
    if company_count == 0:
        default_company = {
            "name": "N. PADMA CAAFE",
            "address1": "123, Food Street, Bangalore",
            "address2": "Karnataka - 560001",
            "address3": "Ph: 98765 43210",
            "gstNumber": "33AAVFN7012N1ZS",
            "isGstEnabled": True,
            "showItemTaxDetails": True
        }
        await db.company.insert_one(default_company)
    
    # Initialize other default data
    if await db.modes.count_documents({}) == 0:
        await db.modes.insert_many([
            {"code": "1", "name": "DINING", "status": True},
            {"code": "2", "name": "PARCEL", "status": True}
        ])
    
    if await db.groups.count_documents({}) == 0:
        await db.groups.insert_many([
            {"code": "1", "name": "STARTERS", "status": True},
            {"code": "2", "name": "MAIN COURSE", "status": True},
            {"code": "3", "name": "BEVERAGES", "status": True}
        ])
    
    if await db.hsn.count_documents({}) == 0:
        await db.hsn.insert_many([
            {"code": "1", "hsnNumber": "2106", "gstValue": 5, "status": True},
            {"code": "2", "hsnNumber": "2202", "gstValue": 12, "status": True}
        ])
    
    if await db.kitchens.count_documents({}) == 0:
        await db.kitchens.insert_many([
            {"code": "1", "name": "Main Kitchen", "printerIp": "192.168.1.100", "printKOT": True, "printBill": False, "copies": 1, "status": True},
            {"code": "2", "name": "Billing Counter", "printerIp": "192.168.1.102", "printKOT": False, "printBill": True, "copies": 1, "status": True}
        ])
    
    if await db.items.count_documents({}) == 0:
        await db.items.insert_many([
            {"code": "1", "name": "Paneer Tikka", "groupCode": "1", "kitchenCode": "1", "hsnCode": "1", "gstRate": 5, "rates": {"1": 220, "2": 200}, "status": True},
            {"code": "2", "name": "Butter Chicken", "groupCode": "2", "kitchenCode": "1", "hsnCode": "1", "gstRate": 5, "rates": {"1": 350, "2": 320}, "status": True}
        ])
    
    if await db.tables.count_documents({}) == 0:
        tables = [{"code": str(i+1), "name": f"Table {i+1}", "modeCode": "1", "status": True} for i in range(5)]
        await db.tables.insert_many(tables)
    
    if await db.waiters.count_documents({}) == 0:
        await db.waiters.insert_many([
            {"code": "1", "name": "PANDIYAN R", "phone": "9876543210", "status": True},
            {"code": "2", "name": "VINOTH", "phone": "9876543211", "status": True}
        ])
    
    if await db.captains.count_documents({}) == 0:
        await db.captains.insert_many([
            {"code": "1", "name": "Suresh Raina", "phone": "9876543212", "username": "suresh", "password": "123", "status": True}
        ])

# Authentication
@api_router.post("/login")
async def login(request: LoginRequest):
    user = await db.users.find_one(
        {"username": request.username.upper(), "password": request.password, "status": True},
        {"_id": 0}
    )
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return {"name": user["name"], "role": user["role"]}

# Users CRUD
@api_router.get("/users", response_model=List[UserMaster])
async def get_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.post("/users")
async def create_user(user: UserMaster):
    await db.users.insert_one(user.dict())
    return {"message": "User created successfully"}

@api_router.put("/users")
async def update_users(users: List[UserMaster]):
    await db.users.delete_many({})
    if users:
        await db.users.insert_many([u.dict() for u in users])
    return {"message": "Users updated successfully"}

# Company
@api_router.get("/company")
async def get_company():
    company = await db.company.find_one({}, {"_id": 0})
    return company or {}

@api_router.put("/company")
async def update_company(company: CompanyMaster):
    await db.company.delete_many({})
    await db.company.insert_one(company.dict())
    return {"message": "Company updated successfully"}

# HSN Master
@api_router.get("/hsn", response_model=List[HSNMaster])
async def get_hsn():
    hsn_list = await db.hsn.find({}, {"_id": 0}).to_list(1000)
    return hsn_list

@api_router.put("/hsn")
async def update_hsn(hsn_list: List[HSNMaster]):
    await db.hsn.delete_many({})
    if hsn_list:
        await db.hsn.insert_many([h.dict() for h in hsn_list])
    return {"message": "HSN updated successfully"}

# Modes
@api_router.get("/modes", response_model=List[ModeMaster])
async def get_modes():
    modes = await db.modes.find({}, {"_id": 0}).to_list(1000)
    return modes

@api_router.put("/modes")
async def update_modes(modes: List[ModeMaster]):
    await db.modes.delete_many({})
    if modes:
        await db.modes.insert_many([m.dict() for m in modes])
    return {"message": "Modes updated successfully"}

# Groups
@api_router.get("/groups", response_model=List[GroupMaster])
async def get_groups():
    groups = await db.groups.find({}, {"_id": 0}).to_list(1000)
    return groups

@api_router.put("/groups")
async def update_groups(groups: List[GroupMaster]):
    await db.groups.delete_many({})
    if groups:
        await db.groups.insert_many([g.dict() for g in groups])
    return {"message": "Groups updated successfully"}

# Kitchens
@api_router.get("/kitchens", response_model=List[KitchenMaster])
async def get_kitchens():
    kitchens = await db.kitchens.find({}, {"_id": 0}).to_list(1000)
    return kitchens

@api_router.put("/kitchens")
async def update_kitchens(kitchens: List[KitchenMaster]):
    await db.kitchens.delete_many({})
    if kitchens:
        await db.kitchens.insert_many([k.dict() for k in kitchens])
    return {"message": "Kitchens updated successfully"}

# Items
@api_router.get("/items", response_model=List[ItemMaster])
async def get_items():
    items = await db.items.find({}, {"_id": 0}).to_list(1000)
    return items

@api_router.put("/items")
async def update_items(items: List[ItemMaster]):
    await db.items.delete_many({})
    if items:
        await db.items.insert_many([i.dict() for i in items])
    return {"message": "Items updated successfully"}

# Tables
@api_router.get("/tables", response_model=List[TableMaster])
async def get_tables():
    tables = await db.tables.find({}, {"_id": 0}).to_list(1000)
    return tables

@api_router.put("/tables")
async def update_tables(tables: List[TableMaster]):
    await db.tables.delete_many({})
    if tables:
        await db.tables.insert_many([t.dict() for t in tables])
    return {"message": "Tables updated successfully"}

# Waiters
@api_router.get("/waiters", response_model=List[WaiterMaster])
async def get_waiters():
    waiters = await db.waiters.find({}, {"_id": 0}).to_list(1000)
    return waiters

@api_router.put("/waiters")
async def update_waiters(waiters: List[WaiterMaster]):
    await db.waiters.delete_many({})
    if waiters:
        await db.waiters.insert_many([w.dict() for w in waiters])
    return {"message": "Waiters updated successfully"}

# Captains
@api_router.get("/captains", response_model=List[CaptainMaster])
async def get_captains():
    captains = await db.captains.find({}, {"_id": 0}).to_list(1000)
    return captains

@api_router.put("/captains")
async def update_captains(captains: List[CaptainMaster]):
    await db.captains.delete_many({})
    if captains:
        await db.captains.insert_many([c.dict() for c in captains])
    return {"message": "Captains updated successfully"}

# Orders
@api_router.get("/orders", response_model=List[Order])
async def get_orders():
    orders = await db.orders.find({}, {"_id": 0}).to_list(10000)
    return orders

@api_router.post("/orders")
async def save_order(order: Order):
    existing = await db.orders.find_one({"id": order.id}, {"_id": 0})
    if existing:
        await db.orders.update_one({"id": order.id}, {"$set": order.dict()})
    else:
        await db.orders.insert_one(order.dict())
    return {"message": "Order saved successfully"}

@api_router.get("/orders/next-bill-no")
async def get_next_bill_no():
    orders = await db.orders.find({}, {"billNo": 1, "_id": 0}).to_list(10000)
    if orders:
        max_bill = max([o.get("billNo", 0) for o in orders])
        return {"billNo": max_bill + 1}
    return {"billNo": 1}

@api_router.get("/orders/next-daily-no")
async def get_next_daily_no():
    from datetime import date
    today = date.today().isoformat()
    orders = await db.orders.find({}, {"dailyNo": 1, "createdAt": 1, "_id": 0}).to_list(10000)
    today_orders = [o for o in orders if date.fromtimestamp(o.get("createdAt", 0)/1000).isoformat() == today]
    if today_orders:
        max_daily = max([o.get("dailyNo", 0) for o in today_orders])
        return {"dailyNo": max_daily + 1}
    return {"dailyNo": 1}

# Get all data
@api_router.get("/all-data")
async def get_all_data():
    return {
        "company": await get_company(),
        "modes": await get_modes(),
        "groups": await get_groups(),
        "kitchens": await get_kitchens(),
        "items": await get_items(),
        "tables": await get_tables(),
        "waiters": await get_waiters(),
        "captains": await get_captains(),
        "orders": await get_orders(),
        "hsn": await get_hsn(),
        "users": await get_users()
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_default_data()
    logger.info("BharatPOS API Server Started!")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
