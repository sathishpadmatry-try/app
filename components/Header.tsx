
import React from 'react';
import { UserRole, CompanyMaster } from '../types';

interface HeaderProps {
  user: { name: string; role: UserRole };
  onLogout: () => void;
  company: CompanyMaster;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout, company }) => {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm sticky top-0 z-10 no-print header-container">
      <div className="flex items-center gap-4">
        <div className="md:hidden">
          <i className="fa-solid fa-bars text-xl text-gray-600"></i>
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-800">{company.name}</h1>
          <p className="text-xs text-indigo-600 font-medium tracking-wide uppercase">{company.gstNumber}</p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="hidden lg:flex flex-col items-end">
          <span className="text-sm font-semibold text-gray-800">{user.name}</span>
          <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full font-bold uppercase">{user.role}</span>
        </div>
        
        <button 
          onClick={onLogout}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-600 transition"
          title="Sign Out"
        >
          <i className="fa-solid fa-arrow-right-from-bracket"></i>
        </button>
      </div>
    </header>
  );
};

export default Header;
