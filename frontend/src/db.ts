
import { CompanyMaster, ModeMaster, GroupMaster, KitchenMaster, ItemMaster, TableMaster, WaiterMaster, CaptainMaster, Order, HSNMaster, UserMaster, UserRole } from './types';

const STORAGE_KEYS = {
  COMPANY: 'pos_company',
  MODES: 'pos_modes',
  GROUPS: 'pos_groups',
  KITCHENS: 'pos_kitchens',
  ITEMS: 'pos_items',
  TABLES: 'pos_tables',
  WAITERS: 'pos_waiters',
  CAPTAINS: 'pos_captains',
  ORDERS: 'pos_orders',
  HSN: 'pos_hsn',
  USERS: 'pos_users'
};

const defaultCompany: CompanyMaster = {
  name: "N. PADMA CAAFE",
  address1: "123, Food Street, Bangalore",
  address2: "Karnataka - 560001",
  address3: "Ph: 98765 43210",
  gstNumber: "33AAVFN7012N1ZS",
  isGstEnabled: true,
  showItemTaxDetails: true
};

const defaultHSN: HSNMaster[] = [
  { code: '1', hsnNumber: '2106', gstValue: 5, status: true },
  { code: '2', hsnNumber: '2202', gstValue: 12, status: true }
];

const defaultModes: ModeMaster[] = [
  { code: '1', name: 'DINING', status: true },
  { code: '2', name: 'PARCEL', status: true }
];

const defaultGroups: GroupMaster[] = [
  { code: '1', name: 'STARTERS', status: true },
  { code: '2', name: 'MAIN COURSE', status: true },
  { code: '3', name: 'BEVERAGES', status: true }
];

const defaultKitchens: KitchenMaster[] = [
  { code: '1', name: 'Main Kitchen', printerIp: '192.168.1.100', printKOT: true, printBill: false, copies: 1, status: true },
  { code: '2', name: 'Billing Counter', printerIp: '192.168.1.102', printKOT: false, printBill: true, copies: 1, status: true }
];

const defaultItems: ItemMaster[] = [
  { code: '1', name: 'Paneer Tikka', groupCode: '1', kitchenCode: '1', hsnCode: '1', gstRate: 5, rates: { '1': 220, '2': 200 }, status: true },
  { code: '2', name: 'Butter Chicken', groupCode: '2', kitchenCode: '1', hsnCode: '1', gstRate: 5, rates: { '1': 350, '2': 320 }, status: true }
];

const defaultTables: TableMaster[] = Array.from({ length: 5 }, (_, i) => ({
  code: `${i + 1}`,
  name: `Table ${i + 1}`,
  modeCode: '1',
  status: true
}));

const defaultWaiters: WaiterMaster[] = [
  { code: '1', name: 'PANDIYAN R', phone: '9876543210', status: true },
  { code: '2', name: 'VINOTH', phone: '9876543211', status: true }
];

const defaultCaptains: CaptainMaster[] = [
  { code: '1', name: 'Suresh Raina', phone: '9876543212', username: 'suresh', password: '123', status: true }
];

const defaultUsers: UserMaster[] = [
  { code: '1', name: 'Administrator', username: 'admin', password: 'nssoft', role: UserRole.ADMIN, status: true },
  { code: '2', name: 'Cashier User', username: 'cashier', password: 'cash123', role: UserRole.CASHIER, status: true }
];

