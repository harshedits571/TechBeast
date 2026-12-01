import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { SettingsProvider } from '../../contexts/SettingsContext';
import { AdminProvider } from '../../contexts/AdminContext';
import { SecurityPinProvider } from '../../contexts/SecurityPinContext';
import {
  LayoutDashboard,
  Package,
  Wrench,
  Users,
  Boxes,
  Settings,
  LogOut,
  Search,
  MonitorSmartphone,
  ClipboardList,
  ShoppingBag,
  Menu,
  X,
  Gift,
  Plus,
  Cpu,
  UserCheck
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');
  const [now, setNow] = useState(new Date());
  const { user, logout } = useAuth();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { name: 'Offline POS', href: '/admin/offline-sale', icon: ShoppingBag },
        { name: 'Orders', href: '/admin/orders', icon: ClipboardList },
      ],
    },
    {
      label: 'Workshop & Stock',
      items: [
        { name: 'Repairs', href: '/admin/repairs', icon: Wrench },
        { name: 'Inventory', href: '/admin/inventory', icon: Boxes },
        { name: 'Custom PCs', href: '/admin/custom-pc-requests', icon: Cpu },
      ],
    },
    {
      label: 'Catalog & Marketing',
      items: [
        { name: 'All Products', href: '/admin/products', icon: Package },
        { name: 'Prebuilt PCs', href: '/admin/prebuilt-pcs', icon: MonitorSmartphone },
        { name: 'Lucky Draw', href: '/admin/lucky-draw', icon: Gift },
      ],
    },
    {
      label: 'People & System',
      items: [
        { name: 'Customers', href: '/admin/customers', icon: Users },
        { name: 'Web Accounts', href: '/admin/web-users', icon: UserCheck },
        { name: 'Settings', href: '/admin/settings', icon: Settings },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickJump.trim().toLowerCase();
    if (!q) return;
    const match = allNavItems.find((item) => item.name.toLowerCase().includes(q));
    if (match) {
      navigate(match.href);
      setQuickJump('');
    }
  };

  return (
    <AdminProvider>
      <SettingsProvider>
        <SecurityPinProvider>
          <div className="min-h-[100dvh] print:min-h-0 bg-[#141415] print:bg-white text-[#ededed] print:text-black flex print:block font-sans">
            {/* Mobile Overlay */}
            {isMobileMenuOpen && (
              <div
                className="fixed inset-0 bg-black/60 z-40 lg:hidden"
                onClick={() => setIsMobileMenuOpen(false)}
              />
            )}

            {/* Sidebar */}
            <aside
              className={`w-64 bg-[#0f0f10] border-r border-[#ededed]/8 flex flex-col fixed inset-y-0 z-50 print:hidden transition-transform duration-200 lg:translate-x-0 ${
                isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-[#ededed]/8">
                <Link to="/" className="flex items-center gap-2.5 text-[16px] font-semibold tracking-tight text-[#ededed]">
                  <img src="/logo2.jpeg" alt="Tech Beast" className="h-7 w-7 object-contain rounded-md bg-white" />
                  <span>Tech Beast</span>
                </Link>
                <button
                  className="lg:hidden text-[#85858b] hover:text-[#ededed] p-1"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-4">
                <nav className="space-y-6">
                  {navGroups.map((group) => (
                    <div key={group.label}>
                      <div className="text-[12px] text-[#85858b] font-medium px-2.5 mb-2">
                        {group.label}
                      </div>
                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const isActive = item.href.includes('?')
                            ? location.pathname + location.search === item.href
                            : location.pathname === item.href ||
                              (item.href !== '/admin' && location.pathname.startsWith(item.href));

                          return (
                            <Link
                              key={item.name}
                              to={item.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className={`flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-[14px] transition-colors duration-150 ${
                                isActive
                                  ? 'bg-[#232325] text-[#ededed] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                                  : 'text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b]'
                              }`}
                            >
                              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                                <Icon
                                  className={`w-4 h-4 ${isActive ? 'text-[#dc2626]' : 'text-[#85858b]'}`}
                                  strokeWidth={1.5}
                                />
                              </span>
                              <span className="truncate">{item.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </div>

              <div className="p-4 border-t border-[#ededed]/8 space-y-3">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="w-8 h-8 rounded-lg bg-[#232325] flex items-center justify-center border border-[#ededed]/8 text-[#ededed] text-[13px] font-medium shrink-0">
                    {user?.email ? user.email.charAt(0).toUpperCase() : 'A'}
                  </div>
                  <div className="overflow-hidden">
                    <div className="text-[13px] font-medium text-[#ededed] truncate" title={user?.email || 'Admin'}>
                      {user?.email || 'Admin'}
                    </div>
                    <div className="text-[12px] text-[#85858b] truncate">Store owner</div>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center justify-center gap-2 text-[13px] font-medium text-[#a1a1a6] hover:text-[#ededed] w-full h-9 bg-[#19191b] hover:bg-[#232325] rounded-lg transition-colors duration-150 border border-[#ededed]/8"
                >
                  <LogOut className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                  <span>Sign out</span>
                </button>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col lg:ml-64 print:ml-0 min-h-[100dvh] print:min-h-0 w-full lg:w-[calc(100%-16rem)] print:w-full overflow-x-hidden print:overflow-visible">
              {/* Top Header */}
              <header className="h-16 border-b border-[#ededed]/8 px-4 lg:px-8 flex items-center justify-between bg-[#141415]/95 backdrop-blur-sm sticky top-0 z-30 print:hidden">
                <div className="flex items-center gap-3">
                  <button
                    className="lg:hidden p-2 -ml-2 text-[#a1a1a6] hover:text-[#ededed]"
                    onClick={() => setIsMobileMenuOpen(true)}
                    aria-label="Open navigation"
                  >
                    <Menu className="w-5 h-5" strokeWidth={1.5} />
                  </button>
                  <form onSubmit={handleQuickJump} className="relative hidden sm:block">
                    <Search className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                    <input
                      type="text"
                      value={quickJump}
                      onChange={(e) => setQuickJump(e.target.value)}
                      placeholder="Jump to section (e.g. Repairs, POS)"
                      className="bg-[#19191b] border border-[#ededed]/8 rounded-lg h-9 pl-9 pr-3 text-[13px] w-72 focus:outline-none focus:border-[#ededed]/25 text-[#ededed] placeholder-[#85858b] transition-colors"
                    />
                  </form>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <div className="text-[12px] font-mono text-[#85858b] tabular-nums">
                      {now.toISOString().split('T')[0]} · {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <Link
                    to="/admin/repairs/new"
                    className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 h-9 rounded-lg text-[13px] font-medium transition-colors duration-150 inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                    <span>New repair</span>
                  </Link>
                </div>
              </header>

              {/* Page Content */}
              <div className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto print:p-0 print:m-0 print:max-w-none print:overflow-visible">
                <Outlet />
              </div>

              {/* Footer / Status Bar */}
              <footer className="bg-[#0f0f10] border-t border-[#ededed]/8 px-4 md:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-3 text-[12px] text-[#85858b] print:hidden">
                <div className="flex flex-wrap justify-center gap-5">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a] shrink-0" />
                    <span>Database online</span>
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a] shrink-0" />
                    <span>Storefront live</span>
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a] shrink-0" />
                    <span>QR engine active</span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-4">
                  <Link to="/" className="hover:text-[#ededed] transition-colors whitespace-nowrap">
                    View storefront
                  </Link>
                  <span className="font-mono text-[#85858b] whitespace-nowrap">Tech Beast Admin</span>
                </div>
              </footer>
            </main>
          </div>
        </SecurityPinProvider>
      </SettingsProvider>
    </AdminProvider>
  );
}
