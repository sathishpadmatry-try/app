
import { CompanyMaster, ModeMaster, GroupMaster, KitchenMaster, ItemMaster, TableMaster, WaiterMaster, CaptainMaster, Order, HSNMaster, UserMaster } from './types';
import { apiService } from './api';

// This file now acts as a wrapper around the API service
// All data is fetched from MongoDB backend instead of localStorage

export const MockDB = {
  getAllData: async () => {
    return await apiService.getAllData();
  },
  
  getNextBillNo: async (): Promise<number> => {
    return await apiService.getNextBillNo();
  },

  getNextDailyNo: async (): Promise<number> => {
    return await apiService.getNextDailyNo();
  },

  restoreData: async (data: any) => {
    // Not needed with API, data is in MongoDB
    console.log('Restore data not needed with API backend');
  },

  getCompany: async (): Promise<CompanyMaster> => {
    return await apiService.getCompany();
  },
  saveCompany: async (data: CompanyMaster) => {
    await apiService.saveCompany(data);
  },

  getHSN: async (): Promise<HSNMaster[]> => {
    return await apiService.getHSN();
  },
  saveHSN: async (data: HSNMaster[]) => {
    await apiService.saveHSN(data);
  },

  getModes: async (): Promise<ModeMaster[]> => {
    return await apiService.getModes();
  },
  saveModes: async (data: ModeMaster[]) => {
    await apiService.saveModes(data);
  },

  getGroups: async (): Promise<GroupMaster[]> => {
    return await apiService.getGroups();
  },
  saveGroups: async (data: GroupMaster[]) => {
    await apiService.saveGroups(data);
  },

  getKitchens: async (): Promise<KitchenMaster[]> => {
    return await apiService.getKitchens();
  },
  saveKitchens: async (data: KitchenMaster[]) => {
    await apiService.saveKitchens(data);
  },

  getItems: async (): Promise<ItemMaster[]> => {
    return await apiService.getItems();
  },
  saveItems: async (data: ItemMaster[]) => {
    await apiService.saveItems(data);
  },

  getTables: async (): Promise<TableMaster[]> => {
    return await apiService.getTables();
  },
  saveTables: async (data: TableMaster[]) => {
    await apiService.saveTables(data);
  },

  getWaiters: async (): Promise<WaiterMaster[]> => {
    return await apiService.getWaiters();
  },
  saveWaiters: async (data: WaiterMaster[]) => {
    await apiService.saveWaiters(data);
  },

  getCaptains: async (): Promise<CaptainMaster[]> => {
    return await apiService.getCaptains();
  },
  saveCaptains: async (data: CaptainMaster[]) => {
    await apiService.saveCaptains(data);
  },

  getUsers: async (): Promise<UserMaster[]> => {
    return await apiService.getUsers();
  },
  saveUsers: async (data: UserMaster[]) => {
    await apiService.saveUsers(data);
  },

  getOrders: async (): Promise<Order[]> => {
    return await apiService.getOrders();
  },
  saveOrder: async (order: Order) => {
    await apiService.saveOrder(order);
  }
};
