import { useState, useEffect } from 'react';
import { 
  Search, 
  ChevronDown, 
  Download, 
  Plus,
  MoreVertical,
  Check,
  Clock,
  X,
  AlertCircle,
  MessageCircle,
  Trash2
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, query, orderBy, deleteDoc, doc, limit, startAfter, writeBatch, addDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAdmin } from '../../contexts/AdminContext';
import { exportToCsv } from '../../utils/exportCsv';
import { generateBulkInvoices, generateSingleInvoicePdf, shareInvoiceViaWhatsApp } from '../../utils/pdfGenerator';
import { TableBodySkeleton } from '../../components/ui/Skeleton';

// Mock data generator for testing
const MOCK_ORDERS = [
  { orderNumber: '#2453', totalAmount: 87, customerName: 'Carry Anna', customerAvatar: 'CA', paymentStatus: 'COMPLETE', fulfillmentStatus: 'CANCELLED', deliveryType: 'Cash on delivery', createdAt: '2023-12-12T12:56:00Z' },
  { orderNumber: '#2452', totalAmount: 7264, customerName: 'Milind Mikuja', customerAvatar: 'MM', paymentStatus: 'CANCELLED', fulfillmentStatus: 'READY TO PICKUP', deliveryType: 'Free shipping', createdAt: '2023-12-09T14:28:00Z' },
  { orderNumber: '#2451', totalAmount: 375, customerName: 'Stanly Drinkwater', customerAvatar: 'SD', paymentStatus: 'PENDING', fulfillmentStatus: 'COMPLETED', deliveryType: 'Local pickup', createdAt: '2023-12-04T12:56:00Z' },
  { orderNumber: '#2450', totalAmount: 657, customerName: 'Josef Stravinsky', customerAvatar: 'JS', paymentStatus: 'CANCELLED', fulfillmentStatus: 'PARTIALLY FULFILLED', deliveryType: 'Standard shipping', createdAt: '2023-12-01T04:07:00Z' },
  { orderNumber: '#2449', totalAmount: 9562, customerName: 'Igor Borvibson', customerAvatar: 'IB', paymentStatus: 'FAILED', fulfillmentStatus: 'PARTIALLY FULFILLED', deliveryType: 'Express', createdAt: '2023-11-28T19:28:00Z' },
  { orderNumber: '#2448', totalAmount: 46, customerName: 'Katerina Karenin', customerAvatar: 'KK', paymentStatus: 'PAID', fulfillmentStatus: 'UNFULFILLED', deliveryType: 'Local delivery', createdAt: '2023-11-24T10:16:00Z' },
  { orderNumber: '#2447', totalAmount: 953, customerName: 'Roy Anderson', customerAvatar: 'RA', paymentStatus: 'PENDING', fulfillmentStatus: 'FULFILLED', deliveryType: 'Cash on delivery', createdAt: '2023-11-18T17:43:00Z' },
  { orderNumber: '#2446', totalAmount: 12, customerName: 'Martina scorcese', customerAvatar: 'MS', paymentStatus: 'PENDING', fulfillmentStatus: 'FULFILLED', deliveryType: 'Standard shipping', createdAt: '2023-11-18T02:09:00Z' },
];

