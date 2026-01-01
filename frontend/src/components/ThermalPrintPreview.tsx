
import React from 'react';
import { CompanyMaster, Order, OrderItem, WaiterMaster, TableMaster, KitchenMaster } from '../types';

interface ThermalPrintPreviewProps {
  type: 'KOT' | 'Bill';
  data: any;
  company: CompanyMaster;
  waiters: WaiterMaster[];
  tables: TableMaster[];
  kitchens: KitchenMaster[];
  onClose: () => void;
}

const ThermalPrintPreview: React.FC<ThermalPrintPreviewProps> = ({ 
  type, data, company, waiters, tables, kitchens, onClose 
}) => {
  const isKOT = type === 'KOT';
  const order = data.order || data;
  const items: OrderItem[] = isKOT ? data.items : order.items;
  const waiter = waiters.find(w => w.code === order.waiterCode);
  const table = tables.find(t => t.code === order.tableCode);

  const sections = isKOT ? [...new Set(items.map(i => i.kitchenCode))] : [null];

  // Helper to get taxable value from inclusive rate
  const getTaxableRate = (item: OrderItem) => {
    if (!company.isGstEnabled) return item.rate;
    // Back-calculating from inclusive rate: Rate / (1 + GST%)
    return item.rate / (1 + (item.gstPercent / 100));
  };

  const cgstAmount = order.taxAmount / 2;
  const sgstAmount = order.taxAmount / 2;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 bg-gray-100 border-b flex justify-between items-center">
          <h3 className="font-bold flex items-center gap-2">
            <i className={`fa-solid ${isKOT ? 'fa-kitchen-set' : 'fa-receipt'} text-gray-600`}></i>
            Print Preview ({isKOT ? 'KOT' : 'Final Bill'})
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><i className="fa-solid fa-times"></i></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-200">
          {sections.map((sectionCode, idx) => (
            <div key={idx} className="bg-white shadow-md mx-auto mb-6 thermal-font p-6 text-sm text-black leading-tight border-b-4 border-dashed border-gray-300" style={{ width: '80mm' }}>
              {!isKOT ? (
                <div className="text-center mb-4">
                  <div className="font-bold text-lg uppercase mb-1">{company.name}</div>
                  <div className="text-[10px]">{company.address1}</div>
                  <div className="text-[10px]">{company.address2}</div>
                  {company.address3 && <div className="text-[10px]">{company.address3}</div>}
                  {company.isGstEnabled && company.gstNumber && (
                    <div className="font-bold mt-2 text-xs">GSTIN: {company.gstNumber}</div>
                  )}
                  <div className="border-t border-black my-2 border-dashed"></div>
                  <div className="font-bold uppercase tracking-widest">{company.isGstEnabled ? 'Tax Invoice' : 'Cash Bill'}</div>
                </div>
              ) : (
                <div className="text-center mb-4">
                  <div className="font-bold text-lg uppercase mb-1">KOT - {kitchens.find(k => k.code === sectionCode)?.name || 'Order'}</div>
                  <div className="border-t border-black my-2 border-dashed"></div>
                </div>
              )}

              <div className="space-y-1 mb-4">
                <div className="flex justify-between text-[11px]">
                  <span>Date: {new Date(order.createdAt).toLocaleDateString()}</span>
                  <span>Time: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Table: {table?.name || '---'}</span>
                  <span>Waiter: {waiter?.name || '---'}</span>
                </div>
                
                {!isKOT && (
                  <>
                    {/* Only show Bill No if GST is enabled */}
                    {company.isGstEnabled && (
                      <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-300">
                        <span className="text-[10px] uppercase font-bold text-gray-500">Invoice No:</span>
                        <span className="text-sm font-semibold text-black">#{order.billNo}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-gray-500">
                        {company.isGstEnabled ? 'Daily No:' : 'NO.'}
                      </span>
                      <span className="text-xl font-black text-black leading-none">{order.dailyNo}</span>
                    </div>
                  </>
                )}

                {isKOT && (
                   <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-300">
                      <span className="text-[10px] uppercase font-bold text-gray-500">Token NO.</span>
                      <span className="text-xl font-black text-black leading-none">{order.dailyNo}</span>
                   </div>
                )}
              </div>

              <div className="border-b border-black mb-2"></div>
              <div className="grid grid-cols-12 font-bold text-[11px] mb-2">
                <span className="col-span-1">#</span>
                <span className="col-span-6">ITEM</span>
                <span className="col-span-2 text-center">QTY</span>
                {!isKOT && <span className="col-span-3 text-right">AMT</span>}
              </div>
              <div className="border-b border-black mb-2 border-dashed"></div>

              {(isKOT ? items.filter(i => i.kitchenCode === sectionCode) : items).map((item, i) => {
                const taxableRate = getTaxableRate(item);
                const taxableAmt = taxableRate * item.qty;
                
                return (
                  <div key={i} className="grid grid-cols-12 text-[11px] mb-1">
                    <span className="col-span-1">{i + 1}</span>
                    <div className="col-span-6 flex flex-col">
                      <span className="uppercase">{item.name}</span>
                      {!isKOT && company.isGstEnabled && company.showItemTaxDetails && (
                          <span className="text-[8px] opacity-60">HSN:{item.hsn} GST:{item.gstPercent}%</span>
                      )}
                    </div>
                    <span className="col-span-2 text-center">{item.qty}</span>
                    {!isKOT && (
                        <span className="col-span-3 text-right">
                            {(company.isGstEnabled ? taxableAmt : (item.rate * item.qty)).toFixed(2)}
                        </span>
                    )}
                  </div>
                );
              })}

              {!isKOT && (
                <>
                  <div className="border-t border-black mt-4 pt-2 border-dashed"></div>
                  {company.isGstEnabled && (
                    <>
                        <div className="flex justify-between text-xs mb-1">
                            <span className="opacity-70">Taxable Value</span>
                            <span>₹{(order.totalAmount - order.taxAmount - order.roundOff).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                            <span className="opacity-70">CGST</span>
                            <span>₹{cgstAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                            <span className="opacity-70">SGST</span>
                            <span>₹{sgstAmount.toFixed(2)}</span>
                        </div>
                    </>
                  )}
                  <div className="flex justify-between text-xs mb-1">
                    <span className="opacity-70">Round Off</span>
                    <span>₹{order.roundOff.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm mt-2 pt-2 border-t border-black">
                    <span>GRAND TOTAL</span>
                    <span className="text-xl">₹{order.totalAmount}</span>
                  </div>
                  <div className="mt-4 text-[10px] text-center italic">
                    {company.isGstEnabled ? "GST Split 50:50 CGST & SGST" : "Net Bill Amount"}
                    <br/>
                    Thank you! Visit Again.
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 bg-white border-t flex gap-3">
          <button onClick={() => window.print()} className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2">
            <i className="fa-solid fa-print"></i> Print (ESC/POS)
          </button>
          <button onClick={onClose} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-lg font-bold">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThermalPrintPreview;
