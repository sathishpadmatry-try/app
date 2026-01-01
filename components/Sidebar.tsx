
import React from 'react';
import { UserRole } from '../types';

interface SidebarProps {
  activeTab: 'billing' | 'masters' | 'reports';
  setActiveTab: (tab: 'billing' | 'masters' | 'reports') => void;
  role: UserRole;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, role }) => {
  const menuItems = [
    { id: 'billing', label: 'Billing POS', icon: 'fa-cash-register', roles: [UserRole.ADMIN, UserRole.CASHIER, UserRole.WAITER] },
    { id: 'masters', label: 'Master Data', icon: 'fa-database', roles: [UserRole.ADMIN] },
    { id: 'reports', label: 'Reports', icon: 'fa-chart-pie', roles: [UserRole.ADMIN, UserRole.CASHIER] },
  ];

  return (
    <div className="hidden md:flex flex-col w-64 bg-slate-900 text-white h-full shadow-xl no-print sidebar-container">
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <i className="fa-solid fa-fire-flame-curved text-orange-500"></i>
          <span>BharatPOS</span>
        </h2>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {menuItems.filter(item => item.roles.includes(role)).map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as any)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition ${
              activeTab === item.id 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <i className={`fa-solid ${item.icon} w-6 text-center`}></i>
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 text-xs text-slate-500 border-t border-slate-800">
        <p>© 2024 BharatPOS v1.0</p>
        <p>Connected: Local Server</p>
      </div>
    </div>
  );
};

export default Sidebar;