export default function OrderList() {
  const navigate = useNavigate();
  const { ordersState } = useAdmin();
  const { data: orders, loading, pageSize, setPageSize, currentPage, setCurrentPage, hasNextPage, setCursors } = ordersState;

  const [activeTab, setActiveTab] = useState('All');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  
  // Bulk Download
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bulkProgress, setBulkProgress] = useState('');

  const handleWhatsApp = async (order: any) => {
    await shareInvoiceViaWhatsApp(order);
  };

  const generateMockOrders = async () => {
    try {
      for (const order of MOCK_ORDERS) {
        await setDoc(doc(db, 'orders', order.orderNumber), order);
      }
    } catch (error) {
      alert("Error generating mock data. Check your Firebase Rules for 'orders' collection!");
    }
  };

  const getPaymentBadge = (status: string) => {
    switch(status?.toUpperCase()) {
      case 'COMPLETE':
      case 'PAID':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><Check className="w-3 h-3"/> {status}</span>;
      case 'PENDING':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><Clock className="w-3 h-3"/> {status}</span>;
      case 'FAILED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><X className="w-3 h-3"/> {status}</span>;
      case 'CANCELLED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-slate-500/10 text-slate-400 border border-slate-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><X className="w-3 h-3"/> {status}</span>;
      default:
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-slate-500/10 text-slate-400 border border-slate-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase">{status}</span>;
    }
  };

  const getFulfillmentBadge = (status: string) => {
    switch(status?.toUpperCase()) {
      case 'COMPLETED':
      case 'FULFILLED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><Check className="w-3 h-3"/> {status}</span>;
      case 'PARTIALLY FULFILLED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><AlertCircle className="w-3 h-3"/> {status}</span>;
      case 'UNFULFILLED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><X className="w-3 h-3"/> {status}</span>;
      case 'READY TO PICKUP':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><Clock className="w-3 h-3"/> {status}</span>;
      case 'CANCELLED':
      case 'CANCELED':
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-slate-500/10 text-slate-400 border border-slate-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase"><X className="w-3 h-3"/> {status}</span>;
      default:
        return <span className="flex items-center gap-1 w-max px-2 py-1 bg-slate-500/10 text-slate-400 border border-slate-500/20 text-[10px] font-bold rounded-md tracking-widest uppercase">{status}</span>;
    }
  };

  const tabs = [
    { name: 'All', count: orders.length },
    { name: 'Pending payment', count: orders.filter(o => ['PENDING'].includes(o.paymentStatus?.toUpperCase())).length },
    { name: 'Unfulfilled', count: orders.filter(o => ['UNFULFILLED'].includes(o.fulfillmentStatus?.toUpperCase())).length },
    { name: 'Completed', count: orders.filter(o => ['COMPLETED', 'FULFILLED'].includes(o.fulfillmentStatus?.toUpperCase())).length },
    { name: 'Refunded', count: 0 },
    { name: 'Failed', count: orders.filter(o => ['FAILED'].includes(o.paymentStatus?.toUpperCase())).length }
  ];

  const handleDeleteOrder = async (orderId: string) => {
    if (window.confirm("Are you sure you want to delete this invoice/order?")) {
      try {
        await deleteDoc(doc(db, "orders", orderId));
        alert("Order deleted successfully!");
      } catch (error) {
        console.error("Error deleting order:", error);
        alert("Failed to delete order.");
      }
    }
  };

  const filteredOrders = orders.filter(order => {
    // Tab filtering
    if (activeTab === 'Pending payment' && !['PENDING'].includes(order.paymentStatus?.toUpperCase())) return false;
    if (activeTab === 'Unfulfilled' && !['UNFULFILLED'].includes(order.fulfillmentStatus?.toUpperCase())) return false;
    if (activeTab === 'Completed' && !['COMPLETED', 'FULFILLED'].includes(order.fulfillmentStatus?.toUpperCase())) return false;
    if (activeTab === 'Failed' && !['FAILED'].includes(order.paymentStatus?.toUpperCase())) return false;

    // Search filtering
    if (searchTerm && !(
      order.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      order.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
    )) return false;

    // Dropdown filters
    if (paymentFilter && order.paymentStatus?.toUpperCase() !== paymentFilter.toUpperCase()) return false;
    if (fulfillmentFilter && order.fulfillmentStatus?.toUpperCase() !== fulfillmentFilter.toUpperCase()) return false;
    
    // Type filtering (Offline POS vs Online)
    if (typeFilter === 'OFFLINE' && order.deliveryType !== 'In-Store POS') return false;
    if (typeFilter === 'ONLINE' && order.deliveryType === 'In-Store POS') return false;

    return true;
  });

  return (
    <div className="text-[#ededed] pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium text-[#ededed] tracking-tight">Orders</h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">Online inquiries and in-store POS invoices</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportToCsv('orders.csv', orders)}
            className="flex items-center gap-1.5 text-[13px] font-medium text-[#a1a1a6] hover:text-[#ededed] bg-[#19191b] border border-[#ededed]/10 px-3.5 h-9 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" strokeWidth={1.5} />
            <span>Export CSV</span>
          </button>
          <Link
            to="/admin/offline-sale"
            className="flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 h-9 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>New POS order</span>
          </Link>
        </div>
      </div>

      <div className="bg-[#19191b] border border-[#ededed]/8 rounded-2xl overflow-hidden flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-[#ededed]/8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className={`flex items-center px-5 h-11 text-[13px] font-medium whitespace-nowrap transition-colors relative ${
                activeTab === tab.name ? 'text-[#ededed]' : 'text-[#85858b] hover:text-[#ededed]'
              }`}
            >
              <span>{tab.name}</span>
              <span className="ml-1.5 text-[12px] font-mono text-[#85858b] tabular-nums">{tab.count}</span>
              {activeTab === tab.name && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#dc2626]" />
              )}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="p-4 border-b border-[#ededed]/8 flex flex-wrap items-center justify-between gap-3 bg-[#141415]">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Search orders"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 pl-9 pr-3 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 placeholder:text-[#85858b]"
              />
            </div>

            <div className="relative">
              <select
                className="appearance-none bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 pl-3 pr-8 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 cursor-pointer"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
              >
                <option value="" className="bg-[#19191b]">Payment: All</option>
                <option value="PAID" className="bg-[#19191b]">Paid</option>
                <option value="PENDING" className="bg-[#19191b]">Pending</option>
                <option value="FAILED" className="bg-[#19191b]">Failed</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#85858b] pointer-events-none" strokeWidth={1.5} />
            </div>

            <div className="relative">
              <select
                className="appearance-none bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 pl-3 pr-8 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 cursor-pointer"
                value={fulfillmentFilter}
                onChange={(e) => setFulfillmentFilter(e.target.value)}
              >
                <option value="" className="bg-[#19191b]">Fulfillment: All</option>
                <option value="FULFILLED" className="bg-[#19191b]">Fulfilled</option>
                <option value="UNFULFILLED" className="bg-[#19191b]">Unfulfilled</option>
                <option value="CANCELLED" className="bg-[#19191b]">Cancelled</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#85858b] pointer-events-none" strokeWidth={1.5} />
            </div>

            <div className="relative">
              <select
                className="appearance-none bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 pl-3 pr-8 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 cursor-pointer"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="" className="bg-[#19191b]">Channel: All</option>
                <option value="ONLINE" className="bg-[#19191b]">Online</option>
                <option value="OFFLINE" className="bg-[#19191b]">In-store POS</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#85858b] pointer-events-none" strokeWidth={1.5} />
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:border-l lg:border-[#ededed]/10 lg:pl-3">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 px-2.5 text-[12px] font-mono text-[#ededed] focus:outline-none focus:border-[#ededed]/25"
                title="Start date"
              />
              <span className="text-[#85858b] text-[12px]">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-[#19191b] border border-[#ededed]/10 rounded-lg h-9 px-2.5 text-[12px] font-mono text-[#ededed] focus:outline-none focus:border-[#ededed]/25"
                title="End date"
              />
              <button
                onClick={() => {
                  if (!startDate || !endDate) {
                    alert('Please select start and end dates');
                    return;
                  }
                  generateBulkInvoices(
                    startDate,
                    endDate,
                    { paymentFilter, fulfillmentFilter, typeFilter, searchTerm, activeTab },
                    setBulkProgress
                  );
                }}
                disabled={!!bulkProgress}
                className="bg-[#232325] text-[#ededed] border border-[#ededed]/10 hover:bg-[#2c2c2e] disabled:opacity-50 disabled:cursor-not-allowed px-3 h-9 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap"
              >
                {bulkProgress ? 'Processing...' : 'Download PDFs'}
              </button>
            </div>
          </div>

          {bulkProgress && (
            <span className="text-[12px] font-mono text-[#a1a1a6]">{bulkProgress}</span>
          )}
          {orders.length === 0 && !loading && (
            <button
              onClick={generateMockOrders}
              className="bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] border border-[#ededed]/10 px-3 h-9 rounded-lg text-[12px] font-medium transition-colors"
            >
              Generate sample orders
            </button>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ededed]/8 text-[12px] text-[#85858b]">
                <th className="p-4 w-10 text-center">
                  <input type="checkbox" className="w-4 h-4 rounded bg-[#141415] border-[#ededed]/20 accent-[#dc2626] cursor-pointer" />
                </th>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium text-right">Total</th>
                <th className="p-4 font-medium">Customer</th>
                <th className="p-4 font-medium">Payment</th>
                <th className="p-4 font-medium">Fulfillment</th>
                <th className="p-4 font-medium">Channel</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="text-[13px] divide-y divide-[#ededed]/6">
              {loading ? (
                <TableBodySkeleton columns={9} rows={5} />
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-[#85858b]">
                    No orders match the current filters
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order, i) => (
                  <tr
                    key={order.id || i}
                    onClick={() => order.id && navigate(`/admin/orders/${order.id}`)}
                    className="hover:bg-[#232325] transition-colors cursor-pointer"
                  >
                    <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" className="w-4 h-4 rounded bg-[#141415] border-[#ededed]/20 accent-[#dc2626] cursor-pointer" />
                    </td>
                    <td className="p-4 font-mono text-[#ededed] text-[12px] tabular-nums">
                      {order.orderNumber}
                    </td>
                    <td className="p-4 font-mono font-medium text-[#ededed] text-right tabular-nums">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#232325] border border-[#ededed]/8 flex items-center justify-center text-[11px] font-medium text-[#ededed] shrink-0">
                          {order.customerAvatar || (order.customerName ? order.customerName.substring(0, 2).toUpperCase() : 'CU')}
                        </div>
                        <div className="flex flex-col items-start min-w-0">
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              const targetId = order.customerId || order.customerPhone || order.customerEmail || order.customerName || '';
                              if (targetId) {
                                navigate(`/admin/customers/${encodeURIComponent(targetId)}`);
                              }
                            }}
                            title="View customer profile"
                            className="font-medium text-[#ededed] hover:text-[#dc2626] cursor-pointer truncate"
                          >
                            {order.customerName || 'Customer'}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWhatsApp(order);
                            }}
                            className="text-[11px] text-[#4cc38a] hover:underline flex items-center gap-1 mt-0.5"
                          >
                            <MessageCircle className="w-3 h-3" strokeWidth={1.5} />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">{getPaymentBadge(order.paymentStatus)}</td>
                    <td className="p-4">{getFulfillmentBadge(order.fulfillmentStatus)}</td>
                    <td className="p-4 text-[#a1a1a6] text-[12px]">{order.deliveryType}</td>
                    <td className="p-4 text-[#85858b] text-[12px] font-mono whitespace-nowrap tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })},{' '}
                      {new Date(order.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteOrder(order.id);
                        }}
                        className="text-[#85858b] hover:text-[#e5484d] p-1.5 rounded-lg hover:bg-[#e5484d]/10 transition-colors"
                        title="Delete invoice"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-[#ededed]/8 flex items-center justify-between text-[12px] text-[#85858b]">
          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap">Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(0);
                setCursors([null]);
              }}
              className="bg-[#141415] border border-[#ededed]/10 rounded-lg h-8 px-2 text-[#ededed] font-mono outline-none cursor-pointer"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={75}>75</option>
              <option value={100}>100</option>
            </select>
          </div>
          <div className="flex gap-2 items-center">
            <span className="mr-2 font-mono tabular-nums">Page {currentPage + 1}</span>
            <button
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={currentPage === 0 || loading}
              className="px-3 h-8 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={!hasNextPage || loading}
              className="px-3 h-8 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
