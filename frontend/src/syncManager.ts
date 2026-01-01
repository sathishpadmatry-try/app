// Sync Manager - Handles Offline/Online Data Sync
import { apiService } from './api';

interface PendingOperation {
  id: string;
  type: 'save' | 'delete';
  entity: string;
  data: any;
  timestamp: number;
}

const SYNC_QUEUE_KEY = 'pos_sync_queue';
const LAST_SYNC_KEY = 'pos_last_sync';

class SyncManager {
  private isOnline: boolean = navigator.onLine;
  private syncInProgress: boolean = false;

  constructor() {
    // Listen to online/offline events
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());
  }

  private handleOnline() {
    console.log('🌐 Internet connected - Starting sync...');
    this.isOnline = true;
    this.syncPendingOperations();
  }

  private handleOffline() {
    console.log('📡 Offline mode - Using local storage');
    this.isOnline = false;
  }

  // Add operation to sync queue
  addToQueue(operation: Omit<PendingOperation, 'id' | 'timestamp'>) {
    const queue = this.getQueue();
    const newOp: PendingOperation = {
      ...operation,
      id: `sync_${Date.now()}_${Math.random()}`,
      timestamp: Date.now()
    };
    queue.push(newOp);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    console.log(`📝 Added to sync queue: ${operation.entity} (${operation.type})`);
  }

  // Get pending operations
  private getQueue(): PendingOperation[] {
    const data = localStorage.getItem(SYNC_QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  }

  // Clear sync queue
  private clearQueue() {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([]));
  }

  // Sync all pending operations
  async syncPendingOperations() {
    if (this.syncInProgress || !this.isOnline) return;

    const queue = this.getQueue();
    if (queue.length === 0) {
      console.log('✅ No pending operations to sync');
      return;
    }

    this.syncInProgress = true;
    console.log(`🔄 Syncing ${queue.length} pending operations...`);

    const errors: string[] = [];

    for (const op of queue) {
      try {
        await this.syncOperation(op);
        console.log(`✅ Synced: ${op.entity} (${op.type})`);
      } catch (error) {
        console.error(`❌ Failed to sync ${op.entity}:`, error);
        errors.push(`${op.entity}: ${error}`);
      }
    }

    if (errors.length === 0) {
      this.clearQueue();
      localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
      console.log('🎉 All operations synced successfully!');
      alert('✅ Offline data synced successfully with server!');
    } else {
      console.error('⚠️ Some operations failed to sync:', errors);
      alert(`⚠️ ${errors.length} operations failed to sync. Will retry later.`);
    }

    this.syncInProgress = false;
  }

  // Sync individual operation
  private async syncOperation(op: PendingOperation) {
    switch (op.entity) {
      case 'users':
        await apiService.saveUsers(op.data);
        break;
      case 'items':
        await apiService.saveItems(op.data);
        break;
      case 'tables':
        await apiService.saveTables(op.data);
        break;
      case 'waiters':
        await apiService.saveWaiters(op.data);
        break;
      case 'captains':
        await apiService.saveCaptains(op.data);
        break;
      case 'kitchens':
        await apiService.saveKitchens(op.data);
        break;
      case 'modes':
        await apiService.saveModes(op.data);
        break;
      case 'groups':
        await apiService.saveGroups(op.data);
        break;
      case 'hsn':
        await apiService.saveHSN(op.data);
        break;
      case 'company':
        await apiService.saveCompany(op.data);
        break;
      case 'order':
        await apiService.saveOrder(op.data);
        break;
      default:
        throw new Error(`Unknown entity type: ${op.entity}`);
    }
  }

  // Check if online
  checkOnlineStatus(): boolean {
    return this.isOnline;
  }

  // Get pending count
  getPendingCount(): number {
    return this.getQueue().length;
  }

  // Get last sync time
  getLastSyncTime(): string | null {
    return localStorage.getItem(LAST_SYNC_KEY);
  }
}

export const syncManager = new SyncManager();
