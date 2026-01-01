
export enum UserRole {
  ADMIN = 'Admin',
  CASHIER = 'Cashier',
  WAITER = 'Waiter',
  KITCHEN = 'Kitchen'
}

export interface CompanyMaster {
  name: string;
  address1: string;
  address2: string;
  address3: string;
  gstNumber: string;
  isGstEnabled: boolean;
  showItemTaxDetails: boolean;
}

export interface HSNMaster {
  code: string;
  hsnNumber: string;
  gstValue: number;
  status: boolean;
}

export interface ModeMaster {
  code: string;
  name: string;
  status: boolean;
}

export interface GroupMaster {
  code: string;
  name: string;
  status: boolean;
}

export interface KitchenMaster {
  code: string;
  name: string;
  printerIp: string;
  printKOT: boolean;
  printBill: boolean;
  copies: number;
  status: boolean;
}

export interface ItemMaster {
  code: string;
  name: string;
  groupCode: string;
  kitchenCode: string;
  rates: Record<string, number | string>; // modeCode -> rate
  hsnCode: string; // References HSNMaster.code
  gstRate: number; // This can be derived from HSN but kept for order snapshots
  status: boolean;
}

export interface TableMaster {
  code: string;
  name: string;
  modeCode: string;
  status: boolean;
}

export interface WaiterMaster {
  code: string;
  name: string;
  phone: string;
  status: boolean;
}

export interface CaptainMaster {
  code: string;
  name: string;
  phone: string;
  username: string;
  password?: string;
  status: boolean;
}

export interface UserMaster {
  code: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  status: boolean;
}

export interface OrderItem {
  id: string;
  itemCode: string;
  name: string;
  qty: number;
  rate: number;
  hsn: string;
  gstPercent: number;
  kitchenCode: string;
  isKOTPrinted: boolean;
}

export interface Order {
  id: string;
  billNo: number;      // Continuous Bill Number
  dailyNo: number;     // Daily resetting number
  tableCode: string;
  waiterCode: string;
  modeCode: string;
  items: OrderItem[];
  status: 'Open' | 'Closed' | 'Cancelled';
  createdAt: number;
  closedAt?: number;
  totalAmount: number;
  taxAmount: number;
  roundOff: number;
  paymentMode?: string;
}
