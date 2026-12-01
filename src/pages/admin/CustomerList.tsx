import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Download, Mail, Phone, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { setDoc, doc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import { db } from '../../lib/firebase';
import { useAdmin } from '../../contexts/AdminContext';
import { exportToCsv } from '../../utils/exportCsv';
import { TableBodySkeleton } from '../../components/ui/Skeleton';

export default function CustomerList() {
  const navigate = useNavigate();
  const { customersState } = useAdmin();
  const {
    data: customers,
    loading,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    hasNextPage,
    setCursors,
  } = customersState;

  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    address: '',
  });

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.phone) {
      alert('Name and Phone are required.');
      return;
    }
    try {
      const customerId = newCustomer.phone || `${createSlug(newCustomer.name)}-${generateShortId()}`;
      await setDoc(doc(db, 'customers', customerId), {
        ...newCustomer,
        totalSpent: 0,
        ordersCount: 0,
        createdAt: new Date().toISOString(),
      });
      setIsAddModalOpen(false);
      setNewCustomer({ name: '', email: '', phone: '', city: '', address: '' });
    } catch (error) {
      console.error('Error adding customer:', error);
      alert('Failed to add customer. Please check your permissions.');
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone?.includes(searchTerm)
  );

  return (
    <div className="space-y-6 text-[#ededed]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">Customers</h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">
            Click any customer row to see their phone number, past orders, repairs, and viewed products.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => exportToCsv('customers.csv', customers)}
            className="px-4 h-10 text-[13px] font-medium text-[#ededed] bg-[#19191b] border border-[#ededed]/10 rounded-lg hover:bg-[#232325] transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 h-10 rounded-lg text-[13px] font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>Add customer</span>
          </button>
        </div>
      </div>

      <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#ededed]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141415]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#85858b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search by customer name, phone, or email"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#19191b] border border-[#ededed]/12 rounded-lg h-10 pl-10 pr-4 text-[14px] w-full focus:outline-none focus:border-[#ededed]/30 text-[#ededed] placeholder-[#85858b]"
            />
          </div>
          <div className="text-[13px] font-mono text-[#85858b] tabular-nums">
            Showing {filteredCustomers.length} of {customers.length} customers
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-left text-[13px] text-[#85858b] border-b border-[#ededed]/8">
                <th className="px-5 py-3.5 font-medium">Customer</th>
                <th className="px-5 py-3.5 font-medium">Phone & email</th>
                <th className="px-5 py-3.5 font-medium text-center">Orders</th>
                <th className="px-5 py-3.5 font-medium text-right">Total spent</th>
                <th className="px-5 py-3.5 font-medium">City</th>
                <th className="px-5 py-3.5 font-medium text-right">Added</th>
                <th className="px-5 py-3.5 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="text-[14px]">
              {loading ? (
                <TableBodySkeleton columns={7} rows={5} />
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#85858b] text-[14px]">
                    No customers match your search
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => navigate(`/admin/customers/${customer.id}`)}
                    className="border-t border-[#ededed]/6 hover:bg-[#232325] transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#232325] border border-[#ededed]/10 text-[#ededed] flex items-center justify-center font-medium text-[13px] shrink-0">
                          {customer.name?.substring(0, 2).toUpperCase() || 'CU'}
                        </div>
                        <div className="font-medium text-[#ededed] group-hover:text-white">
                          {customer.name || 'Unnamed customer'}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1 text-[13px]">
                        <div className="flex items-center gap-2 text-[#ededed] font-mono tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-[#85858b] shrink-0" strokeWidth={1.5} />
                          <span>{customer.phone || 'No phone'}</span>
                        </div>
                        {customer.email && (
                          <div className="flex items-center gap-2 text-[#85858b] text-[12px]">
                            <Mail className="w-3.5 h-3.5 text-[#85858b] shrink-0" strokeWidth={1.5} />
                            <span>{customer.email}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-center text-[#ededed] font-mono tabular-nums">
                      {customer.ordersCount || 0}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right text-[#4cc38a] font-mono font-medium tabular-nums">
                      ₹{Number(customer.totalSpent || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-[#a1a1a6] text-[13px]">
                      {customer.city || '—'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right text-[13px] font-mono text-[#85858b] tabular-nums">
                      {customer.createdAt ? format(new Date(customer.createdAt), 'MMM d, yyyy') : '—'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#a1a1a6] group-hover:text-[#ededed]">
                        <span>View</span>
                        <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-4 border-t border-[#ededed]/8 flex items-center justify-between text-[13px] text-[#85858b]">
          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap">Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(0);
                setCursors([null]);
              }}
              className="bg-[#141415] border border-[#ededed]/10 rounded-lg h-9 px-2.5 text-[#ededed] font-mono outline-none cursor-pointer"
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
              className="px-3.5 h-9 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={!hasNextPage || loading}
              className="px-3.5 h-9 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Customer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#19191b] border border-[#ededed]/12 rounded-2xl p-6 sm:p-7 w-full max-w-lg shadow-xl">
            <h2 className="text-[20px] font-medium text-[#ededed] mb-1">Add new customer</h2>
            <p className="text-[13px] text-[#85858b] mb-6">Save a walk-in or phone customer to your store directory.</p>

            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-medium text-[#ededed] mb-1.5">Full name *</label>
                  <input
                    required
                    type="text"
                    value={newCustomer.name}
                    onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                    className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30"
                    placeholder="e.g. Rajesh Kulkarni"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#ededed] mb-1.5">Phone number *</label>
                  <input
                    required
                    type="tel"
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] font-mono tabular-nums text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30"
                    placeholder="9876543210"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#ededed] mb-1.5">Email (optional)</label>
                  <input
                    type="email"
                    value={newCustomer.email}
                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                    className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30"
                    placeholder="name@example.com"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-medium text-[#ededed] mb-1.5">City</label>
                  <input
                    type="text"
                    value={newCustomer.city}
                    onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                    className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30"
                    placeholder="e.g. Hubballi"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-medium text-[#ededed] mb-1.5">Full address</label>
                  <textarea
                    value={newCustomer.address}
                    onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                    rows={2}
                    className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg p-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30 resize-none"
                    placeholder="House/Shop no., street, area"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#ededed]/8">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 h-10 rounded-lg text-[13px] font-medium text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 h-10 rounded-lg text-[13px] font-medium transition-colors"
                >
                  Save customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
