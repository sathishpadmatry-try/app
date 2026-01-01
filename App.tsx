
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
import { MockDB } from './db';
import BillingScreen from './components/BillingScreen';
import MasterManagement from './components/MasterManagement';
import ReportsDashboard from './components/ReportsDashboard';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<{ name: string; role: UserRole } | null>(null);
  const [activeTab, setActiveTab] = useState<'billing' | 'masters' | 'reports'>('billing');
  const [company, setCompany] = useState<CompanyMaster>(MockDB.getCompany());
  const [items, setItems] = useState<ItemMaster[]>(MockDB.getItems());
  const [tables, setTables] = useState<TableMaster[]>(MockDB.getTables());
  const [waiters, setWaiters] = useState<WaiterMaster[]>(MockDB.getWaiters());
  const [kitchens, setKitchens] = useState<KitchenMaster[]>(MockDB.getKitchens());
  const [modes, setModes] = useState<ModeMaster[]>(MockDB.getModes());
  const [orders, setOrders] = useState<Order[]>(MockDB.getOrders());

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

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} role={currentUser.role} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header user={currentUser} onLogout={handleLogout} company={company} />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === 'billing' && (
            <BillingScreen 
              items={items} 
              tables={tables} 
              waiters={waiters} 
              modes={modes}
              kitchens={kitchens}
              onOrderSave={(order) => {
                MockDB.saveOrder(order);
                setOrders(MockDB.getOrders());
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
