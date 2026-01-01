
import React, { useState, useEffect } from 'react';
import { 
  UserRole, 
  CompanyMaster, 
  Order, 
  TableMaster, 
  ItemMaster, 
  WaiterMaster, 
  KitchenMaster, 
  ModeMaster,
  GroupMaster
} from './types';
import { hybridStorage } from './hybridStorage';
import { syncManager } from './syncManager';
import BillingScreen from './components/BillingScreen';
import MasterManagement from './components/MasterManagement';
import ReportsDashboard from './components/ReportsDashboard';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<{ name: string; role: UserRole } | null>(null);
  const [activeTab, setActiveTab] = useState<'billing' | 'masters' | 'reports'>('billing');
  const [company, setCompany] = useState<CompanyMaster | null>(null);
  const [items, setItems] = useState<ItemMaster[]>([]);
  const [tables, setTables] = useState<TableMaster[]>([]);
  const [waiters, setWaiters] = useState<WaiterMaster[]>([]);
  const [kitchens, setKitchens] = useState<KitchenMaster[]>([]);
  const [modes, setModes] = useState<ModeMaster[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Load all data from hybrid storage on startup
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await hybridStorage.getAllData();
        setCompany(data.company);
        setItems(data.items);
        setTables(data.tables);
        setWaiters(data.waiters);
        setKitchens(data.kitchens);
        setModes(data.modes);
        setOrders(data.orders);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();

    // Monitor online/offline status
    const handleOnline = () => {
      setIsOnline(true);
      syncManager.syncPendingOperations();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('pos_user');
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (user: { name: string; role: UserRole }) => {
    setCurrentUser(user);
    localStorage.setItem('pos_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('pos_user');
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  if (loading || !company) {
    return (
      <div className="flex items-center justify-center h-screen bg-indigo-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white mx-auto mb-4"></div>
          <p className="text-white text-xl font-bold">Loading BharatPOS...</p>
          <p className="text-indigo-200 text-sm mt-2">
            {isOnline ? '🌐 Online - Syncing with server' : '📡 Offline - Using local data'}
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = syncManager.getPendingCount();

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} role={currentUser.role} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header user={currentUser} onLogout={handleLogout} company={company} />
        
        {/* Online/Offline Indicator */}
        <div className={`px-4 py-2 text-xs font-bold ${isOnline ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
          {isOnline ? (
            <span>🌐 Online {pendingCount > 0 && `- ${pendingCount} pending sync`}</span>
          ) : (
            <span>📡 Offline Mode - Changes will sync when online</span>
          )}
        </div>
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === 'billing' && (
            <BillingScreen 
              items={items} 
              tables={tables} 
              waiters={waiters} 
              modes={modes}
              kitchens={kitchens}
              onOrderSave={async (order) => {
                try {
                  await hybridStorage.saveOrder(order);
                  const updatedOrders = await hybridStorage.getOrders();
                  setOrders(updatedOrders);
                } catch (error) {
                  console.error('Failed to save order:', error);
                }
              }}
              company={company}
            />
          )}
          
          {activeTab === 'masters' && (
            <MasterManagement 
              company={company} setCompany={setCompany}
              items={items} setItems={setItems}
              tables={tables} setTables={setTables}
              waiters={waiters} setWaiters={setWaiters}
              kitchens={kitchens} setKitchens={setKitchens}
              modes={modes} setModes={setModes}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsDashboard 
              orders={orders} 
              items={items} 
              waiters={waiters} 
              tables={tables} 
              modes={modes} 
              company={company}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
