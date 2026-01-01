
import React, { useState, useEffect, useRef } from 'react';
import { 
  CompanyMaster, 
  ItemMaster, 
  TableMaster, 
  WaiterMaster, 
  KitchenMaster, 
  ModeMaster,
  CaptainMaster,
  GroupMaster,
  HSNMaster,
  UserMaster,
  UserRole
} from '../types';
import { hybridStorage } from '../hybridStorage';

interface MasterManagementProps {
  company: CompanyMaster; setCompany: (c: CompanyMaster) => void;
  items: ItemMaster[]; setItems: (i: ItemMaster[]) => void;
  tables: TableMaster[]; setTables: (t: TableMaster[]) => void;
  waiters: WaiterMaster[]; setWaiters: (w: WaiterMaster[]) => void;
  kitchens: KitchenMaster[]; setKitchens: (k: KitchenMaster[]) => void;
  modes: ModeMaster[]; setModes: (m: ModeMaster[]) => void;
}

const MasterManagement: React.FC<MasterManagementProps> = ({ 
  company, setCompany, items, setItems, tables, setTables, waiters, setWaiters, kitchens, setKitchens, modes, setModes 
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'items' | 'tables' | 'waiters' | 'captains' | 'kitchens' | 'modes' | 'groups' | 'company' | 'hsn' | 'users'>('items');
  const [captains, setCaptains] = useState<CaptainMaster[]>([]);
  const [groups, setGroups] = useState<GroupMaster[]>([]);
  const [hsnList, setHsnList] = useState<HSNMaster[]>([]);
  const [users, setUsers] = useState<UserMaster[]>([]);
  
  // Load additional data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [captainsData, groupsData, hsnData, usersData] = await Promise.all([
          hybridStorage.getCaptains(),
          hybridStorage.getGroups(),
          hybridStorage.getHSN(),
          hybridStorage.getUsers()
        ]);
        setCaptains(captainsData);
        setGroups(groupsData);
        setHsnList(hsnData);
        setUsers(usersData);
      } catch (error) {
        console.error('Failed to load master data:', error);
      }
    };
    loadData();
  }, []);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({});
  const formRef = useRef<HTMLDivElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  const getNextCode = (arr: any[]) => {
    const codes = arr.map(x => parseInt(x.code)).filter(x => !isNaN(x));
    return codes.length > 0 ? (Math.max(...codes) + 1).toString() : "1";
  };

  useEffect(() => {
    resetForm();
  }, [activeSubTab]);

  const resetForm = (updatedList?: any[]) => {
    setEditingId(null);
    let initial: any = { status: true };
    
    const getTargetList = (defaultList: any[]) => updatedList || defaultList;

    if (activeSubTab === 'modes') initial = { ...initial, code: getNextCode(getTargetList(modes)), name: '' };
    if (activeSubTab === 'groups') initial = { ...initial, code: getNextCode(getTargetList(groups)), name: '' };
    if (activeSubTab === 'hsn') initial = { ...initial, code: getNextCode(getTargetList(hsnList)), hsnNumber: '', gstValue: 5 };
    if (activeSubTab === 'waiters') initial = { ...initial, code: getNextCode(getTargetList(waiters)), name: '', phone: '' };
    if (activeSubTab === 'captains') initial = { ...initial, code: getNextCode(getTargetList(captains)), name: '', phone: '', username: '', password: '' };
    if (activeSubTab === 'users') initial = { ...initial, code: getNextCode(getTargetList(users)), name: '', username: '', password: '', role: UserRole.CASHIER };
    if (activeSubTab === 'tables') initial = { ...initial, code: getNextCode(getTargetList(tables)), name: '', modeCode: modes[0]?.code || '1' };
    
    if (activeSubTab === 'kitchens') initial = { ...initial, code: getNextCode(getTargetList(kitchens)), name: '', printerIp: '', printKOT: true, printBill: false };
    if (activeSubTab === 'items') initial = { ...initial, code: getNextCode(getTargetList(items)), name: '', groupCode: groups[0]?.code || '', kitchenCode: kitchens[0]?.code || '1', hsnCode: hsnList[0]?.code || '', gstRate: 5, rates: {} };
    if (activeSubTab === 'company') initial = { ...company };
    
    setFormData(initial);
    setTimeout(() => codeInputRef.current?.focus(), 10);
  };

  const handleSelectRow = (item: any) => {
    setEditingId(item.code);
    setFormData({ ...item });
    codeInputRef.current?.focus();
  };

  const checkDuplicate = (code: string, currentList: any[]) => {
    if (editingId && code === editingId) return false;
    return currentList.some(item => item.code === code);
  };

  const handleSave = async () => {
    if (!formData.name && activeSubTab !== 'company' && activeSubTab !== 'hsn') return alert("Name is required");
    if (activeSubTab === 'hsn' && !formData.hsnNumber) return alert("HSN Number is required");
    if (activeSubTab === 'users') {
      if (!formData.username) return alert("Username is required");
      if (!formData.password) return alert("Password is required");
    }

    let listToCheck: any[] = [];
    if (activeSubTab === 'modes') listToCheck = modes;
    else if (activeSubTab === 'groups') listToCheck = groups;
    else if (activeSubTab === 'waiters') listToCheck = waiters;
    else if (activeSubTab === 'captains') listToCheck = captains;
    else if (activeSubTab === 'tables') listToCheck = tables;
    else if (activeSubTab === 'kitchens') listToCheck = kitchens;
    else if (activeSubTab === 'items') listToCheck = items;
    else if (activeSubTab === 'hsn') listToCheck = hsnList;
    else if (activeSubTab === 'users') listToCheck = users;

    if (activeSubTab !== 'company' && checkDuplicate(formData.code, listToCheck)) {
      alert(`CODE [${formData.code}] ALREADY EXISTS! Please use a unique code.`);
      codeInputRef.current?.focus();
      return;
    }

    try {
      let nextList: any[] = [];
      if (activeSubTab === 'modes') {
        nextList = editingId ? modes.map(m => m.code === editingId ? formData : m) : [...modes, formData];
        setModes(nextList); 
        await hybridStorage.saveModes(nextList);
      } else if (activeSubTab === 'groups') {
        nextList = editingId ? groups.map(g => g.code === editingId ? formData : g) : [...groups, formData];
        setGroups(nextList); 
        await hybridStorage.saveGroups(nextList);
      } else if (activeSubTab === 'hsn') {
        nextList = editingId ? hsnList.map(h => h.code === editingId ? formData : h) : [...hsnList, formData];
        setHsnList(nextList); 
        await hybridStorage.saveHSN(nextList);
      } else if (activeSubTab === 'waiters') {
        nextList = editingId ? waiters.map(w => w.code === editingId ? formData : w) : [...waiters, formData];
        setWaiters(nextList); 
        await hybridStorage.saveWaiters(nextList);
      } else if (activeSubTab === 'captains') {
        nextList = editingId ? captains.map(c => c.code === editingId ? formData : c) : [...captains, formData];
        setCaptains(nextList); 
        await hybridStorage.saveCaptains(nextList);
      } else if (activeSubTab === 'users') {
        nextList = editingId ? users.map(u => u.code === editingId ? formData : u) : [...users, formData];
        setUsers(nextList); 
        await hybridStorage.saveUsers(nextList);
      } else if (activeSubTab === 'tables') {
        nextList = editingId ? tables.map(t => t.code === editingId ? formData : t) : [...tables, formData];
        setTables(nextList); 
        await hybridStorage.saveTables(nextList);
      } else if (activeSubTab === 'kitchens') {
        nextList = editingId ? kitchens.map(k => k.code === editingId ? formData : k) : [...kitchens, formData];
        setKitchens(nextList); 
        await hybridStorage.saveKitchens(nextList);
      } else if (activeSubTab === 'items') {
        // If saving an item, derive the gstRate from the selected HSN if possible
        const selectedHsn = hsnList.find(h => h.code === formData.hsnCode);
        const finalItem = { ...formData, gstRate: selectedHsn ? selectedHsn.gstValue : (formData.gstRate || 0) };
        nextList = editingId ? items.map(i => i.code === editingId ? finalItem : i) : [...items, finalItem];
        setItems(nextList); 
        await hybridStorage.saveItems(nextList);
      } else if (activeSubTab === 'company') {
        setCompany(formData); 
        await hybridStorage.saveCompany(formData);
        nextList = [formData];
      }
      
      resetForm(nextList);
      alert("Record Saved Successfully!");
    } catch (error) {
      console.error('Failed to save data:', error);
      alert('Failed to save. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      if (activeSubTab === 'modes') { 
        const next = modes.filter(m => m.code !== editingId); 
        setModes(next); 
        await hybridStorage.saveModes(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'groups') { 
        const next = groups.filter(g => g.code !== editingId); 
        setGroups(next); 
        await hybridStorage.saveGroups(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'hsn') { 
        const next = hsnList.filter(h => h.code !== editingId); 
        setHsnList(next); 
        await hybridStorage.saveHSN(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'waiters') { 
        const next = waiters.filter(w => w.code !== editingId); 
        setWaiters(next); 
        await hybridStorage.saveWaiters(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'captains') { 
        const next = captains.filter(c => c.code !== editingId); 
        setCaptains(next); 
        await hybridStorage.saveCaptains(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'users') { 
        const next = users.filter(u => u.code !== editingId); 
        setUsers(next); 
        await hybridStorage.saveUsers(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'tables') { 
        const next = tables.filter(t => t.code !== editingId); 
        setTables(next); 
        await hybridStorage.saveTables(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'kitchens') { 
        const next = kitchens.filter(k => k.code !== editingId); 
        setKitchens(next); 
        await hybridStorage.saveKitchens(next); 
        resetForm(next); 
      }
      else if (activeSubTab === 'items') { 
        const next = items.filter(i => i.code !== editingId); 
        setItems(next); 
        await hybridStorage.saveItems(next); 
        resetForm(next); 
      }
      alert("Record Deleted Successfully!");
    } catch (error) {
      console.error('Failed to delete:', error);
      alert('Failed to delete. Please try again.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const form = formRef.current;
      if (!form) return;
      
      const elements = Array.from(form.querySelectorAll('input, select, button')) as HTMLElement[];
      const index = elements.indexOf(e.target as HTMLElement);
      
      if (index > -1 && index < elements.length - 1) {
        e.preventDefault();
        elements[index + 1].focus();
      }
    }
    
    if (e.key === 'F2') { e.preventDefault(); handleSave(); }
    if (e.key === 'F7') { e.preventDefault(); handleDelete(); }
    if (e.key === 'F10') { e.preventDefault(); resetForm(); }
  };

  const getTableData = () => {
    if (activeSubTab === 'items') return items;
    if (activeSubTab === 'groups') return groups;
    if (activeSubTab === 'hsn') return hsnList;
    if (activeSubTab === 'tables') return tables;
    if (activeSubTab === 'waiters') return waiters;
    if (activeSubTab === 'captains') return captains;
    if (activeSubTab === 'users') return users;
    if (activeSubTab === 'kitchens') return kitchens;
    if (activeSubTab === 'modes') return modes;
    return [];
  };

  return (
    <div className="flex flex-col h-full bg-[#f0f0f0]" onKeyDown={handleKeyDown}>
      <div className="bg-[#4a4a00] text-[#ffff00] py-2 px-4 text-center font-bold text-xl uppercase tracking-widest border-b-2 border-[#333]">
        {activeSubTab === 'groups' ? 'Group' : activeSubTab === 'company' ? 'Company' : activeSubTab.replace('s', '')} Creation
      </div>

      <div className="flex bg-[#2c3e50] text-white overflow-x-auto no-scrollbar">
        {[
          { id: 'items', label: 'items' },
          { id: 'groups', label: 'groups' },
          { id: 'hsn', label: 'HSN Master', hidden: !company.isGstEnabled },
          { id: 'tables', label: 'tables' },
          { id: 'waiters', label: 'waiters' },
          { id: 'captains', label: 'captains' },
          { id: 'users', label: 'User Master' },
          { id: 'kitchens', label: 'kitchens' },
          { id: 'modes', label: 'modes' },
          { id: 'company', label: 'company' }
        ].filter(t => !t.hidden).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`px-6 py-3 text-xs font-bold uppercase transition border-r border-white/10 ${
              activeSubTab === tab.id ? 'bg-[#3498db] text-white shadow-inner' : 'hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex overflow-hidden p-4 gap-4">
        <div ref={formRef} className="w-1/3 bg-[#dcdcdc] border-2 border-white shadow-lg p-6 flex flex-col gap-6 rounded-sm overflow-y-auto">
          <div className="border-b border-gray-400 pb-2 mb-2">
             <h2 className="text-blue-800 font-bold uppercase text-lg">
                {activeSubTab === 'company' ? 'Settings' : 
                 activeSubTab === 'hsn' ? 'HSN Details' :
                 (activeSubTab === 'groups' ? 'Group' : activeSubTab.replace('s', '')) + ' Details'}
             </h2>
             <p className="text-[10px] text-gray-600 font-bold uppercase">{company.name} | GST: {company.gstNumber}</p>
          </div>

          <div className="flex-1 space-y-4">
            {activeSubTab !== 'company' && (
              <div className="flex items-center gap-4">
                <label className="w-24 text-sm font-bold text-gray-700">Code</label>
                <input 
                  ref={codeInputRef}
                  type="text" 
                  value={formData.code || ''} 
                  onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})}
                  className="flex-1 p-2 border border-gray-400 font-mono outline-none focus:bg-yellow-50 bg-white uppercase font-black"
                  onFocus={(e) => e.target.select()}
                />
              </div>
            )}

            {activeSubTab === 'company' ? (
               <div className="space-y-4">
                 <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Company Name</label>
                    <input 
                      type="text" 
                      value={formData.name || ''} 
                      onChange={e => setFormData({...formData, name: e.target.value.toUpperCase()})} 
                      className="w-full p-2 border border-gray-400 focus:bg-yellow-50 outline-none uppercase"
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Address Line 1</label>
                    <input 
                      type="text" 
                      value={formData.address1 || ''} 
                      onChange={e => setFormData({...formData, address1: e.target.value.toUpperCase()})} 
                      className="w-full p-2 border border-gray-400 focus:bg-yellow-50 outline-none uppercase"
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Address Line 2</label>
                    <input 
                      type="text" 
                      value={formData.address2 || ''} 
                      onChange={e => setFormData({...formData, address2: e.target.value.toUpperCase()})} 
                      className="w-full p-2 border border-gray-400 focus:bg-yellow-50 outline-none uppercase"
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Address Line 3</label>
                    <input 
                      type="text" 
                      value={formData.address3 || ''} 
                      onChange={e => setFormData({...formData, address3: e.target.value.toUpperCase()})} 
                      className="w-full p-2 border border-gray-400 focus:bg-yellow-50 outline-none uppercase"
                    />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="block text-xs font-bold uppercase text-gray-500 mb-1">GSTIN</label>
                      <input 
                        type="text" 
                        value={formData.gstNumber || ''} 
                        onChange={e => setFormData({...formData, gstNumber: e.target.value.toUpperCase()})} 
                        className="w-full p-2 border border-gray-400 focus:bg-yellow-50 outline-none uppercase"
                      />
                   </div>
                   <div className="flex flex-col justify-end pb-2 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={formData.isGstEnabled || false} 
                          onChange={e => setFormData({...formData, isGstEnabled: e.target.checked})}
                          className="w-5 h-5"
                        />
                        <span className="text-[11px] font-black text-indigo-800 uppercase group-hover:text-indigo-600 transition">GST Enabled</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={formData.showItemTaxDetails || false} 
                          onChange={e => setFormData({...formData, showItemTaxDetails: e.target.checked})}
                          className="w-5 h-5"
                        />
                        <span className="text-[11px] font-black text-indigo-800 uppercase group-hover:text-indigo-600 transition">Show HSN/GST in Bill</span>
                      </label>
                   </div>
                 </div>
               </div>
            ) : activeSubTab === 'hsn' ? (
              <>
                 <div className="flex items-center gap-4">
                  <label className="w-24 text-sm font-bold text-gray-700">HSN No</label>
                  <input 
                    type="text" 
                    value={formData.hsnNumber || ''} 
                    onChange={e => setFormData({...formData, hsnNumber: e.target.value})}
                    className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase"
                  />
                </div>
                <div className="flex items-center gap-4">
                  <label className="w-24 text-sm font-bold text-gray-700">GST %</label>
                  <input 
                    type="number" 
                    value={formData.gstValue === undefined ? '' : formData.gstValue} 
                    onChange={e => setFormData({...formData, gstValue: parseFloat(e.target.value) || 0})}
                    className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase font-bold text-blue-700"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <label className="w-24 text-sm font-bold text-gray-700">Name</label>
                  <input 
                    type="text" 
                    value={formData.name || ''} 
                    onChange={e => setFormData({...formData, name: e.target.value.toUpperCase()})}
                    className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase"
                  />
                </div>

                {activeSubTab === 'items' && (
                  <>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">Group</label>
                      <select value={formData.groupCode || ''} onChange={e => setFormData({...formData, groupCode: e.target.value})} className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase">
                        <option value="">-- SELECT GROUP --</option>
                        {groups.map(g => <option key={g.code} value={g.code}>{g.name}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">Kitchen</label>
                      <select value={formData.kitchenCode || ''} onChange={e => setFormData({...formData, kitchenCode: e.target.value})} className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase">
                        {kitchens.map(k => <option key={k.code} value={k.code}>{k.name}</option>)}
                      </select>
                    </div>
                    {company.isGstEnabled && (
                      <div className="flex items-center gap-4">
                        <label className="w-24 text-sm font-bold text-gray-700">HSN/GST</label>
                        <select 
                          value={formData.hsnCode || ''} 
                          onChange={e => setFormData({...formData, hsnCode: e.target.value})} 
                          className="flex-1 p-2 border border-gray-400 bg-blue-50 outline-none focus:bg-yellow-50 uppercase font-bold text-blue-800"
                        >
                          <option value="">-- SELECT HSN --</option>
                          {hsnList.map(h => <option key={h.code} value={h.code}>{h.hsnNumber} ({h.gstValue}%)</option>)}
                        </select>
                      </div>
                    )}
                    <div className="space-y-2 mt-4">
                      <label className="block text-[10px] font-bold uppercase text-gray-400">Mode Wise Rates</label>
                      {modes.map(m => (
                        <div key={m.code} className="flex items-center gap-4">
                          <label className="w-24 text-xs font-bold text-gray-600">{m.name}</label>
                          <input 
                            type="number" 
                            value={formData.rates?.[m.code] === undefined ? '' : formData.rates?.[m.code]} 
                            onChange={e => {
                              const val = e.target.value === '' ? '' : parseFloat(e.target.value);
                              setFormData({...formData, rates: {...(formData.rates || {}), [m.code]: val}});
                            }}
                            placeholder="---"
                            className="flex-1 p-1 border border-gray-300 text-right font-bold text-blue-700 outline-none focus:bg-yellow-50"
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {(activeSubTab === 'waiters' || activeSubTab === 'captains') && (
                  <div className="flex items-center gap-4">
                    <label className="w-24 text-sm font-bold text-gray-700">Phone</label>
                    <input 
                      type="text" 
                      value={formData.phone || ''} 
                      onChange={e => setFormData({...formData, phone: e.target.value.toUpperCase()})}
                      className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase"
                    />
                  </div>
                )}

                {activeSubTab === 'users' && (
                  <>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">Username</label>
                      <input 
                        type="text" 
                        value={formData.username || ''} 
                        onChange={e => setFormData({...formData, username: e.target.value.toUpperCase()})}
                        className="flex-1 p-2 border border-gray-400 bg-blue-50 outline-none focus:bg-yellow-50 uppercase font-bold"
                      />
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">Password</label>
                      <input 
                        type="text" 
                        value={formData.password || ''} 
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50"
                      />
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">Role</label>
                      <select 
                        value={formData.role || UserRole.CASHIER} 
                        onChange={e => setFormData({...formData, role: e.target.value as UserRole})} 
                        className="flex-1 p-2 border border-gray-400 bg-indigo-50 outline-none focus:bg-yellow-50 uppercase font-bold text-indigo-800"
                      >
                        {Object.values(UserRole).map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {activeSubTab === 'tables' && (
                  <div className="flex items-center gap-4">
                    <label className="w-24 text-sm font-bold text-gray-700">Mode</label>
                    <select value={formData.modeCode || ''} onChange={e => setFormData({...formData, modeCode: e.target.value})} className="flex-1 p-2 border border-gray-400 bg-yellow-100 font-bold uppercase outline-none focus:ring-2 focus:ring-blue-400">
                      {modes.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
                    </select>
                  </div>
                )}

                {activeSubTab === 'kitchens' && (
                  <>
                    <div className="flex items-center gap-4">
                      <label className="w-24 text-sm font-bold text-gray-700">IP Addr</label>
                      <input type="text" value={formData.printerIp || ''} onChange={e => setFormData({...formData, printerIp: e.target.value.toUpperCase()})} className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 uppercase"/>
                    </div>
                    <div className="flex gap-6 mt-2 ml-24">
                       <label className="flex items-center gap-2 text-xs font-bold text-blue-800 cursor-pointer">
                          <input type="checkbox" checked={formData.printKOT || false} onChange={e => setFormData({...formData, printKOT: e.target.checked})}/> KOT
                       </label>
                       <label className="flex items-center gap-2 text-xs font-bold text-blue-800 cursor-pointer">
                          <input type="checkbox" checked={formData.printBill || false} onChange={e => setFormData({...formData, printBill: e.target.checked})}/> BILL
                       </label>
                    </div>
                  </>
                )}
                
                <div className="flex items-center gap-4 pt-2">
                  <label className="w-24 text-sm font-bold text-gray-700">Status</label>
                  <select 
                    value={formData.status ? 'true' : 'false'} 
                    onChange={e => setFormData({...formData, status: e.target.value === 'true'})}
                    className="flex-1 p-2 border border-gray-400 bg-white outline-none focus:bg-yellow-50 font-bold uppercase"
                  >
                    <option value="true">TRUE</option>
                    <option value="false">FALSE</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-gray-400">
            <button onClick={handleSave} className="bg-[#9c9c9c] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-black/50 p-2 flex flex-col items-center hover:bg-white active:bg-gray-400 transition">
              <i className="fa-solid fa-floppy-disk text-blue-700 mb-1"></i>
              <span className="text-[10px] font-bold">F2 -&gt; Update</span>
            </button>
            <button onClick={handleDelete} className="bg-[#9c9c9c] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-black/50 p-2 flex flex-col items-center hover:bg-white active:bg-gray-400 transition">
              <i className="fa-solid fa-times text-red-700 mb-1"></i>
              <span className="text-[10px] font-bold">F7 -&gt; Delete</span>
            </button>
            <button onClick={() => resetForm()} className="bg-[#9c9c9c] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-black/50 p-2 flex flex-col items-center hover:bg-white active:bg-gray-400 transition">
              <i className="fa-solid fa-door-open text-yellow-700 mb-1"></i>
              <span className="text-[10px] font-bold">F10 -&gt; Close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 bg-white border-2 border-white shadow-lg overflow-hidden flex flex-col rounded-sm">
          {activeSubTab === 'company' ? (
             <div className="flex flex-col items-center justify-center h-full p-20 bg-indigo-50 text-indigo-900 text-center">
                <i className="fa-solid fa-building text-6xl mb-6 opacity-30"></i>
                <h3 className="text-xl font-black uppercase">Company Master Settings</h3>
                <p className="text-sm mt-2 font-bold max-w-md opacity-70">
                  Manage your business details, address lines, and GST preferences here. 
                  These settings affect bill headers and tax calculations.
                </p>
             </div>
          ) : (
            <>
              <div className="bg-[#ffff00] border-b-2 border-black grid grid-cols-12 text-[10px] font-bold uppercase tracking-tighter sticky top-0 z-10">
                 <div className="col-span-1 p-2 border-r border-black">Code</div>
                 <div className="col-span-4 p-2 border-r border-black">Name / No</div>
                 {activeSubTab === 'items' ? (
                    <div className="col-span-4 p-2 border-r border-black">Group</div>
                 ) : activeSubTab === 'hsn' ? (
                    <div className="col-span-4 p-2 border-r border-black">GST Value</div>
                 ) : activeSubTab === 'users' ? (
                    <div className="col-span-4 p-2 border-r border-black">Username / Role</div>
                 ) : activeSubTab === 'waiters' || activeSubTab === 'captains' ? (
                    <div className="col-span-4 p-2 border-r border-black">Phone</div>
                 ) : activeSubTab === 'tables' ? (
                    <div className="col-span-4 p-2 border-r border-black">Mode</div>
                 ) : activeSubTab === 'kitchens' ? (
                    <div className="col-span-4 p-2 border-r border-black">Printer</div>
                 ) : <div className="col-span-4 p-2 border-r border-black">--</div>}
                 <div className="col-span-3 p-2 text-center">Status</div>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                {getTableData().map((item: any, idx: number) => (
                  <div 
                    key={idx} 
                    onClick={() => handleSelectRow(item)}
                    className={`grid grid-cols-12 text-[11px] font-bold border-b border-gray-200 cursor-pointer hover:bg-indigo-50 transition ${editingId === item.code ? 'bg-indigo-100 ring-1 ring-blue-500 ring-inset' : ''}`}
                  >
                    <div className="col-span-1 p-2 border-r text-red-700 text-center uppercase">{item.code}</div>
                    <div className="col-span-4 p-2 border-r uppercase text-blue-900 truncate">
                        {activeSubTab === 'hsn' ? item.hsnNumber : item.name}
                    </div>
                    
                    {activeSubTab === 'items' ? (
                       <div className="col-span-4 p-2 border-r uppercase text-blue-900">{groups.find(g => g.code === item.groupCode)?.name || '---'}</div>
                    ) : activeSubTab === 'hsn' ? (
                        <div className="col-span-4 p-2 border-r uppercase text-blue-900">{item.gstValue}%</div>
                    ) : activeSubTab === 'users' ? (
                       <div className="col-span-4 p-2 border-r uppercase text-blue-900">
                         <span className="font-black text-indigo-700">{item.username}</span>
                         <span className="text-[9px] text-gray-500 ml-2">({item.role})</span>
                       </div>
                    ) : activeSubTab === 'waiters' || activeSubTab === 'captains' ? (
                       <div className="col-span-4 p-2 border-r uppercase text-blue-900">{item.phone || '---'}</div>
                    ) : activeSubTab === 'tables' ? (
                       <div className="col-span-4 p-2 border-r uppercase text-blue-900">{modes.find(m => m.code === item.modeCode)?.name}</div>
                    ) : activeSubTab === 'kitchens' ? (
                       <div className="col-span-4 p-2 border-r uppercase text-blue-900">{item.printerIp}</div>
                    ) : <div className="col-span-4 p-2 border-r"></div>}

                    <div className={`col-span-3 p-2 text-center uppercase ${item.status ? 'text-green-700' : 'text-red-800'}`}>
                      {item.status ? 'True' : 'False'}
                    </div>
                  </div>
                ))}
                {getTableData().length === 0 && (
                  <div className="p-20 text-center text-gray-400 uppercase font-bold italic">No Records Found</div>
                )}
              </div>
            </>
          )}
          <div className="bg-[#4a4a00] text-white p-1 text-[8px] text-right font-mono italic mt-auto">
             {activeSubTab !== 'company' && `Records Count: ${getTableData().length} | `} System Connected
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterManagement;
