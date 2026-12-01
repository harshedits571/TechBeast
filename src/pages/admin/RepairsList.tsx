import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, ArrowUpDown, MoreVertical } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useAdmin } from '../../contexts/AdminContext';
import { TableBodySkeleton } from '../../components/ui/Skeleton';

const getStatusStyle = (status: string) => {
  switch (status) {
    case 'In Progress':
    case 'Diagnosing':
      return 'bg-[#ededed]/8 text-[#ededed] border-[#ededed]/12';
    case 'Waiting for Parts':
    case 'Waiting for Approval':
      return 'bg-[#d97706]/15 text-[#f59e0b] border-[#d97706]/25';
    case 'Ready for Delivery':
    case 'Completed':
      return 'bg-[#4cc38a]/12 text-[#4cc38a] border-[#4cc38a]/25';
    default:
      return 'bg-[#232325] text-[#a1a1a6] border-[#ededed]/10';
  }
};

export default function RepairsList() {
  const navigate = useNavigate();
  const { repairsState } = useAdmin();
  const { data: repairs, loading } = repairsState;

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewTab, setViewTab] = useState<'active' | 'completed'>('active');
  const [sortOrder, setSortOrder] = useState('received_desc');

  const activeCount = repairs.filter((r) => r.status !== 'Completed').length;
  const completedCount = repairs.filter((r) => r.status === 'Completed').length;

  const filteredRepairs = repairs.filter((repair) => {
    const matchesTab =
      viewTab === 'active' ? repair.status !== 'Completed' : repair.status === 'Completed';

    const matchesSearch =
      repair.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      repair.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      repair.deviceType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      repair.brand?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || repair.status === statusFilter;

    return matchesTab && matchesSearch && matchesStatus;
  });

  const sortedRepairs = [...filteredRepairs].sort((a, b) => {
    if (sortOrder === 'expected_asc') {
      const dateA = a.deliveryDate ? new Date(a.deliveryDate).getTime() : Infinity;
      const dateB = b.deliveryDate ? new Date(b.deliveryDate).getTime() : Infinity;
      return dateA - dateB;
    }
    if (sortOrder === 'expected_desc') {
      const dateA = a.deliveryDate ? new Date(a.deliveryDate).getTime() : 0;
      const dateB = b.deliveryDate ? new Date(b.deliveryDate).getTime() : 0;
      return dateB - dateA;
    }
    if (sortOrder === 'received_asc') {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : Infinity;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : Infinity;
      return dateA - dateB;
    }
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dateB - dateA;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">Repair queue</h1>
          <div className="flex items-center gap-6 mt-3 text-[14px] border-b border-[#ededed]/8">
            <button
              onClick={() => setViewTab('active')}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap font-medium ${
                viewTab === 'active'
                  ? 'border-[#dc2626] text-[#ededed]'
                  : 'border-transparent text-[#85858b] hover:text-[#ededed]'
              }`}
            >
              Active <span className="font-mono text-[12px] text-[#85858b] ml-1 tabular-nums">{activeCount}</span>
            </button>
            <button
              onClick={() => setViewTab('completed')}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap font-medium ${
                viewTab === 'completed'
                  ? 'border-[#dc2626] text-[#ededed]'
                  : 'border-transparent text-[#85858b] hover:text-[#ededed]'
              }`}
            >
              Completed <span className="font-mono text-[12px] text-[#85858b] ml-1 tabular-nums">{completedCount}</span>
            </button>
          </div>
        </div>

        <Link
          to="/admin/repairs/new"
          className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 h-9 rounded-lg text-[13px] font-medium transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>New ticket</span>
        </Link>
      </div>

      <div className="bg-[#19191b] rounded-2xl border border-[#ededed]/8 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-[#ededed]/8 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search ticket, customer, or device"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#141415] border border-[#ededed]/10 rounded-lg h-9 pl-9 pr-3 text-[13px] w-full focus:outline-none focus:border-[#ededed]/25 text-[#ededed] placeholder-[#85858b]"
            />
          </div>

          <div className="flex items-center gap-2 px-3 h-9 bg-[#141415] border border-[#ededed]/10 rounded-lg text-[13px] text-[#ededed]">
            <Filter className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent outline-none cursor-pointer text-[#ededed] pr-2"
            >
              <option value="All" className="bg-[#19191b]">All statuses</option>
              <option value="Pending" className="bg-[#19191b]">Pending</option>
              <option value="Diagnosing" className="bg-[#19191b]">Diagnosing</option>
              <option value="Waiting for Parts" className="bg-[#19191b]">Waiting for Parts</option>
              <option value="Waiting for Approval" className="bg-[#19191b]">Waiting for Approval</option>
              <option value="In Progress" className="bg-[#19191b]">In Progress</option>
              <option value="Quality Check" className="bg-[#19191b]">Quality Check</option>
              <option value="Ready for Delivery" className="bg-[#19191b]">Ready for Delivery</option>
              <option value="Completed" className="bg-[#19191b]">Completed</option>
            </select>
          </div>

          <div className="flex items-center gap-2 px-3 h-9 bg-[#141415] border border-[#ededed]/10 rounded-lg text-[13px] text-[#ededed]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="bg-transparent outline-none cursor-pointer text-[#ededed] pr-2"
            >
              <option value="received_desc" className="bg-[#19191b]">Newest received</option>
              <option value="received_asc" className="bg-[#19191b]">Oldest received</option>
              <option value="expected_asc" className="bg-[#19191b]">Due soonest</option>
              <option value="expected_desc" className="bg-[#19191b]">Due latest</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="text-[12px] text-[#85858b] border-b border-[#ededed]/8">
                <th className="px-6 py-3 font-medium">Ticket</th>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Device & issue</th>
                <th className="px-6 py-3 font-medium">Dates</th>
                <th className="px-6 py-3 font-medium text-right">Estimate</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-[13px] divide-y divide-[#ededed]/6">
              {loading ? (
                <TableBodySkeleton columns={7} rows={5} />
              ) : sortedRepairs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#85858b]">
                    No repair tickets found
                  </td>
                </tr>
              ) : (
                sortedRepairs.map((ticket) => (
                  <tr
                    key={ticket.id}
                    onClick={() => navigate(`/admin/repairs/${ticket.id}`)}
                    className="hover:bg-[#232325] transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-[12px] text-[#a1a1a6] tabular-nums">
                        {ticket.ticketNumber || `REP-${ticket.id.slice(0, 4).toUpperCase()}`}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap font-medium text-[#ededed]">
                      {ticket.customerName}
                    </td>
                    <td className="px-6 py-3.5 max-w-xs">
                      <div className="font-medium text-[#ededed] truncate">
                        {ticket.deviceType} {ticket.brand}
                      </div>
                      <div className="text-[12px] text-[#85858b] truncate mt-0.5">{ticket.issue}</div>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-[12px] font-mono tabular-nums">
                      <div className="space-y-0.5">
                        <div className="text-[#a1a1a6]">
                          <span className="text-[#85858b] mr-1.5">In:</span>
                          {ticket.createdAt ? format(new Date(ticket.createdAt), 'MMM d, yyyy') : 'N/A'}
                        </div>
                        <div
                          className={
                            ticket.deliveryDate &&
                            new Date(ticket.deliveryDate) < new Date() &&
                            ticket.status !== 'Completed' &&
                            ticket.status !== 'Ready for Delivery'
                              ? 'text-[#e5484d]'
                              : 'text-[#85858b]'
                          }
                        >
                          <span className="mr-1.5">Due:</span>
                          {ticket.deliveryDate ? format(parseISO(ticket.deliveryDate), 'MMM d, yyyy') : 'Not set'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-right font-mono font-medium text-[#ededed] tabular-nums">
                      ₹{Number(ticket.estimatedCost || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[12px] font-medium rounded-md border ${getStatusStyle(ticket.status || 'Pending')}`}>
                        {ticket.status || 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-right">
                      <button
                        type="button"
                        className="text-[#85858b] hover:text-[#ededed] transition-colors p-1 rounded"
                        aria-label="Open ticket"
                      >
                        <MoreVertical className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
