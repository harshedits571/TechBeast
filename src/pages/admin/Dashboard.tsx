import { useNavigate, Link } from 'react-router-dom';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { HardDrive, ArrowRight } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAdmin } from '../../contexts/AdminContext';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { repairsState, inventoryState, ordersState } = useAdmin();

  const repairs = repairsState.data;
  const inventory = inventoryState.data;
  const orders = ordersState.data;
  const loading = repairsState.loading || inventoryState.loading || ordersState.loading;

  const activeRepairs = repairs.filter((r) => r.status !== 'Completed');
  const urgentRepairs = activeRepairs.filter((r) => r.priority === 'High').length;
  const completedRepairs = repairs.filter((r) => r.status === 'Completed');
  const totalRevenue = completedRepairs.reduce((sum, r) => sum + (Number(r.estimatedCost) || 0), 0);
  const lowStockItems = inventory.filter((i) => Number(i.quantity) <= 5);

  const posOrders = orders.filter((o) => {
    const isPOS =
      o.deliveryType === 'In-Store POS' ||
      (o.orderNumber && (o.orderNumber.startsWith('INV-') || o.orderNumber.startsWith('POS')));
    const isNotInquiry = o.deliveryType !== 'Inquiry' && !o.isInquiry;
    return isPOS && isNotInquiry;
  });
  const posSalesRevenue = posOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const revenueData = last7Days.map((date) => {
    const dateStr = date.toDateString();
    const dayOrders = posOrders.filter((o) => {
      if (!o.createdAt) return false;
      return new Date(o.createdAt).toDateString() === dateStr;
    });
    const total = dayOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      name: date.toLocaleDateString('en-US', { weekday: 'short' }),
      total,
    };
  });

  const completionRate = repairs.length > 0 ? Math.round((completedRepairs.length / repairs.length) * 100) : 0;

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium text-[#ededed] tracking-tight leading-tight">Dashboard</h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/offline-sale"
            className="bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] border border-[#ededed]/10 px-3.5 h-9 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Open POS</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#19191b] rounded-xl p-5 border border-[#ededed]/8 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#a1a1a6]">Service revenue</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-medium font-mono text-[#ededed] leading-none tabular-nums">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </span>
            <span className="text-[12px] text-[#85858b] font-mono tabular-nums">
              {completedRepairs.length} jobs
            </span>
          </div>
        </div>

        <div className="bg-[#19191b] rounded-xl p-5 border border-[#ededed]/8 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#a1a1a6]">Active repairs</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-medium font-mono text-[#ededed] leading-none tabular-nums">
              {activeRepairs.length}
            </span>
            {urgentRepairs > 0 && (
              <span className="text-[12px] text-[#e5484d] font-medium tabular-nums">
                {urgentRepairs} urgent
              </span>
            )}
          </div>
        </div>

        <div className="bg-[#19191b] rounded-xl p-5 border border-[#ededed]/8 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#a1a1a6]">Low stock items</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-medium font-mono text-[#ededed] leading-none tabular-nums">
              {lowStockItems.length}
            </span>
            <span className="text-[12px] text-[#85858b]">
              {lowStockItems.length > 0 ? 'Needs restock' : 'Healthy'}
            </span>
          </div>
        </div>

        <div className="bg-[#19191b] rounded-xl p-5 border border-[#ededed]/8 flex flex-col justify-between gap-3">
          <span className="text-[13px] text-[#a1a1a6]">POS sales revenue</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-medium font-mono text-[#4cc38a] leading-none tabular-nums">
              ₹{posSalesRevenue.toLocaleString('en-IN')}
            </span>
            <span className="text-[12px] text-[#85858b] font-mono tabular-nums">
              {posOrders.length} orders
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left 8 Columns: Chart + Active Repair Queue */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* 7-Day POS Sales Chart */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-[15px] font-medium text-[#ededed]">Store POS sales</h2>
                <p className="text-[12px] text-[#85858b] mt-0.5">Last 7 days</p>
              </div>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="posSalesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(237,237,237,0.08)" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#85858b', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#85858b', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                    tickFormatter={(value) => `₹${value}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f0f10',
                      borderRadius: '8px',
                      border: '1px solid rgba(237,237,237,0.12)',
                      color: '#ededed',
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono',
                    }}
                    itemStyle={{ color: '#ededed' }}
                    formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Sales']}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#dc2626"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#posSalesFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Active Repair Queue */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ededed]/8 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                <h2 className="text-[15px] font-medium text-[#ededed]">Active repair queue</h2>
              </div>
              <Link
                to="/admin/repairs"
                className="text-[12px] text-[#a1a1a6] hover:text-[#ededed] transition-colors"
              >
                View all
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-[12px] text-[#85858b] border-b border-[#ededed]/8">
                    <th className="px-6 py-3 font-medium">Ticket</th>
                    <th className="px-6 py-3 font-medium">Client & device</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium text-right">Estimate</th>
                  </tr>
                </thead>
                <tbody className="text-[13px]">
                  {activeRepairs.slice(0, 6).map((repair) => (
                    <tr
                      key={repair.id}
                      onClick={() => navigate(`/admin/repairs/${repair.id}`)}
                      className="border-t border-[#ededed]/6 hover:bg-[#232325] transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3.5 font-mono text-[12px] text-[#a1a1a6] tabular-nums">
                        #{repair.id.slice(0, 6)}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#ededed]">{repair.customerName}</div>
                        <div className="text-[12px] text-[#85858b]">
                          {repair.brand} {repair.model}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[12px] rounded-md border ${
                            repair.status === 'Completed'
                              ? 'bg-[#4cc38a]/10 text-[#4cc38a] border-[#4cc38a]/20'
                              : repair.status === 'Waiting for Parts'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-[#232325] text-[#ededed] border-[#ededed]/10'
                          }`}
                        >
                          {repair.status || 'Received'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-[13px] text-[#ededed] tabular-nums">
                        ₹{Number(repair.estimatedCost || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                  {activeRepairs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-[#85858b] text-[13px]">
                        No active repairs in queue
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Workshop Summary + Low Stock */}
        <div className="col-span-12 lg:col-span-4 space-y-6 flex flex-col">
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#a1a1a6]">Workshop completion</span>
              <span className="text-[12px] font-mono text-[#85858b] tabular-nums">{completionRate}%</span>
            </div>
            <div>
              <div className="text-[28px] font-medium font-mono text-[#ededed] tabular-nums leading-none">
                {repairs.length}
              </div>
              <div className="text-[12px] text-[#85858b] mt-1.5">Total repair tickets logged</div>
            </div>
            <div className="h-1.5 w-full bg-[#232325] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#dc2626] rounded-full transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          <div className="flex-1 bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-medium text-[#ededed]">Inventory alerts</h2>
              <Link
                to="/admin/inventory"
                className="text-[12px] text-[#a1a1a6] hover:text-[#ededed] transition-colors"
              >
                Manage
              </Link>
            </div>
            <div className="space-y-3">
              {lowStockItems.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#232325] border border-[#ededed]/8 flex items-center justify-center shrink-0">
                      <HardDrive className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#ededed] truncate">{item.name}</div>
                      <div className="text-[11px] font-mono text-[#85858b] truncate">
                        SKU: {item.sku || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[13px] font-mono text-[#ededed] tabular-nums">
                      {item.quantity}
                    </div>
                    <div
                      className={`text-[11px] ${
                        Number(item.quantity) === 0 ? 'text-[#e5484d]' : 'text-amber-400'
                      }`}
                    >
                      {Number(item.quantity) === 0 ? 'Out of stock' : 'Low stock'}
                    </div>
                  </div>
                </div>
              ))}
              {lowStockItems.length === 0 && (
                <div className="text-[13px] text-[#85858b] text-center py-6">
                  All inventory levels are healthy
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
