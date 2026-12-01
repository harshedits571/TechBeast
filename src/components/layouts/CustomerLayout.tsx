import { Outlet, Link, useLocation } from 'react-router-dom';
import { ShoppingCart, Menu, X, Search, User, Monitor, Cpu, Wrench, ShieldCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import CartDrawer from '../CartDrawer';
import AuthModal from '../auth/AuthModal';
import SearchModal from '../SearchModal';
import FloatingContactWidget from '../FloatingContactWidget';

export default function CustomerLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { totalItems, setIsCartOpen } = useCart();
  const { settings } = useSettings();
  const { user, role, logout, isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const isQueryActive = (query: string) => {
    return location.pathname === '/products' && location.search.includes(query);
  };

  const navLinkClass = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-[14px] font-medium transition-colors duration-150 whitespace-nowrap ${
      active
        ? 'text-[#171717] bg-[#f4f4f5]'
        : 'text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5]/70'
    }`;

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] text-[#171717] flex flex-col font-sans">
      {/* Top Promo Banner */}
      {settings.promoBannerEnabled && settings.promoBannerText && (
        <div className="bg-[#171717] text-[#ededed] text-center py-2 px-4 text-[13px] flex items-center justify-center gap-2 border-b border-white/10">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#dc2626] shrink-0" />
          <span className="font-normal">{settings.promoBannerText}</span>
        </div>
      )}

      {/* Main Sticky Header */}
      <header className="bg-white/95 backdrop-blur-sm border-b border-[#171717]/8 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 gap-4">
            {/* Brand Logo */}
            <div className="shrink-0 flex items-center">
              <Link to="/" className="flex items-center gap-2.5 group">
                <img
                  src="/logo2.jpeg"
                  alt={settings.storeName || 'Tech Beast'}
                  className="h-9 w-9 object-contain rounded-lg border border-[#171717]/10 bg-white"
                />
                <span className="font-semibold text-[17px] tracking-tight text-[#171717]">
                  {settings.storeName || 'Tech Beast'}
                </span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              <Link to="/" className={navLinkClass(isActive('/'))}>
                Home
              </Link>
              <Link to="/custom-pc" className={navLinkClass(isActive('/custom-pc'))}>
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
                  Custom PC
                </span>
              </Link>
              <Link to="/prebuilt-pc" className={navLinkClass(isActive('/prebuilt-pc'))}>
                <span className="inline-flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  Prebuilt PCs
                </span>
              </Link>
              <Link
                to="/products?category=Laptops&condition=New"
                className={navLinkClass(isQueryActive('condition=New'))}
              >
                New Laptops
              </Link>
              <Link
                to="/products?category=Laptops&condition=Used"
                className={navLinkClass(isQueryActive('condition=Used'))}
              >
                Used Laptops
              </Link>
              <Link
                to="/products?category=Desktops"
                className={navLinkClass(isQueryActive('category=Desktops'))}
              >
                Desktops
              </Link>
              <Link
                to="/products?category=Accessories"
                className={navLinkClass(isQueryActive('category=Accessories'))}
              >
                Accessories
              </Link>
              <Link to="/services" className={navLinkClass(isActive('/services'))}>
                Repairs
              </Link>
            </nav>

            {/* Actions Bar */}
            <div className="hidden lg:flex items-center gap-2">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center gap-2 bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 text-[#525252] hover:text-[#171717] px-3 h-9 rounded-lg text-[13px] transition-colors duration-150 border border-[#171717]/8"
                title="Search (Ctrl+K)"
              >
                <Search className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                <span className="hidden xl:inline text-[#737373]">Search</span>
                <kbd className="hidden xl:inline-flex items-center text-[11px] bg-white border border-[#171717]/10 rounded px-1.5 py-0.5 font-mono text-[#737373]">
                  ⌘K
                </kbd>
              </button>

              {user ? (
                role === 'admin' ? (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#171717] text-white text-[13px] font-medium hover:bg-[#262626] transition-colors duration-150"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
                    <span>Admin</span>
                  </Link>
                ) : (
                  <button
                    onClick={logout}
                    className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#f4f4f5] text-[#171717] text-[13px] font-medium hover:bg-[#e4e4e7]/70 transition-colors duration-150 border border-[#171717]/8"
                  >
                    <User className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                    <span>Sign out</span>
                  </button>
                )
              ) : (
                <button
                  onClick={openAuthModal}
                  className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#171717]/12 text-[#171717] text-[13px] font-medium hover:bg-[#f4f4f5] transition-colors duration-150"
                >
                  <User className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  <span>Sign in</span>
                </button>
              )}

              <button
                onClick={() => setIsCartOpen(true)}
                className="relative h-9 px-3 bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 text-[#171717] rounded-lg transition-colors duration-150 flex items-center gap-2 border border-[#171717]/8"
                title="Cart"
              >
                <ShoppingCart className="w-4 h-4 text-[#525252]" strokeWidth={1.5} />
                {totalItems > 0 && (
                  <span className="bg-[#dc2626] text-white text-[11px] font-mono font-medium rounded px-1.5 py-0.5 leading-none tabular-nums">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>

            {/* Mobile actions */}
            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="text-[#525252] hover:text-[#171717] p-2 bg-[#f4f4f5] rounded-lg border border-[#171717]/8 transition-colors"
                aria-label="Open search"
              >
                <Search className="w-4 h-4" strokeWidth={1.5} />
              </button>

              <button
                onClick={() => setIsCartOpen(true)}
                className="text-[#525252] hover:text-[#171717] relative p-2 bg-[#f4f4f5] rounded-lg border border-[#171717]/8 transition-colors"
                aria-label="Open cart"
              >
                <ShoppingCart className="w-4 h-4" strokeWidth={1.5} />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#dc2626] text-white text-[10px] font-mono font-medium rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center tabular-nums">
                    {totalItems}
                  </span>
                )}
              </button>

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-[#171717] p-2 bg-[#f4f4f5] rounded-lg border border-[#171717]/8 transition-colors"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? <X className="w-4 h-4" strokeWidth={1.5} /> : <Menu className="w-4 h-4" strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {isMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#171717]/10 shadow-sm absolute w-full z-40">
            <div className="px-4 py-4 space-y-1 text-[14px]">
              <Link
                to="/custom-pc"
                className="flex items-center justify-between px-3 py-2.5 bg-[#171717] text-white rounded-lg font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                <span className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
                  <span>Custom PC Builder</span>
                </span>
                <span className="text-[12px] text-white/70">Configure</span>
              </Link>

              <Link
                to="/prebuilt-pc"
                className="flex items-center justify-between px-3 py-2.5 bg-[#f4f4f5] text-[#171717] rounded-lg font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                <span className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-[#525252]" strokeWidth={1.5} />
                  <span>Prebuilt PCs</span>
                </span>
                <span className="text-[12px] text-[#737373]">Ready rigs</span>
              </Link>

              <Link
                to="/services"
                className="flex items-center justify-between px-3 py-2.5 bg-[#f4f4f5] text-[#171717] rounded-lg font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                <span className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#525252]" strokeWidth={1.5} />
                  <span>Repair & Services</span>
                </span>
                <span className="text-[12px] text-[#737373]">Book</span>
              </Link>

              <div className="h-px bg-[#171717]/8 my-2" />

              <Link to="/" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>Home</Link>
              <Link to="/products?category=Laptops&condition=New" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>New Laptops</Link>
              <Link to="/products?category=Laptops&condition=Used" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>Used Laptops</Link>
              <Link to="/products?category=Desktops" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>Desktops</Link>
              <Link to="/products?category=Accessories" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>Accessories</Link>
              <Link to="/products" className="block px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>All products</Link>

              <div className="h-px bg-[#171717]/8 my-2" />

              {user ? (
                role === 'admin' ? (
                  <Link to="/admin" className="block px-3 py-2 text-[#dc2626] font-medium hover:bg-[#f4f4f5] rounded-lg" onClick={() => setIsMenuOpen(false)}>Admin portal</Link>
                ) : (
                  <button onClick={() => { logout(); setIsMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg">Sign out</button>
                )
              ) : (
                <button onClick={() => { openAuthModal(); setIsMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-[#dc2626] font-medium hover:bg-[#f4f4f5] rounded-lg">Sign in or register</button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white text-[#525252] py-12 border-t border-[#171717]/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-1 space-y-3">
            <div className="text-[16px] font-semibold tracking-tight text-[#171717] flex items-center gap-2">
              <img
                src="/logo2.jpeg"
                alt={settings.storeName || 'Tech Beast'}
                className="h-6 w-6 object-contain rounded border border-[#171717]/10"
              />
              {settings.storeName || 'Tech Beast'}
            </div>
            <p className="text-[13px] leading-relaxed text-[#737373]">
              Hubli's PC hardware, laptop, custom rig, and repair store. Honest pricing and workshop-grade support.
            </p>
          </div>
          <div>
            <h3 className="text-[13px] text-[#171717] font-medium mb-3">Shop</h3>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link to="/products?category=Laptops&condition=New" className="hover:text-[#171717] transition-colors">New Laptops</Link></li>
              <li><Link to="/products?category=Laptops&condition=Used" className="hover:text-[#171717] transition-colors">Used Laptops</Link></li>
              <li><Link to="/products?category=Desktops" className="hover:text-[#171717] transition-colors">Desktops</Link></li>
              <li><Link to="/products?category=Accessories" className="hover:text-[#171717] transition-colors">Accessories</Link></li>
              <li><Link to="/lucky-draw/winners" className="hover:text-[#171717] transition-colors">Lucky Draw Winners</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[13px] text-[#171717] font-medium mb-3">Services</h3>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link to="/services" className="hover:text-[#171717] transition-colors font-medium text-[#171717]">Repair Services</Link></li>
              <li><Link to="/services" className="hover:text-[#171717] transition-colors">Laptop Repair</Link></li>
              <li><Link to="/services" className="hover:text-[#171717] transition-colors">Desktop Repair</Link></li>
              <li><Link to="/services" className="hover:text-[#171717] transition-colors">Data Recovery</Link></li>
              <li><Link to="/custom-pc" className="hover:text-[#171717] transition-colors">Custom PC Build</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[13px] text-[#171717] font-medium mb-3">Contact</h3>
            <ul className="space-y-2.5 text-[13px] text-[#525252]">
              <li>Ground Floor, Shinde Complex, No.183 C Block, Hubballi, Karnataka 580029</li>
              <li className="tabular-nums">Phone: {settings.supportPhone}</li>
              <li>Email: {settings.contactEmail}</li>
              <li>Mon – Sat: 11:00 AM – 8:00 PM</li>
            </ul>
          </div>
          <div>
            <h3 className="text-[13px] text-[#171717] font-medium mb-3">Legal</h3>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link to="/sitemap" className="hover:text-[#171717] transition-colors">Site Map</Link></li>
              <li><Link to="/legal/privacy-policy" className="hover:text-[#171717] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/legal/terms-and-conditions" className="hover:text-[#171717] transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/legal/refund-policy" className="hover:text-[#171717] transition-colors">Refund & Return Policy</Link></li>
              <li><Link to="/legal/shipping-policy" className="hover:text-[#171717] transition-colors">Shipping Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-[#171717]/8 flex flex-col sm:flex-row justify-between items-center gap-2 text-[12px] text-[#737373]">
          <span>&copy; {new Date().getFullYear()} {settings.storeName || 'Tech Beast'}. All rights reserved.</span>
          <span>Hubballi, Karnataka</span>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <CartDrawer />
      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Floating Assistance Widget */}
      <FloatingContactWidget />
    </div>
  );
}
