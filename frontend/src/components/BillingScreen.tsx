
import React, { useState, useEffect, useRef } from 'react';
import { 
  ItemMaster, 
  TableMaster, 
  WaiterMaster, 
  Order, 
  OrderItem, 
  KitchenMaster, 
  ModeMaster, 
  CompanyMaster,
  HSNMaster
} from '../types';
import ThermalPrintPreview from './ThermalPrintPreview';
import { hybridStorage } from '../hybridStorage';

interface BillingScreenProps {
  items: ItemMaster[];
  tables: TableMaster[];
  waiters: WaiterMaster[];
  modes: ModeMaster[];
  kitchens: KitchenMaster[];
  company: CompanyMaster;
  onOrderSave: (order: Order) => void;
}

const BillingScreen: React.FC<BillingScreenProps> = ({ 
  items, tables, waiters, modes, kitchens, onOrderSave, company 
}) => {
  const [selectedTableCode, setSelectedTableCode] = useState<string>('');
  const [selectedWaiterCode, setSelectedWaiterCode] = useState<string>('');
  const [waiterSearchTerm, setWaiterSearchTerm] = useState<string>('');
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [runningOrders, setRunningOrders] = useState<Order[]>([]);
  const [hsnList, setHsnList] = useState<HSNMaster[]>([]);
  
  const [itemCodeSearch, setItemCodeSearch] = useState('');
  const [itemNameSearch, setItemNameSearch] = useState('');
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const [itemQty, setItemQty] = useState<string>('1');
  const [printQueue, setPrintQueue] = useState<{ type: 'KOT' | 'Bill'; data: any } | null>(null);
  const [pendingItem, setPendingItem] = useState<ItemMaster | null>(null);

  const tableRef = useRef<HTMLSelectElement>(null);
  const waiterSearchRef = useRef<HTMLInputElement>(null);
  const itemCodeRef = useRef<HTMLInputElement>(null);
  const itemNameRef = useRef<HTMLInputElement>(null);
  const qtyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    tableRef.current?.focus();
    refreshRunningOrders();
    loadHSN();
  }, []);

  const loadHSN = async () => {
    try {
      const hsn = await hybridStorage.getHSN();
      setHsnList(hsn);
    } catch (error) {
      console.error('Failed to load HSN:', error);
    }
  };

  const refreshRunningOrders = async () => {
    try {
      const allOrders = await hybridStorage.getOrders();
      const active = allOrders.filter((o: Order) => o.status === 'Open');
      setRunningOrders(active);
    } catch (error) {
      console.error('Failed to load orders:', error);
    }
  };

  const loadExistingOrder = async (tableCode: string) => {
    try {
      const existingOrders = await hybridStorage.getOrders();
      const existingOrder = existingOrders.find(
        (o: Order) => o.tableCode === tableCode && o.status === 'Open'
      );
      if (existingOrder) {
        setCurrentOrder(existingOrder);
      }
    } catch (error) {
      console.error('Failed to load existing order:', error);
    }
  };

  useEffect(() => {
    const waiter = waiters.find(w => w.code === selectedWaiterCode);
    setWaiterSearchTerm(waiter ? waiter.name.toUpperCase() : '');
  }, [selectedWaiterCode, waiters]);

  useEffect(() => {
    refreshRunningOrders();
    if (!selectedTableCode) {
      setCurrentOrder(null);
      setSelectedWaiterCode('');
      return;
    }
    
    const loadOrder = async () => {
      const table = tables.find(t => t.code === selectedTableCode);
      try {
        const existingOrders = await apiService.getOrders();
        const activeOrder = existingOrders.find((o: Order) => o.tableCode === selectedTableCode && o.status === 'Open');

        if (activeOrder) {
          setCurrentOrder(activeOrder);
          setSelectedWaiterCode(activeOrder.waiterCode);
        } else {
          const nextBillNo = await apiService.getNextBillNo();
          const nextDailyNo = await apiService.getNextDailyNo();
          setCurrentOrder({
            id: `ORD-${Date.now()}`,
            billNo: nextBillNo,
            dailyNo: nextDailyNo,
            tableCode: selectedTableCode,
            waiterCode: '',
            modeCode: table?.modeCode || '1',
            items: [],
            status: 'Open',
            createdAt: Date.now(),
            totalAmount: 0,
            taxAmount: 0,
            roundOff: 0
          });
          setSelectedWaiterCode('');
        }
      } catch (error) {
        console.error('Failed to load order:', error);
        alert('Failed to load order data');
      }
    };
    
    loadOrder();
  }, [selectedTableCode, tables]);

  const calculateTotals = (items: OrderItem[]) => {
    const rawTotal = items.reduce((acc, item) => acc + (item.rate * item.qty), 0);
    
    let totalTax = 0;
    if (company.isGstEnabled) {
      items.forEach(item => {
        const itemLineTotal = item.rate * item.qty;
        const taxableValue = itemLineTotal / (1 + (item.gstPercent / 100));
        totalTax += (itemLineTotal - taxableValue);
      });
    }

    const rounded = Math.round(rawTotal);
    const roundOff = rounded - rawTotal;

    return { 
      subtotal: rawTotal - totalTax,
      taxAmount: totalTax, 
      totalAmount: rounded, 
      roundOff 
    };
  };

  const addItemToOrder = (itemMaster: ItemMaster, qty: number) => {
    if (!currentOrder || !selectedWaiterCode) {
      alert("Please select Table and Waiter first.");
      if (!selectedWaiterCode) waiterSearchRef.current?.focus();
      return;
    }
    
    const existingItemIndex = currentOrder.items.findIndex(i => i.itemCode === itemMaster.code && !i.isKOTPrinted);
    let newItems = [...currentOrder.items];
    const rate = Number(itemMaster.rates[currentOrder.modeCode]) || 0;

    const hsnData = hsnList.find(h => h.code === itemMaster.hsnCode);

    if (existingItemIndex > -1) {
      newItems[existingItemIndex].qty += qty;
    } else {
      newItems.push({
        id: `OT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        itemCode: itemMaster.code,
        name: itemMaster.name,
        qty: qty,
        rate: rate,
        hsn: hsnData ? hsnData.hsnNumber : '0000',
        gstPercent: hsnData ? hsnData.gstValue : 0,
        kitchenCode: itemMaster.kitchenCode,
        isKOTPrinted: false
      });
    }

    const totals = calculateTotals(newItems);
    const updatedOrder = { ...currentOrder, waiterCode: selectedWaiterCode, items: newItems, ...totals };
    setCurrentOrder(updatedOrder);
    onOrderSave(updatedOrder);
    refreshRunningOrders();
    
    setItemCodeSearch('');
    setItemNameSearch('');
    setPendingItem(null);
    setItemQty('1');
    setShowItemDropdown(false);
    itemCodeRef.current?.focus();
  };

  const filteredDropdownItems = items.filter(item => 
    itemNameSearch && item.name.toUpperCase().includes(itemNameSearch.toUpperCase())
  ).slice(0, 10);

  const handleTableKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!selectedTableCode) return; 
      if (selectedWaiterCode) itemCodeRef.current?.focus();
      else waiterSearchRef.current?.focus();
    }
  };

  const handleWaiterKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const waiter = waiters.find(w => w.code === waiterSearchTerm || w.name.toUpperCase() === waiterSearchTerm.toUpperCase());
      if (waiter) {
        setSelectedWaiterCode(waiter.code);
        setWaiterSearchTerm(waiter.name.toUpperCase());
        itemCodeRef.current?.focus();
      } else {
        alert("Waiter not found!");
      }
    }
  };

  const handleItemCodeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!itemCodeSearch.trim()) {
        itemNameRef.current?.focus();
      } else {
        const match = items.find(i => i.code === itemCodeSearch);
        if (match) {
          setPendingItem(match);
          setItemNameSearch(match.name.toUpperCase());
          qtyRef.current?.focus();
        } else {
          alert("Invalid Item Code");
        }
      }
    }
  };

  const handleItemNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < filteredDropdownItems.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filteredDropdownItems[selectedIndex];
      if (selected) {
        setPendingItem(selected);
        setItemNameSearch(selected.name.toUpperCase());
        setItemCodeSearch(selected.code);
        setShowItemDropdown(false);
        qtyRef.current?.focus();
      }
    }
  };

  const handleQtyKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (pendingItem) {
        addItemToOrder(pendingItem, parseFloat(itemQty) || 1);
      }
    }
  };

  const resetScreenToFresh = () => {
    setSelectedTableCode('');
    setSelectedWaiterCode('');
    setWaiterSearchTerm('');
    setCurrentOrder(null);
    setItemCodeSearch('');
    setItemNameSearch('');
    setItemQty('1');
    setPendingItem(null);
    setShowItemDropdown(false);
    refreshRunningOrders();
    setTimeout(() => tableRef.current?.focus(), 10);
  };

  const handleKOT = () => {
    if (!currentOrder || currentOrder.items.length === 0) return;
    const unprintedItems = currentOrder.items.filter(i => !i.isKOTPrinted);
    if (unprintedItems.length === 0) return alert("All items already printed to KOT!");
    
    setPrintQueue({ type: 'KOT', data: { order: currentOrder, items: unprintedItems } });
    const updatedOrder = { ...currentOrder, items: currentOrder.items.map(i => ({ ...i, isKOTPrinted: true })) };
    onOrderSave(updatedOrder);
    refreshRunningOrders();
    
    // Explicitly reset the screen as per user request to clear table entry after F8
    resetScreenToFresh();
  };

  const handleSettle = () => {
    if (!currentOrder || currentOrder.items.length === 0) return;
    const finalized = { ...currentOrder, status: 'Closed' as const, closedAt: Date.now(), paymentMode: 'CASH' };
    setPrintQueue({ type: 'Bill', data: finalized });
    onOrderSave(finalized);
    resetScreenToFresh();
  };

  useEffect(() => {
    const handleGlobal = (e: KeyboardEvent) => {
      if (e.key === 'F8') { e.preventDefault(); handleKOT(); }
      if (e.key === 'F12') { e.preventDefault(); handleSettle(); }
    };
    window.addEventListener('keydown', handleGlobal);
    return () => window.removeEventListener('keydown', handleGlobal);
  }, [currentOrder, handleKOT, handleSettle]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full bg-[#f8fafc] p-2">
      <div className="lg:col-span-8 flex flex-col gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-xl border-t-8 border-indigo-600 flex flex-wrap gap-4 items-end relative z-30">
          <div className="w-[110px]">
            <label className="text-[10px] font-black text-indigo-900 uppercase mb-1 block">Table (Enter)</label>
            <select 
              ref={tableRef}
              className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl text-sm p-3 outline-none focus:border-indigo-500 font-black"
              value={selectedTableCode}
              onChange={(e) => setSelectedTableCode(e.target.value)}
              onKeyDown={handleTableKeyDown}
            >
              <option value="">--</option>
              {tables.map(t => <option key={t.code} value={t.code}>{t.name.toUpperCase()}</option>)}
            </select>
          </div>
          
          <div className="w-[180px]">
            <label className="text-[10px] font-black text-indigo-900 uppercase mb-1 block">Waiter Search</label>
            <input 
              ref={waiterSearchRef}
              type="text"
              className="w-full p-3 border-2 border-gray-100 bg-gray-50 rounded-xl text-sm outline-none focus:border-indigo-500 uppercase font-black"
              placeholder="ENTER..."
              value={waiterSearchTerm}
              onChange={(e) => setWaiterSearchTerm(e.target.value.toUpperCase())}
              onKeyDown={handleWaiterKeyDown}
            />
          </div>

          <div className="w-[100px]">
            <label className="text-[10px] font-black text-indigo-900 uppercase mb-1 block text-blue-600">Item Code</label>
            <input 
              ref={itemCodeRef}
              type="text"
              className="w-full p-3 border-2 border-blue-100 bg-blue-50 rounded-xl text-sm outline-none focus:border-blue-500 uppercase font-black"
              placeholder="CODE"
              value={itemCodeSearch}
              onChange={(e) => setItemCodeSearch(e.target.value.toUpperCase())}
              onKeyDown={handleItemCodeKeyDown}
            />
          </div>

          <div className="flex-1 min-w-[250px] relative">
            <label className="text-[10px] font-black text-indigo-900 uppercase mb-1 block text-orange-600">Product Name Lookup</label>
            <input 
              ref={itemNameRef}
              type="text"
              className="w-full p-3 border-2 border-orange-100 bg-orange-50 rounded-xl text-sm outline-none focus:border-orange-500 uppercase font-black"
              placeholder="TYPE HERE..."
              value={itemNameSearch}
              autoComplete="off"
              onChange={(e) => {
                setItemNameSearch(e.target.value.toUpperCase());
                setShowItemDropdown(true);
                setSelectedIndex(0);
              }}
              onKeyDown={handleItemNameKeyDown}
              onFocus={() => itemNameSearch && setShowItemDropdown(true)}
              onBlur={() => setTimeout(() => setShowItemDropdown(false), 200)}
            />
            {showItemDropdown && filteredDropdownItems.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white border-2 border-indigo-500 rounded-xl shadow-2xl overflow-hidden z-[100]">
                {filteredDropdownItems.map((item, idx) => (
                  <div 
                    key={item.code}
                    className={`p-4 cursor-pointer flex justify-between items-center transition-colors border-b last:border-0 ${selectedIndex === idx ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-50 text-gray-800'}`}
                    onClick={() => {
                      setPendingItem(item);
                      setItemNameSearch(item.name.toUpperCase());
                      setItemCodeSearch(item.code);
                      qtyRef.current?.focus();
                    }}
                  >
                    <div className="flex flex-col">
                      <span className="text-xs font-black uppercase">{item.name}</span>
                      <span className={`text-[9px] font-bold ${selectedIndex === idx ? 'text-indigo-200' : 'text-gray-400'}`}>ID: {item.code}</span>
                    </div>
                    <span className="font-black">₹{item.rates[currentOrder?.modeCode || '1']}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="w-[80px]">
            <label className="text-[10px] font-black text-indigo-900 uppercase mb-1 block text-center">Qty</label>
            <input 
              ref={qtyRef}
              type="number"
              className="w-full p-3 border-2 border-gray-100 bg-gray-50 rounded-xl text-sm outline-none focus:border-indigo-500 font-black text-center"
              value={itemQty}
              onChange={(e) => setItemQty(e.target.value)}
              onKeyDown={handleQtyKeyDown}
              onFocus={(e) => e.target.select()} 
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100 flex-1 overflow-y-auto">
           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {items.map(item => (
                <button 
                  key={item.code}
                  onClick={() => {
                    setPendingItem(item);
                    setItemNameSearch(item.name.toUpperCase());
                    setItemCodeSearch(item.code);
                    qtyRef.current?.focus();
                  }}
                  className="bg-gray-50 p-4 rounded-2xl border-2 border-transparent hover:border-indigo-500 hover:bg-white transition group text-left shadow-sm"
                >
                  <p className="text-[9px] font-black text-gray-400">#{item.code}</p>
                  <p className="text-sm font-black text-gray-800 uppercase line-clamp-2 h-10">{item.name}</p>
                  <p className="text-indigo-600 font-black mt-2">₹{item.rates[currentOrder?.modeCode || '1']}</p>
                </button>
              ))}
           </div>
        </div>
      </div>

      <div className="lg:col-span-4 flex flex-col h-full">
        {selectedTableCode ? (
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-2xl flex flex-col h-full border-b-[10px] border-indigo-500">
            <div className="flex justify-between items-start mb-6 border-b border-slate-800 pb-4">
               <div>
                 <h2 className="text-2xl font-black uppercase tracking-tighter">Current Cart</h2>
                 <p className="text-[10px] text-slate-500 font-black uppercase">
                   {selectedTableCode ? `Table: ${tables.find(t => t.code === selectedTableCode)?.name}` : 'Fresh Order Entry'}
                 </p>
               </div>
               <div className="bg-indigo-600 px-4 py-1 rounded-full text-[10px] font-black uppercase">
                  {modes.find(m => m.code === currentOrder?.modeCode)?.name || 'NONE'}
               </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 mb-6 pr-2">
              {!currentOrder || currentOrder.items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full opacity-10">
                  <i className="fa-solid fa-receipt text-8xl mb-4"></i>
                  <p className="font-black text-xs uppercase tracking-widest text-center text-white">Cart is Empty</p>
                </div>
              ) : (
                currentOrder.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 rounded-2xl border bg-slate-800 border-indigo-500/20">
                     <span className="text-[10px] font-black text-slate-600">{idx+1}</span>
                     <div className="flex-1">
                        <div className="flex items-center gap-2">
                           <div className={`w-2 h-2 rounded-full ${item.isKOTPrinted ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`}></div>
                           <h4 className="text-xs font-black uppercase tracking-tight">{item.name}</h4>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                           <p className="text-[10px] text-slate-400 font-bold uppercase">₹{item.rate} x {item.qty}</p>
                           <p className="text-sm font-black text-white">₹{item.rate * item.qty}</p>
                        </div>
                     </div>
                  </div>
                ))
              )}
            </div>

            <div className="bg-slate-800 p-6 rounded-3xl space-y-4 shadow-inner">
               <div className="flex justify-between items-end border-t border-slate-700 pt-4">
                  <span className="text-xs font-black text-slate-400 uppercase">Grand Total</span>
                  <span className="text-4xl font-black text-indigo-400">₹{currentOrder?.totalAmount || 0}</span>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
               <button 
                 onClick={handleKOT}
                 disabled={!currentOrder || currentOrder.items.length === 0}
                 className="bg-indigo-600 hover:bg-indigo-500 p-5 rounded-2xl font-black uppercase text-xs flex flex-col items-center gap-2 shadow-xl transition active:scale-95 disabled:opacity-30"
               >
                 <i className="fa-solid fa-print text-xl"></i>
                 <span>KOT (F8)</span>
               </button>
               <button 
                 onClick={handleSettle}
                 disabled={!currentOrder || currentOrder.items.length === 0}
                 className="bg-emerald-600 hover:bg-emerald-500 p-5 rounded-2xl font-black uppercase text-xs flex flex-col items-center gap-2 shadow-xl transition active:scale-95 disabled:opacity-30"
               >
                 <i className="fa-solid fa-money-check-dollar text-xl"></i>
                 <span>CASH (F12)</span>
               </button>
            </div>
          </div>
        ) : (
          <div className="bg-slate-100 text-slate-900 p-6 rounded-3xl shadow-xl flex flex-col h-full border-t-8 border-slate-800">
            <div className="mb-6 pb-4 border-b border-slate-200">
               <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-800 flex items-center gap-2">
                 <i className="fa-solid fa-bolt text-amber-500"></i>
                 Running Status
               </h2>
               <p className="text-[10px] text-slate-400 font-black uppercase mt-1">Real-time Table Overview</p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 no-scrollbar">
               {runningOrders.length === 0 ? (
                 <div className="flex flex-col items-center justify-center h-full opacity-30 text-slate-400 py-10">
                    <i className="fa-solid fa-couch text-6xl mb-4"></i>
                    <p className="font-black text-xs uppercase tracking-widest">No Active Tables</p>
                 </div>
               ) : (
                 runningOrders.map((o) => {
                   const table = tables.find(t => t.code === o.tableCode);
                   const waiter = waiters.find(w => w.code === o.waiterCode);
                   return (
                     <div 
                       key={o.id} 
                       onClick={() => setSelectedTableCode(o.tableCode)}
                       className="group cursor-pointer bg-white p-5 rounded-2xl shadow-sm hover:shadow-md hover:ring-2 hover:ring-indigo-500 transition-all active:scale-[0.98]"
                     >
                        <div className="flex justify-between items-start">
                           <div>
                              <h3 className="text-lg font-black text-slate-800 uppercase leading-none">{table?.name || 'Table'}</h3>
                              <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Waiter: {waiter?.name || 'NOT ASSIGNED'}</p>
                           </div>
                           <div className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-[9px] font-black uppercase animate-pulse">
                              LIVE
                           </div>
                        </div>
                        <div className="flex justify-between items-end mt-4">
                           <div className="flex gap-1">
                              {o.items.slice(0, 3).map((item, idx) => (
                                <div key={idx} className="w-1.5 h-1.5 rounded-full bg-indigo-500/30"></div>
                              ))}
                              {o.items.length > 3 && <span className="text-[8px] font-bold text-indigo-400">+{o.items.length - 3}</span>}
                           </div>
                           <p className="text-xl font-black text-indigo-600">₹{o.totalAmount}</p>
                        </div>
                     </div>
                   );
                 })
               )}
            </div>

            <div className="mt-6 p-5 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
               <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase">Active Total</p>
                    <p className="text-2xl font-black text-slate-800">
                      ₹{runningOrders.reduce((acc, o) => acc + o.totalAmount, 0)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Tables</p>
                    <p className="text-2xl font-black text-indigo-600">{runningOrders.length}</p>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>

      {printQueue && (
        <ThermalPrintPreview 
          type={printQueue.type} 
          data={printQueue.data} 
          onClose={() => setPrintQueue(null)} 
          company={company}
          waiters={waiters}
          tables={tables}
          kitchens={kitchens}
        />
      )}
    </div>
  );
};

export default BillingScreen;
