// Hybrid Storage - Works Offline & Online
import { apiService } from './api';
import { syncManager } from './syncManager';
import { 
  CompanyMaster, ModeMaster, GroupMaster, KitchenMaster, 
  ItemMaster, TableMaster, WaiterMaster, CaptainMaster, 
  Order, HSNMaster, UserMaster 
} from './types';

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

class HybridStorage {
  // Helper: Try API, fallback to localStorage
  private async fetchWithFallback<T>(
    apiCall: () => Promise<T>,
    localKey: string,
    defaultValue: T
  ): Promise<T> {
    try {
      const data = await apiCall();
      // Save to localStorage as cache
      localStorage.setItem(localKey, JSON.stringify(data));
      return data;
    } catch (error) {
      console.warn(`API failed, using local storage for ${localKey}`);
      const cached = localStorage.getItem(localKey);
      return cached ? JSON.parse(cached) : defaultValue;
    }
  }

  // Helper: Save with sync queue
  private async saveWithSync<T>(
    apiCall: () => Promise<any>,
    localKey: string,
    data: T,
    entityName: string
  ): Promise<void> {
    // Always save to localStorage first
    localStorage.setItem(localKey, JSON.stringify(data));

    // Try API sync
    try {
      await apiCall();
      console.log(`✅ Saved ${entityName} to server`);
    } catch (error) {
      console.warn(`⚠️ Server unavailable, queued ${entityName} for sync`);
      syncManager.addToQueue({
        type: 'save',
        entity: entityName,
        data: data
      });
    }
  }

  // Users
  async getUsers(): Promise<UserMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getUsers(),
      STORAGE_KEYS.USERS,
      []
    );
  }

  async saveUsers(data: UserMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveUsers(data),
      STORAGE_KEYS.USERS,
      data,
      'users'
    );
  }

  // Company
  async getCompany(): Promise<CompanyMaster | null> {
    return this.fetchWithFallback(
      () => apiService.getCompany(),
      STORAGE_KEYS.COMPANY,
      null
    );
  }

  async saveCompany(data: CompanyMaster): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveCompany(data),
      STORAGE_KEYS.COMPANY,
      data,
      'company'
    );
  }

  // HSN
  async getHSN(): Promise<HSNMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getHSN(),
      STORAGE_KEYS.HSN,
      []
    );
  }

  async saveHSN(data: HSNMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveHSN(data),
      STORAGE_KEYS.HSN,
      data,
      'hsn'
    );
  }

  // Modes
  async getModes(): Promise<ModeMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getModes(),
      STORAGE_KEYS.MODES,
      []
    );
  }

  async saveModes(data: ModeMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveModes(data),
      STORAGE_KEYS.MODES,
      data,
      'modes'
    );
  }

  // Groups
  async getGroups(): Promise<GroupMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getGroups(),
      STORAGE_KEYS.GROUPS,
      []
    );
  }

  async saveGroups(data: GroupMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveGroups(data),
      STORAGE_KEYS.GROUPS,
      data,
      'groups'
    );
  }

  // Kitchens
  async getKitchens(): Promise<KitchenMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getKitchens(),
      STORAGE_KEYS.KITCHENS,
      []
    );
  }

  async saveKitchens(data: KitchenMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveKitchens(data),
      STORAGE_KEYS.KITCHENS,
      data,
      'kitchens'
    );
  }

  // Items
  async getItems(): Promise<ItemMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getItems(),
      STORAGE_KEYS.ITEMS,
      []
    );
  }

  async saveItems(data: ItemMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveItems(data),
      STORAGE_KEYS.ITEMS,
      data,
      'items'
    );
  }

  // Tables
  async getTables(): Promise<TableMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getTables(),
      STORAGE_KEYS.TABLES,
      []
    );
  }

  async saveTables(data: TableMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveTables(data),
      STORAGE_KEYS.TABLES,
      data,
      'tables'
    );
  }

  // Waiters
  async getWaiters(): Promise<WaiterMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getWaiters(),
      STORAGE_KEYS.WAITERS,
      []
    );
  }

  async saveWaiters(data: WaiterMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveWaiters(data),
      STORAGE_KEYS.WAITERS,
      data,
      'waiters'
    );
  }

  // Captains
  async getCaptains(): Promise<CaptainMaster[]> {
    return this.fetchWithFallback(
      () => apiService.getCaptains(),
      STORAGE_KEYS.CAPTAINS,
      []
    );
  }

  async saveCaptains(data: CaptainMaster[]): Promise<void> {
    return this.saveWithSync(
      () => apiService.saveCaptains(data),
      STORAGE_KEYS.CAPTAINS,
      data,
      'captains'
    );
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    return this.fetchWithFallback(
      () => apiService.getOrders(),
      STORAGE_KEYS.ORDERS,
      []
    );
  }

  async saveOrder(data: Order): Promise<void> {
    // Get existing orders
    const orders = await this.getOrders();
    const index = orders.findIndex(o => o.id === data.id);
    
    if (index > -1) {
      orders[index] = data;
    } else {
      orders.push(data);
    }

    // Save updated orders
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

    try {
      await apiService.saveOrder(data);
      console.log(`✅ Order ${data.id} saved to server`);
    } catch (error) {
      console.warn(`⚠️ Server unavailable, queued order for sync`);
      syncManager.addToQueue({
        type: 'save',
        entity: 'order',
        data: data
      });
    }
  }

  // Get all data
  async getAllData() {
    return {
      company: await this.getCompany(),
      modes: await this.getModes(),
      groups: await this.getGroups(),
      kitchens: await this.getKitchens(),
      items: await this.getItems(),
      tables: await this.getTables(),
      waiters: await this.getWaiters(),
      captains: await this.getCaptains(),
      orders: await this.getOrders(),
      hsn: await this.getHSN(),
      users: await this.getUsers()
    };
  }

  async getNextBillNo(): Promise<number> {
    try {
      return await apiService.getNextBillNo();
    } catch {
      const orders = await this.getOrders();
      const max = orders.length > 0 ? Math.max(...orders.map(o => o.billNo || 0)) : 0;
      return max + 1;
    }
  }

  async getNextDailyNo(): Promise<number> {
    try {
      return await apiService.getNextDailyNo();
    } catch {
      const orders = await this.getOrders();
      const today = new Date().toLocaleDateString();
      const todayOrders = orders.filter(o => 
        new Date(o.createdAt).toLocaleDateString() === today
      );
      const max = todayOrders.length > 0 ? Math.max(...todayOrders.map(o => o.dailyNo || 0)) : 0;
      return max + 1;
    }
  }
}

export const hybridStorage = new HybridStorage();
