// API Service for BharatPOS
const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001/api';

class ApiService {
  // Helper method for API calls
  async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_URL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Authentication
  async login(username: string, password: string) {
    return this.request('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  // Users
  async getUsers() {
    return this.request('/users');
  }

  async saveUsers(users: any[]) {
    return this.request('/users', {
      method: 'PUT',
      body: JSON.stringify(users),
    });
  }

  // Company
  async getCompany() {
    return this.request('/company');
  }

  async saveCompany(company: any) {
    return this.request('/company', {
      method: 'PUT',
      body: JSON.stringify(company),
    });
  }

  // HSN
  async getHSN() {
    return this.request('/hsn');
  }

  async saveHSN(hsn: any[]) {
    return this.request('/hsn', {
      method: 'PUT',
      body: JSON.stringify(hsn),
    });
  }

  // Modes
  async getModes() {
    return this.request('/modes');
  }

  async saveModes(modes: any[]) {
    return this.request('/modes', {
      method: 'PUT',
      body: JSON.stringify(modes),
    });
  }

  // Groups
  async getGroups() {
    return this.request('/groups');
  }

  async saveGroups(groups: any[]) {
    return this.request('/groups', {
      method: 'PUT',
      body: JSON.stringify(groups),
    });
  }

  // Kitchens
  async getKitchens() {
    return this.request('/kitchens');
  }

  async saveKitchens(kitchens: any[]) {
    return this.request('/kitchens', {
      method: 'PUT',
      body: JSON.stringify(kitchens),
    });
  }

  // Items
  async getItems() {
    return this.request('/items');
  }

  async saveItems(items: any[]) {
    return this.request('/items', {
      method: 'PUT',
      body: JSON.stringify(items),
    });
  }

  // Tables
  async getTables() {
    return this.request('/tables');
  }

  async saveTables(tables: any[]) {
    return this.request('/tables', {
      method: 'PUT',
      body: JSON.stringify(tables),
    });
  }

  // Waiters
  async getWaiters() {
    return this.request('/waiters');
  }

  async saveWaiters(waiters: any[]) {
    return this.request('/waiters', {
      method: 'PUT',
      body: JSON.stringify(waiters),
    });
  }

  // Captains
  async getCaptains() {
    return this.request('/captains');
  }

  async saveCaptains(captains: any[]) {
    return this.request('/captains', {
      method: 'PUT',
      body: JSON.stringify(captains),
    });
  }

  // Orders
  async getOrders() {
    return this.request('/orders');
  }

  async saveOrder(order: any) {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  }

  async getNextBillNo() {
    const response = await this.request('/orders/next-bill-no');
    return response.billNo;
  }

  async getNextDailyNo() {
    const response = await this.request('/orders/next-daily-no');
    return response.dailyNo;
  }

  // Get all data at once
  async getAllData() {
    return this.request('/all-data');
  }
}

export const apiService = new ApiService();