export const MockDB = {
  getAllData: () => {
    return {
      company: MockDB.getCompany(),
      modes: MockDB.getModes(),
      groups: MockDB.getGroups(),
      kitchens: MockDB.getKitchens(),
      items: MockDB.getItems(),
      tables: MockDB.getTables(),
      waiters: MockDB.getWaiters(),
      captains: MockDB.getCaptains(),
      orders: MockDB.getOrders(),
      hsn: MockDB.getHSN(),
      users: MockDB.getUsers()
    };
  },
  
  getNextBillNo: (): number => {
    const orders = MockDB.getOrders();
    const max = orders.length > 0 ? Math.max(...orders.map(o => o.billNo || 0)) : 0;
    return max + 1;
  },

  getNextDailyNo: (): number => {
    const orders = MockDB.getOrders();
    const today = new Date().toLocaleDateString();
    const todayOrders = orders.filter(o => new Date(o.createdAt).toLocaleDateString() === today);
    const max = todayOrders.length > 0 ? Math.max(...todayOrders.map(o => o.dailyNo || 0)) : 0;
    return max + 1;
  },

  restoreData: (data: any) => {
    if (data.company) localStorage.setItem(STORAGE_KEYS.COMPANY, JSON.stringify(data.company));
    if (data.modes) localStorage.setItem(STORAGE_KEYS.MODES, JSON.stringify(data.modes));
    if (data.groups) localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(data.groups));
    if (data.kitchens) localStorage.setItem(STORAGE_KEYS.KITCHENS, JSON.stringify(data.kitchens));
    if (data.items) localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(data.items));
    if (data.tables) localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(data.tables));
    if (data.waiters) localStorage.setItem(STORAGE_KEYS.WAITERS, JSON.stringify(data.waiters));
    if (data.captains) localStorage.setItem(STORAGE_KEYS.CAPTAINS, JSON.stringify(data.captains));
    if (data.orders) localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(data.orders));
    if (data.hsn) localStorage.setItem(STORAGE_KEYS.HSN, JSON.stringify(data.hsn));
    if (data.users) localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data.users));
  },

  getCompany: (): CompanyMaster => {
    const data = localStorage.getItem(STORAGE_KEYS.COMPANY);
    return data ? JSON.parse(data) : defaultCompany;
  },
  saveCompany: (data: CompanyMaster) => localStorage.setItem(STORAGE_KEYS.COMPANY, JSON.stringify(data)),

  getHSN: (): HSNMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.HSN);
    return data ? JSON.parse(data) : defaultHSN;
  },
  saveHSN: (data: HSNMaster[]) => localStorage.setItem(STORAGE_KEYS.HSN, JSON.stringify(data)),

  getModes: (): ModeMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.MODES);
    return data ? JSON.parse(data) : defaultModes;
  },
  saveModes: (data: ModeMaster[]) => localStorage.setItem(STORAGE_KEYS.MODES, JSON.stringify(data)),

  getGroups: (): GroupMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.GROUPS);
    return data ? JSON.parse(data) : defaultGroups;
  },
  saveGroups: (data: GroupMaster[]) => localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(data)),

  getKitchens: (): KitchenMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.KITCHENS);
    return data ? JSON.parse(data) : defaultKitchens;
  },
  saveKitchens: (data: KitchenMaster[]) => localStorage.setItem(STORAGE_KEYS.KITCHENS, JSON.stringify(data)),

  getItems: (): ItemMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.ITEMS);
    return data ? JSON.parse(data) : defaultItems;
  },
  saveItems: (data: ItemMaster[]) => localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(data)),

  getTables: (): TableMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.TABLES);
    return data ? JSON.parse(data) : defaultTables;
  },
  saveTables: (data: TableMaster[]) => localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(data)),

  getWaiters: (): WaiterMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.WAITERS);
    return data ? JSON.parse(data) : defaultWaiters;
  },
  saveWaiters: (data: WaiterMaster[]) => localStorage.setItem(STORAGE_KEYS.WAITERS, JSON.stringify(data)),

  getCaptains: (): CaptainMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.CAPTAINS);
    return data ? JSON.parse(data) : defaultCaptains;
  },
  saveCaptains: (data: CaptainMaster[]) => localStorage.setItem(STORAGE_KEYS.CAPTAINS, JSON.stringify(data)),

  getUsers: (): UserMaster[] => {
    const data = localStorage.getItem(STORAGE_KEYS.USERS);
    return data ? JSON.parse(data) : defaultUsers;
  },
  saveUsers: (data: UserMaster[]) => localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data)),

  getOrders: (): Order[] => {
    const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
    return data ? JSON.parse(data) : [];
  },
  saveOrder: (order: Order) => {
    const orders = MockDB.getOrders();
    const index = orders.findIndex(o => o.id === order.id);
    if (index > -1) {
      orders[index] = order;
    } else {
      orders.push(order);
    }
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }
};
