
import React, { useState, useMemo } from 'react';
import { 
  Order, ItemMaster, WaiterMaster, TableMaster, ModeMaster, CompanyMaster
} from '../types';

interface ReportsDashboardProps {
  orders: Order[];
  items: ItemMaster[];
  waiters: WaiterMaster[];
  tables: TableMaster[];
  modes: ModeMaster[];
  company: CompanyMaster;
}

const ReportsDashboard: React.FC<ReportsDashboardProps> = ({ 
  orders, items, waiters, tables, modes, company 
}) => {
  const [fromDate, setFromDate] = useState(new Date(new Date().setHours(0,0,0,0)).toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date(new Date().setHours(23,59,59,999)).toISOString().split('T')[0]);
  const [reportType, setReportType] = useState<'item' | 'waiter' | 'table' | 'mode' | 'gst'>('item');
  const [gstView, setGstView] = useState<'bill' | 'hsn'>('bill');
  const [printLayout, setPrintLayout] = useState<'a4' | 'thermal' | 'half'>('a4');
  const [showPreview, setShowPreview] = useState(false);

  const filteredOrders = useMemo(() => {
    const start = new Date(fromDate).getTime();
    const end = new Date(toDate).setHours(23,59,59,999);
    return orders.filter(o => o.createdAt >= start && o.createdAt <= end && o.status === 'Closed');
  }, [orders, fromDate, toDate]);

  const reportData = useMemo(() => {
    if (reportType === 'item') {
      const map: Record<string, { name: string; value: number; qty: number }> = {};
      filteredOrders.forEach(o => {
        o.items.forEach(i => {
          if (!map[i.itemCode]) map[i.itemCode] = { name: i.name, value: 0, qty: 0 };
          map[i.itemCode].value += i.rate * i.qty;
          map[i.itemCode].qty += i.qty;
        });
      });
      return Object.values(map).sort((a, b) => b.qty - a.qty);
    } else if (reportType === 'waiter') {
      const map: Record<string, { name: string; value: number; count: number }> = {};
      filteredOrders.forEach(o => {
        const w = waiters.find(waiter => waiter.code === o.waiterCode)?.name || 'Unknown';
        if (!map[o.waiterCode]) map[o.waiterCode] = { name: w, value: 0, count: 0 };
        map[o.waiterCode].value += o.totalAmount;
        map[o.waiterCode].count += 1;
      });
      return Object.values(map).sort((a,b) => b.value - a.value);
    } else if (reportType === 'mode') {
      const map: Record<string, { name: string; value: number; count: number }> = {};
      filteredOrders.forEach(o => {
        const m = modes.find(mode => mode.code === o.modeCode)?.name || 'Unknown';
        if (!map[o.modeCode]) map[o.modeCode] = { name: m, value: 0, count: 0 };
        map[o.modeCode].value += o.totalAmount;
        map[o.modeCode].count += 1;
      });
      return Object.values(map);
    }
    return [];
  }, [filteredOrders, reportType, waiters, modes]);

  const gstBillReport = useMemo(() => {
    return filteredOrders.map(o => ({
      billNo: o.billNo,
      date: new Date(o.closedAt || o.createdAt).toLocaleDateString(),
      total: o.totalAmount,
      tax: o.taxAmount,
      taxable: o.totalAmount - o.taxAmount - o.roundOff
    })).sort((a,b) => a.billNo - b.billNo);
  }, [filteredOrders]);

  const hsnReportData = useMemo(() => {
    const map: Record<string, { hsn: string; gstPercent: number; taxable: number; cgst: number; sgst: number; total: number }> = {};
    filteredOrders.forEach(o => {
      o.items.forEach(item => {
        const key = `${item.hsn}-${item.gstPercent}`;
        if (!map[key]) {
          map[key] = { hsn: item.hsn, gstPercent: item.gstPercent, taxable: 0, cgst: 0, sgst: 0, total: 0 };
        }
        const lineTotal = item.rate * item.qty;
        const taxable = lineTotal / (1 + (item.gstPercent / 100));
        const tax = lineTotal - taxable;
        
        map[key].taxable += taxable;
        map[key].cgst += tax / 2;
        map[key].sgst += tax / 2;
        map[key].total += lineTotal;
      });
    });
    return Object.values(map).sort((a, b) => a.hsn.localeCompare(b.hsn));
  }, [filteredOrders]);

  const totalSales = filteredOrders.reduce((acc, o) => acc + o.totalAmount, 0);

  const handlePrintRequest = (layout: 'a4' | 'thermal' | 'half') => {
    setPrintLayout(layout);
    setShowPreview(true);
  };

  const executePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6">
      <style>{`
        @media print {
          .no-print, header, nav, aside, .sidebar-container, .header-container, .preview-modal-overlay { 
            display: none !important; 
          }
          
          body, #root, main {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            width: 100% !important;
          }

          #printable-report-final {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            background: white !important;
            width: ${printLayout === 'thermal' ? '80mm' : '100%'} !important;
            padding: ${printLayout === 'thermal' ? '2mm' : '10mm'} !important;
          }

          ${printLayout === 'half' ? `
            @page { size: A5 landscape; margin: 0; }
            #printable-report-final { width: 210mm !important; height: 148mm !important; overflow: hidden; }
          ` : ''}

          ${printLayout === 'thermal' ? `
            .thermal-font { font-family: 'Courier New', Courier, monospace !important; font-size: 11px !important; }
            table { font-size: 10px !important; width: 100% !important; border-collapse: collapse !important; }
            th, td { border-bottom: 1px dashed #000 !important; padding: 4px 2px !important; }
          ` : `
            #printable-report-final { font-family: 'Inter', sans-serif !important; }
            table { width: 100% !important; border-collapse: collapse !important; }
            th, td { border-bottom: 1px solid #ddd !important; padding: 8px !important; }
          `}
        }
      `}</style>

      {/* Control Panel */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap gap-6 items-end no-print">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold text-gray-400 uppercase mb-1">From Date</label>
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="w-full p-2 border rounded-lg font-bold text-gray-700"/>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold text-gray-400 uppercase mb-1">To Date</label>
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="w-full p-2 border rounded-lg font-bold text-gray-700"/>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Select Report Type</label>
          <div className="flex border rounded-lg overflow-hidden bg-gray-50">
            {(['item', 'waiter', 'mode', 'gst'] as const).map(t => (
              <button 
                key={t}
                onClick={() => setReportType(t)}
                className={`flex-1 p-2 text-[10px] font-black uppercase transition ${reportType === t ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        
        {reportType === 'gst' && (
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">GST Report Type</label>
            <div className="flex border rounded-lg overflow-hidden bg-gray-50">
              <button onClick={() => setGstView('bill')} className={`flex-1 p-2 text-[10px] font-black uppercase transition ${gstView === 'bill' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>Bill-wise</button>
              <button onClick={() => setGstView('hsn')} className={`flex-1 p-2 text-[10px] font-black uppercase transition ${gstView === 'hsn' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>HSN-wise</button>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <div className="flex rounded-lg overflow-hidden shadow-lg">
            <button 
              onClick={() => handlePrintRequest('a4')}
              className="bg-slate-800 text-white px-5 py-2.5 font-black uppercase text-[10px] flex items-center gap-2 hover:bg-slate-900 transition border-r border-slate-700"
            >
              <i className="fa-solid fa-file-lines"></i> A4 Full
            </button>
            <button 
              onClick={() => handlePrintRequest('half')}
              className="bg-slate-700 text-white px-5 py-2.5 font-black uppercase text-[10px] flex items-center gap-2 hover:bg-slate-800 transition"
            >
              A4 Half
            </button>
          </div>
          <button 
            onClick={() => handlePrintRequest('thermal')}
            className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-black uppercase text-[10px] flex items-center gap-2 shadow-lg hover:bg-emerald-700 transition"
          >
            <i className="fa-solid fa-receipt"></i> 3" Local
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 preview-modal-overlay">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={() => setShowPreview(false)}></div>
          
          <div className={`bg-white rounded-2xl shadow-2xl flex flex-col relative z-10 overflow-hidden transition-all duration-300 ${printLayout === 'thermal' ? 'max-w-md w-full' : 'max-w-5xl w-full'}`}>
            <div className="p-4 bg-gray-100 border-b flex justify-between items-center no-print">
               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                    <i className="fa-solid fa-print"></i>
                 </div>
                 <div>
                    <h3 className="font-black text-xs uppercase tracking-tight text-indigo-900">Report Print Preview</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase">{printLayout.toUpperCase()} Layout</p>
                 </div>
               </div>
               <button onClick={() => setShowPreview(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-red-50 text-gray-400 hover:text-red-600 transition">
                  <i className="fa-solid fa-times text-xl"></i>
               </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-gray-200/50 flex justify-center">
               <div 
                 id="printable-report-final" 
                 className={`bg-white shadow-2xl transition-all ${printLayout === 'thermal' ? 'thermal-font' : 'p-8 md:p-12'}`}
                 style={{ 
                   width: printLayout === 'thermal' ? '80mm' : (printLayout === 'half' ? '210mm' : '100%'),
                   minHeight: printLayout === 'half' ? '148mm' : 'auto'
                 }}
               >
                  <div className="text-center mb-8">
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-indigo-950 leading-none">{company.name}</h2>
                    <p className="text-[10px] font-bold text-gray-400 mt-2 uppercase tracking-widest border-b border-gray-100 pb-2">
                      {reportType.toUpperCase()} {reportType === 'gst' ? (gstView === 'hsn' ? 'HSN-WISE ' : 'BILL-WISE ') : ''}SALES REPORT
                    </p>
                    <div className="flex justify-center gap-4 mt-2 text-[9px] font-black text-indigo-600">
                       <span>FROM: {fromDate}</span>
                       <span>TO: {toDate}</span>
                    </div>
                  </div>

                  <table className="w-full text-left">
                    <thead>
                      {reportType === 'gst' && gstView === 'hsn' ? (
                        <tr className={`${printLayout === 'thermal' ? 'border-b border-black' : 'border-b-2 border-indigo-900'} font-black uppercase text-[9px] text-indigo-950`}>
                          <th className="py-2 pr-1">HSN/GST</th>
                          <th className="py-2 px-1 text-right">Taxable</th>
                          <th className="py-2 px-1 text-right">CGST</th>
                          <th className="py-2 px-1 text-right">SGST</th>
                          <th className="py-2 pl-1 text-right">Total</th>
                        </tr>
                      ) : (
                        <tr className={`${printLayout === 'thermal' ? 'border-b border-black' : 'border-b-2 border-indigo-900'} font-black uppercase text-[10px] text-indigo-950`}>
                          <th className="py-2 pr-2">Description</th>
                          <th className="py-2 px-2 text-center">{reportType === 'item' ? 'Qty' : (reportType === 'gst' ? 'Bills' : 'Count')}</th>
                          <th className="py-2 pl-2 text-right">Amount</th>
                        </tr>
                      )}
                    </thead>
                    <tbody className={`${printLayout === 'thermal' ? '' : 'divide-y divide-gray-100'}`}>
                      {reportType === 'gst' ? (
                        gstView === 'hsn' ? (
                          hsnReportData.map((row, idx) => (
                            <tr key={idx} className="text-[10px]">
                              <td className="py-2 font-black uppercase">{row.hsn} <span className="opacity-50 text-[8px]">({row.gstPercent}%)</span></td>
                              <td className="py-2 text-right font-bold">₹{row.taxable.toFixed(2)}</td>
                              <td className="py-2 text-right font-bold">₹{row.cgst.toFixed(2)}</td>
                              <td className="py-2 text-right font-bold">₹{row.sgst.toFixed(2)}</td>
                              <td className="py-2 text-right font-black">₹{row.total.toFixed(2)}</td>
                            </tr>
                          ))
                        ) : (
                          gstBillReport.map((row, idx) => (
                            <tr key={idx} className="text-[11px]">
                              <td className="py-2 font-black uppercase">Bill #{row.billNo}</td>
                              <td className="py-2 text-center font-bold text-gray-400">{row.date}</td>
                              <td className="py-2 text-right font-black">₹{row.total.toLocaleString()}</td>
                            </tr>
                          ))
                        )
                      ) : (
                        reportData.map((row, idx) => (
                          <tr key={idx} className="text-[11px]">
                            <td className="py-2 font-black uppercase leading-tight pr-2">{row.name}</td>
                            <td className="py-2 text-center font-bold px-2">{(row as any).qty || (row as any).count}</td>
                            <td className="py-2 text-right font-black pl-2">₹{row.value.toLocaleString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot>
                       <tr className={`${printLayout === 'thermal' ? 'border-t border-black mt-2' : 'border-t-4 border-indigo-900 bg-indigo-50'} font-black text-indigo-950`}>
                          <td className="py-4 px-2 uppercase text-xs" colSpan={reportType === 'gst' && gstView === 'hsn' ? 4 : 1}>Summary Total</td>
                          {!(reportType === 'gst' && gstView === 'hsn') && (
                            <td className="py-4 px-2 text-center">
                              {reportType === 'item' ? reportData.reduce((acc, r) => acc + (r as any).qty, 0) : ''}
                            </td>
                          )}
                          <td className="py-4 px-2 text-right text-xl">₹{totalSales.toLocaleString()}</td>
                       </tr>
                    </tfoot>
                  </table>

                  <div className="mt-10 pt-4 border-t border-dashed border-gray-200 text-center">
                    <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Powered by BharatPOS v1.0</p>
                    <p className="text-[8px] font-bold text-gray-400 italic">Printed on: {new Date().toLocaleString()}</p>
                  </div>
               </div>
            </div>

            <div className="p-6 bg-white border-t flex gap-4 no-print shadow-inner">
               <button onClick={executePrint} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-3 shadow-xl hover:bg-indigo-700 active:scale-95 transition">
                  <i className="fa-solid fa-print text-xl"></i> 
                  <span>Print Now (F12)</span>
               </button>
               <button onClick={() => setShowPreview(false)} className="w-1/3 bg-gray-100 text-gray-500 py-4 rounded-2xl font-black uppercase text-xs hover:bg-gray-200 active:scale-95 transition">
                  Close (ESC)
               </button>
            </div>
          </div>
        </div>
      )}

      {/* On-screen Data Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden no-print">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 className="text-xl font-black text-indigo-950 uppercase tracking-tight">
              {reportType === 'gst' ? (gstView === 'hsn' ? 'HSN-Wise Summary' : 'Bill-Wise Summary') : 'Sales Preview'}
            </h2>
            <p className="text-xs font-bold text-gray-400 uppercase">Live records from {fromDate} to {toDate}</p>
          </div>
          <div className="text-right">
             <p className="text-[10px] font-black text-gray-400 uppercase">Grand Total</p>
             <p className="text-2xl font-black text-indigo-600">₹{totalSales.toLocaleString()}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
           <table className="w-full text-left">
              <thead>
                {reportType === 'gst' && gstView === 'hsn' ? (
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase">
                    <th className="px-8 py-4">HSN CODE / GST%</th>
                    <th className="px-8 py-4 text-right">Taxable</th>
                    <th className="px-8 py-4 text-right">CGST</th>
                    <th className="px-8 py-4 text-right">SGST</th>
                    <th className="px-8 py-4 text-right">Net Total</th>
                  </tr>
                ) : (
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase">
                    <th className="px-8 py-4">Reference</th>
                    <th className="px-8 py-4 text-center">Quantity / Count</th>
                    <th className="px-8 py-4 text-right">Revenue Share</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-50">
                {reportType === 'gst' ? (
                  gstView === 'hsn' ? (
                    hsnReportData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-indigo-50/20 transition group">
                        <td className="px-8 py-4">
                          <span className="font-black text-indigo-900 uppercase">{row.hsn}</span>
                          <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-black">{row.gstPercent}% GST</span>
                        </td>
                        <td className="px-8 py-4 text-right font-bold text-gray-600">₹{row.taxable.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-8 py-4 text-right font-bold text-gray-600">₹{row.cgst.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-8 py-4 text-right font-bold text-gray-600">₹{row.sgst.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-8 py-4 text-right font-black text-indigo-950">₹{row.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))
                  ) : (
                    gstBillReport.map((row, idx) => (
                      <tr key={idx} className="hover:bg-indigo-50/20 transition group">
                        <td className="px-8 py-4">
                          <span className="font-black text-indigo-900 uppercase">Invoice #{row.billNo}</span>
                          <p className="text-[10px] text-gray-400 font-bold">{row.date}</p>
                        </td>
                        <td className="px-8 py-4 text-center text-gray-400 font-bold">-</td>
                        <td className="px-8 py-4 text-right font-black text-indigo-950">₹{row.total.toLocaleString()}</td>
                      </tr>
                    ))
                  )
                ) : (
                  reportData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-indigo-50/20 transition group">
                      <td className="px-8 py-4">
                        <span className="font-black text-indigo-900 uppercase">{row.name}</span>
                      </td>
                      <td className="px-8 py-4 text-center font-bold text-gray-600">{(row as any).qty || (row as any).count}</td>
                      <td className="px-8 py-4 text-right font-black text-indigo-950">₹{row.value.toLocaleString()}</td>
                    </tr>
                  ))
                )}
                {(reportType === 'gst' ? (gstView === 'hsn' ? hsnReportData : gstBillReport) : reportData).length === 0 && (
                   <tr>
                     <td colSpan={5} className="px-8 py-20 text-center text-gray-300 font-black uppercase italic tracking-widest">No Sales Found for Date Range</td>
                   </tr>
                )}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsDashboard;
