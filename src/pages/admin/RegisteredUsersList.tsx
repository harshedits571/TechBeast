import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Search, 
  Download, 
  Laptop, 
  Monitor, 
  Headphones, 
  MessageCircle, 
  Phone, 
  Mail, 
  ExternalLink, 
  Eye, 
  Clock, 
  Tag, 
  Sparkles, 
  Layers, 
  ChevronRight, 
  ArrowUpRight,
  Filter,
  Flame,
  CheckCircle2,
  X,
  Building2,
  Cpu,
  ArrowUpDown,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  ArrowDownAZ,
  ArrowUpAZ,
  RotateCw,
  ShoppingBag
} from 'lucide-react';
import { collection, query, where, getDocs, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { exportToCsv } from '../../utils/exportCsv';
import { TableBodySkeleton } from '../../components/ui/Skeleton';
import { generateWhatsAppInquiryUrl, CustomerViewItem } from '../../utils/activityTracker';

interface CustomerLead {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt?: string;
  lastActive?: string;
  lastViewedProduct?: string;
  lastViewedCategory?: string;
  viewedProducts?: CustomerViewItem[];
  totalViews?: number;
  totalSpent?: number;
  ordersCount?: number;
  registeredOnline?: boolean;
}

type SortOption = 'ACTIVITY' | 'NAME_ASC' | 'NAME_DESC' | 'PHONE' | 'VIEWS_COUNT' | 'DATE_NEWEST' | 'DATE_OLDEST';

export default function RegisteredUsersList() {
  const [users, setUsers] = useState<CustomerLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<'ALL' | 'LAPTOPS' | 'DESKTOPS' | 'ACCESSORIES' | 'HIGH_INTEREST'>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('ACTIVITY');
  
  // Pagination State (25, 50, 75, 100)
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(0);

  // Modals
  const [activeCustomerModal, setActiveCustomerModal] = useState<CustomerLead | null>(null);
  const [selectedProductForInquiry, setSelectedProductForInquiry] = useState<{
    customer: CustomerLead;
    product: CustomerViewItem;
  } | null>(null);

  // Real-time synchronization logic
  useEffect(() => {
    setLoading(true);
    let rawUsers: any[] = [];
    let rawCustomers: any[] = [];
    let rawViews: any[] = [];

    const processAndSync = () => {
      const customersMap = new Map<string, CustomerLead>();

      // Helper to find or create a user in customersMap
      const findOrCreateUser = (id: string, phone: string, email: string, uid: string, name: string): CustomerLead => {
        const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : (id && id.match(/^\d{10}$/) ? id : '');
        const cleanEmail = (email || '').toLowerCase().trim();
        const cleanUid = uid || (id && !id.match(/^\d{10}$/) && !id.includes('@') ? id : '');

        // Try to find existing entry in customersMap by cleanPhone, cleanEmail, or cleanUid
        let foundKey: string | null = null;
        for (const [key, item] of customersMap.entries()) {
          const itemPhone = item.phone ? item.phone.replace(/\D/g, '').slice(-10) : '';
          const itemEmail = (item.email || '').toLowerCase().trim();
          const itemUid = item.id || '';

          if (cleanPhone && itemPhone && cleanPhone === itemPhone) {
            foundKey = key;
            break;
          }
          if (cleanEmail && itemEmail && cleanEmail === itemEmail) {
            foundKey = key;
            break;
          }
          if (cleanUid && (itemUid === cleanUid || (item as any).uid === cleanUid)) {
            foundKey = key;
            break;
          }
        }

        if (foundKey) {
          const existing = customersMap.get(foundKey)!;
          if (name && name !== 'Customer' && (!existing.name || existing.name === 'Customer')) {
            existing.name = name;
          }
          if (cleanPhone && !existing.phone) {
            existing.phone = cleanPhone;
          }
          if (cleanEmail && !existing.email) {
            existing.email = cleanEmail;
          }
          return existing;
        }

        // Create new
        const primaryKey = cleanPhone || cleanEmail || cleanUid || id;
        const newLead: CustomerLead = {
          id: primaryKey,
          name: name || 'Customer',
          email: cleanEmail,
          phone: cleanPhone || phone,
          createdAt: '',
          lastActive: '',
          lastViewedProduct: '',
          lastViewedCategory: '',
          viewedProducts: [],
          totalViews: 0,
          registeredOnline: true
        };
        customersMap.set(primaryKey, newLead);
        return newLead;
      };

      // 1. Process users collection (Firebase Auth registered web users)
      rawUsers.forEach(docSnap => {
        const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap;
        if (data.role === 'admin') return; // Skip admin accounts
        const uid = docSnap.id || data.uid;

        const cust = findOrCreateUser(uid, data.phone || '', data.email || '', uid, data.name || '');
        if (data.createdAt && (!cust.createdAt || new Date(data.createdAt).getTime() < new Date(cust.createdAt).getTime())) {
          cust.createdAt = data.createdAt;
        }
        if (data.lastActive && (!cust.lastActive || new Date(data.lastActive).getTime() > new Date(cust.lastActive).getTime())) {
          cust.lastActive = data.lastActive;
        }
      });

      // 2. Process customers collection
      rawCustomers.forEach(docSnap => {
        const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap;
        const id = docSnap.id || data.id;

        const cust = findOrCreateUser(id, data.phone || '', data.email || '', data.uid || '', data.name || '');
        if (data.createdAt && (!cust.createdAt || new Date(data.createdAt).getTime() < new Date(cust.createdAt).getTime())) {
          cust.createdAt = data.createdAt;
        }
        if (data.lastActive && (!cust.lastActive || new Date(data.lastActive).getTime() > new Date(cust.lastActive).getTime())) {
          cust.lastActive = data.lastActive;
        }
        if (data.totalSpent) cust.totalSpent = (cust.totalSpent || 0) + data.totalSpent;
        if (data.ordersCount) cust.ordersCount = (cust.ordersCount || 0) + data.ordersCount;

        // Merge viewedProducts array if present on customer doc
        if (Array.isArray(data.viewedProducts)) {
          data.viewedProducts.forEach((vItem: CustomerViewItem) => {
            if (!vItem || !vItem.productId) return;
            const existingIdx = cust.viewedProducts.findIndex(p => p.productId === vItem.productId);
            if (existingIdx >= 0) {
              cust.viewedProducts[existingIdx].viewCount = Math.max(
                cust.viewedProducts[existingIdx].viewCount || 1,
                vItem.viewCount || 1
              );
              if (new Date(vItem.viewedAt || 0).getTime() > new Date(cust.viewedProducts[existingIdx].viewedAt || 0).getTime()) {
                cust.viewedProducts[existingIdx].viewedAt = vItem.viewedAt;
              }
            } else {
              cust.viewedProducts.push({ ...vItem, viewCount: vItem.viewCount || 1 });
            }
          });
        }
      });

      // 3. Process customer_views collection to merge live granular views
      rawViews.forEach(vDoc => {
        const vData = typeof vDoc.data === 'function' ? vDoc.data() : vDoc;
        const custId = vData.customerId || (vData.customerPhone ? vData.customerPhone.replace(/\D/g, '') : null) || vData.userId;
        if (!custId && !vData.customerEmail) return;

        const cust = findOrCreateUser(
          custId || vData.userId || '',
          vData.customerPhone || '',
          vData.customerEmail || '',
          vData.userId || '',
          vData.customerName || ''
        );

        // Update lastActive timestamp if more recent
        const viewDateStr = vData.lastViewedAt || vData.viewedAt;
        if (viewDateStr) {
          const viewTime = new Date(viewDateStr).getTime();
          const currentActiveTime = cust.lastActive ? new Date(cust.lastActive).getTime() : 0;
          if (viewTime > currentActiveTime) {
            cust.lastActive = viewDateStr;
          }
        }
        if (!cust.createdAt && (vData.firstViewedAt || vData.viewedAt)) {
          cust.createdAt = vData.firstViewedAt || vData.viewedAt;
        }

        const existingViewIndex = cust.viewedProducts.findIndex(item => item.productId === vData.productId);
        const viewItem: CustomerViewItem = {
          productId: vData.productId,
          title: vData.productTitle,
          category: vData.productCategory || 'General',
          price: Number(vData.productPrice || 0),
          oldPrice: vData.productOldPrice ? Number(vData.productOldPrice) : undefined,
          imageUrl: vData.productImage || '',
          condition: vData.productCondition || '',
          brand: vData.productBrand || '',
          sku: vData.productSku || '',
          viewedAt: vData.lastViewedAt || vData.viewedAt || new Date().toISOString(),
          viewCount: Number(vData.viewCount || 1)
        };

        if (existingViewIndex >= 0) {
          cust.viewedProducts[existingViewIndex] = {
            ...cust.viewedProducts[existingViewIndex],
            ...viewItem,
            viewCount: Math.max(cust.viewedProducts[existingViewIndex].viewCount || 1, viewItem.viewCount)
          };
        } else {
          cust.viewedProducts.push(viewItem);
        }
      });

      // 4. Convert map to array and recalculate stats
      const result = Array.from(customersMap.values()).map(c => {
        const viewed = (c.viewedProducts || []).sort((a, b) => 
          new Date(b.viewedAt || 0).getTime() - new Date(a.viewedAt || 0).getTime()
        );
        const total = viewed.reduce((sum, item) => sum + (item.viewCount || 1), 0);
        return {
          ...c,
          viewedProducts: viewed,
          totalViews: total,
          lastViewedProduct: viewed[0]?.title || c.lastViewedProduct || '',
          lastViewedCategory: viewed[0]?.category || c.lastViewedCategory || ''
        };
      });

      setUsers(result);
      setLoading(false);
    };

    // Set up real-time onSnapshot listeners for users, customers, and customer_views
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      rawUsers = snapshot.docs;
      processAndSync();
    }, (err) => {
      console.error("Live sync error on users collection:", err);
    });

    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snapshot) => {
      rawCustomers = snapshot.docs;
      processAndSync();
    }, (err) => {
      console.error("Live sync error on customers collection:", err);
      setLoading(false);
    });

    const unsubViews = onSnapshot(collection(db, 'customer_views'), (snapshot) => {
      rawViews = snapshot.docs;
      processAndSync();
    }, (err) => {
      console.error("Live sync error on customer_views collection:", err);
      setLoading(false);
    });

    return () => {
      unsubUsers();
      unsubCustomers();
      unsubViews();
    };
  }, []);

  // Filter & Sort users
  const processedUsers = useMemo(() => {
    // 1. Search filter
    const q = searchTerm.toLowerCase().trim();
    let result = users.filter(user => {
      const matchesSearch = !q || (
        user.name?.toLowerCase().includes(q) ||
        user.email?.toLowerCase().includes(q) ||
        user.phone?.includes(q) ||
        user.lastViewedProduct?.toLowerCase().includes(q) ||
        user.viewedProducts?.some(p => 
          p.title?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q)
        )
      );

      if (!matchesSearch) return false;

      // 2. Category Tab filter
      if (selectedCategoryTab === 'ALL') return true;

      if (selectedCategoryTab === 'LAPTOPS') {
        return user.viewedProducts?.some(p => {
          const cat = (p.category || '').toLowerCase();
          return cat.includes('laptop');
        });
      }

      if (selectedCategoryTab === 'DESKTOPS') {
        return user.viewedProducts?.some(p => {
          const cat = (p.category || '').toLowerCase();
          return cat.includes('desktop') || cat.includes('prebuilt') || cat.includes('pc') || cat.includes('rig');
        });
      }

      if (selectedCategoryTab === 'ACCESSORIES') {
        return user.viewedProducts?.some(p => {
          const cat = (p.category || '').toLowerCase();
          return cat.includes('accessor') || cat.includes('component') || cat.includes('part') || cat.includes('ram') || cat.includes('ssd');
        });
      }

      if (selectedCategoryTab === 'HIGH_INTEREST') {
        return (user.totalViews || 0) >= 3 || (user.viewedProducts?.length || 0) >= 2;
      }

      return true;
    });

    // 3. Sorting logic
    result.sort((a, b) => {
      if (sortBy === 'ACTIVITY') {
        // Most Recent Activity / Viewed Product (Default - Repeat or new activity auto jumps to top)
        const timeA = new Date(a.lastActive || a.viewedProducts?.[0]?.viewedAt || a.createdAt || 0).getTime();
        const timeB = new Date(b.lastActive || b.viewedProducts?.[0]?.viewedAt || b.createdAt || 0).getTime();
        return timeB - timeA;
      }
      if (sortBy === 'NAME_ASC') {
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'NAME_DESC') {
        return (b.name || '').localeCompare(a.name || '');
      }
      if (sortBy === 'PHONE') {
        return (a.phone || '').localeCompare(b.phone || '');
      }
      if (sortBy === 'VIEWS_COUNT') {
        return (b.totalViews || 0) - (a.totalViews || 0);
      }
      if (sortBy === 'DATE_NEWEST') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === 'DATE_OLDEST') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      return 0;
    });

    return result;
  }, [users, searchTerm, selectedCategoryTab, sortBy]);

  // Reset current page when filters, search, or sort change
  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, selectedCategoryTab, sortBy, pageSize]);

  // Paginated Sliced Users for Performance (25, 50, 75, 100)
  const totalPages = Math.ceil(processedUsers.length / pageSize) || 1;
  const paginatedUsers = useMemo(() => {
    const start = currentPage * pageSize;
    return processedUsers.slice(start, start + pageSize);
  }, [processedUsers, currentPage, pageSize]);

  // Overall KPIs
  const stats = useMemo(() => {
    const totalWebUsers = users.length;
    const activeBrowsers = users.filter(u => (u.viewedProducts && u.viewedProducts.length > 0)).length;
    const totalViewsCount = users.reduce((sum, u) => sum + (u.totalViews || 0), 0);
    
    // Category Breakdown
    let laptopViews = 0;
    let desktopViews = 0;
    let accessoryViews = 0;

    users.forEach(u => {
      u.viewedProducts?.forEach(p => {
        const cat = (p.category || '').toLowerCase();
        const count = p.viewCount || 1;
        if (cat.includes('laptop')) laptopViews += count;
        else if (cat.includes('desktop') || cat.includes('prebuilt') || cat.includes('pc')) desktopViews += count;
        else if (cat.includes('accessor') || cat.includes('component') || cat.includes('part')) accessoryViews += count;
      });
    });

    return {
      totalWebUsers,
      activeBrowsers,
      totalViewsCount,
      laptopViews,
      desktopViews,
      accessoryViews
    };
  }, [users]);

  // Export CSV with full viewed products lead detail
  const handleExportCsv = () => {
    const csvData = processedUsers.map(u => ({
      'Customer Name': u.name,
      'Phone Number': u.phone,
      'Email Address': u.email,
      'Registered Date': u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A',
      'Last Active': u.lastActive ? new Date(u.lastActive).toLocaleString() : 'N/A',
      'Total Products Viewed': u.viewedProducts?.length || 0,
      'Total View Page Hits': u.totalViews || 0,
      'Most Recent Product Viewed': u.lastViewedProduct || 'None',
      'All Viewed Products List': (u.viewedProducts || []).map(p => `${p.title} (₹${p.price} | ${p.category} | ${p.viewCount || 1} views)`).join('; ')
    }));

    exportToCsv('customer-product-leads.csv', csvData);
  };

  const getCategoryBadgeColor = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('used laptop')) return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    if (cat.includes('new laptop')) return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    if (cat.includes('laptop')) return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
    if (cat.includes('prebuilt') || cat.includes('pc') || cat.includes('rig')) return 'bg-[#232325] text-[#ededed] border-[#ededed]/15';
    if (cat.includes('desktop')) return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
    if (cat.includes('accessor')) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
  };

  const formatRelativeTime = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'N/A';
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 2) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return d.toLocaleDateString();
    } catch (e) {
      return 'N/A';
    }
  };

  return (
    <div className="space-y-6 text-[#ededed]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">
            Web accounts & product leads
          </h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">
            See which online customers are viewing laptops, PCs, or accessories so you can follow up.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 h-9 text-[12px] text-[#4cc38a] bg-[#4cc38a]/10 border border-[#4cc38a]/20 rounded-lg flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
            <span>Auto-updating</span>
          </div>
          <button
            onClick={handleExportCsv}
            className="px-4 h-9 text-[13px] font-medium text-[#ededed] bg-[#19191b] border border-[#ededed]/10 rounded-lg hover:bg-[#232325] transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#19191b] border border-[#ededed]/8 rounded-xl p-5">
          <div className="text-[13px] text-[#85858b]">Registered accounts</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">
            {stats.totalWebUsers}
          </div>
          <div className="text-[12px] text-[#85858b] mt-1">Online profiles</div>
        </div>

        <div className="bg-[#19191b] border border-[#ededed]/8 rounded-xl p-5">
          <div className="text-[13px] text-[#85858b]">Active shoppers</div>
          <div className="text-[26px] font-mono font-medium text-[#4cc38a] mt-1 tabular-nums">
            {stats.activeBrowsers}
          </div>
          <div className="text-[12px] text-[#85858b] mt-1">Viewed at least 1 item</div>
        </div>

        <div className="bg-[#19191b] border border-[#ededed]/8 rounded-xl p-5">
          <div className="text-[13px] text-[#85858b]">Laptop views</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">
            {stats.laptopViews}
          </div>
          <div className="text-[12px] text-[#85858b] mt-1">Total laptop page hits</div>
        </div>

        <div className="bg-[#19191b] border border-[#ededed]/8 rounded-xl p-5">
          <div className="text-[13px] text-[#85858b]">PC & rig views</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">
            {stats.desktopViews}
          </div>
          <div className="text-[12px] text-[#85858b] mt-1">Desktops & prebuilts</div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#ededed]/8 space-y-4 bg-[#141415]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-lg">
              <Search className="w-4 h-4 text-[#85858b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Search by customer name, phone, email, or product"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#19191b] border border-[#ededed]/12 rounded-lg h-10 pl-10 pr-4 text-[14px] w-full focus:outline-none focus:border-[#ededed]/30 text-[#ededed] placeholder-[#85858b]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 bg-[#19191b] border border-[#ededed]/12 rounded-lg px-3 h-10 text-[13px]">
                <ArrowUpDown className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="text-[#85858b]">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-[#ededed] font-medium focus:outline-none cursor-pointer pr-1"
                >
                  <option value="ACTIVITY" className="bg-[#19191b] text-[#ededed]">Most recently active</option>
                  <option value="NAME_ASC" className="bg-[#19191b] text-[#ededed]">Name (A to Z)</option>
                  <option value="NAME_DESC" className="bg-[#19191b] text-[#ededed]">Name (Z to A)</option>
                  <option value="PHONE" className="bg-[#19191b] text-[#ededed]">Phone number</option>
                  <option value="VIEWS_COUNT" className="bg-[#19191b] text-[#ededed]">Most products viewed</option>
                  <option value="DATE_NEWEST" className="bg-[#19191b] text-[#ededed]">Newest registered</option>
                  <option value="DATE_OLDEST" className="bg-[#19191b] text-[#ededed]">Oldest registered</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-[#19191b] border border-[#ededed]/12 rounded-lg px-3 h-10 text-[13px]">
                <span className="text-[#85858b]">Show:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-transparent text-[#ededed] font-mono font-medium focus:outline-none cursor-pointer"
                >
                  <option value={25} className="bg-[#19191b]">25</option>
                  <option value={50} className="bg-[#19191b]">50</option>
                  <option value={75} className="bg-[#19191b]">75</option>
                  <option value={100} className="bg-[#19191b]">100</option>
                </select>
              </div>
            </div>
          </div>

          {/* Filter Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[13px] font-medium">
            {[
              { id: 'ALL' as const, label: `All accounts (${users.length})`, icon: Users },
              { id: 'LAPTOPS' as const, label: 'Laptop shoppers', icon: Laptop },
              { id: 'DESKTOPS' as const, label: 'Desktops & PCs', icon: Monitor },
              { id: 'ACCESSORIES' as const, label: 'Accessories', icon: Headphones },
              { id: 'HIGH_INTEREST' as const, label: 'Repeat viewers (3+ views)', icon: Flame },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = selectedCategoryTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategoryTab(tab.id)}
                  className={`px-3.5 h-9 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#dc2626] text-white'
                      : 'bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] border border-[#ededed]/8'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ededed]/8 text-[13px] text-[#85858b]">
                <th
                  onClick={() => setSortBy(sortBy === 'NAME_ASC' ? 'NAME_DESC' : 'NAME_ASC')}
                  className="px-5 py-3.5 font-medium whitespace-nowrap cursor-pointer hover:text-[#ededed] transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Customer</span>
                    {sortBy === 'NAME_ASC' && <ArrowDownAZ className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />}
                    {sortBy === 'NAME_DESC' && <ArrowUpAZ className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />}
                  </div>
                </th>

                <th
                  onClick={() => setSortBy('PHONE')}
                  className="px-5 py-3.5 font-medium whitespace-nowrap cursor-pointer hover:text-[#ededed] transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Phone & email</span>
                    {sortBy === 'PHONE' && <ArrowUpDown className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />}
                  </div>
                </th>

                <th
                  onClick={() => setSortBy(sortBy === 'ACTIVITY' ? 'VIEWS_COUNT' : 'ACTIVITY')}
                  className="px-5 py-3.5 font-medium whitespace-nowrap cursor-pointer hover:text-[#ededed] transition-colors"
                >
                  <span>Last viewed product</span>
                </th>

                <th className="px-5 py-3.5 font-medium whitespace-nowrap text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ededed]/6 text-[14px]">
              {loading ? (
                <TableBodySkeleton columns={4} rows={6} />
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-[#85858b]">
                    <div className="max-w-md mx-auto space-y-2">
                      <Users className="w-10 h-10 text-[#85858b] mx-auto opacity-50" strokeWidth={1.5} />
                      <p className="text-[15px] font-medium text-[#ededed]">No matching accounts found</p>
                      <p className="text-[13px] text-[#85858b]">Try clearing your search or switching tabs.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const viewedItems = user.viewedProducts || [];
                  const latestProduct = viewedItems[0];
                  const hasViews = viewedItems.length > 0;

                  return (
                    <tr key={user.id} className="hover:bg-[#232325]/60 transition-colors">
                      {/* 1. Customer */}
                      <td className="px-5 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#232325] border border-[#ededed]/10 text-[#ededed] flex items-center justify-center font-medium text-[13px] shrink-0">
                            {user.name?.charAt(0).toUpperCase() || 'C'}
                          </div>
                          <div>
                            <Link
                              to={`/admin/customers/${user.id}`}
                              className="font-medium text-[#ededed] hover:text-[#dc2626] transition-colors block"
                            >
                              {user.name}
                            </Link>
                            <div className="text-[12px] text-[#85858b] mt-0.5 flex items-center gap-2">
                              <span>Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
                              <span>·</span>
                              <span className="text-[#4cc38a]">Active {formatRelativeTime(user.lastActive)}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Phone & Email */}
                      <td className="px-5 py-4 align-middle whitespace-nowrap">
                        <div className="space-y-1 text-[13px]">
                          {user.phone ? (
                            <a
                              href={`tel:${user.phone}`}
                              className="font-mono text-[#ededed] hover:text-[#dc2626] transition-colors flex items-center gap-1.5 tabular-nums"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                              <span>{user.phone}</span>
                            </a>
                          ) : (
                            <span className="text-[#85858b]">No phone</span>
                          )}

                          {user.email ? (
                            <a
                              href={`mailto:${user.email}`}
                              className="text-[12px] text-[#85858b] hover:text-[#ededed] transition-colors flex items-center gap-1.5"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                              <span>{user.email}</span>
                            </a>
                          ) : (
                            <span className="text-[12px] text-[#85858b]">No email</span>
                          )}
                        </div>
                      </td>

                      {/* 3. Last Viewed Product */}
                      <td className="px-5 py-4 align-middle">
                        {hasViews && latestProduct ? (
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setSelectedProductForInquiry({ customer: user, product: latestProduct })}
                              className="bg-[#141415] hover:bg-[#232325] border border-[#ededed]/10 rounded-lg p-2 pr-3 flex items-center gap-2.5 transition-colors text-left"
                              title="Click to contact customer about this product"
                            >
                              {latestProduct.imageUrl ? (
                                <img
                                  src={latestProduct.imageUrl}
                                  alt={latestProduct.title}
                                  className="w-8 h-8 object-contain rounded bg-white p-0.5 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded bg-[#232325] flex items-center justify-center shrink-0 text-[#85858b]">
                                  <Laptop className="w-4 h-4" strokeWidth={1.5} />
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-[#ededed] truncate max-w-[200px]">
                                  {latestProduct.title}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 text-[12px]">
                                  <span className="font-mono text-[#4cc38a] tabular-nums">
                                    ₹{Number(latestProduct.price || 0).toLocaleString('en-IN')}
                                  </span>
                                  <span className="text-[#85858b]">{latestProduct.category}</span>
                                  {latestProduct.viewCount && latestProduct.viewCount > 1 && (
                                    <span className="text-[11px] font-mono text-amber-400 tabular-nums">
                                      · {latestProduct.viewCount} views
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>

                            {viewedItems.length > 1 && (
                              <button
                                onClick={() => setActiveCustomerModal(user)}
                                className="px-2.5 h-9 bg-[#141415] hover:bg-[#232325] border border-[#ededed]/10 rounded-lg text-[12px] text-[#ededed] transition-colors whitespace-nowrap shrink-0"
                              >
                                +{viewedItems.length - 1} more
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-[13px] text-[#85858b] flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>No views yet</span>
                          </div>
                        )}
                      </td>

                      {/* 4. Actions */}
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {user.phone && latestProduct && (
                            <a
                              href={generateWhatsAppInquiryUrl(
                                user.phone,
                                user.name,
                                latestProduct.title,
                                latestProduct.price,
                                latestProduct.category
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 h-8 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-lg text-[12px] font-medium transition-colors inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          <button
                            onClick={() => setActiveCustomerModal(user)}
                            className="px-3 h-8 bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 rounded-lg text-[12px] font-medium text-[#ededed] transition-colors inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                            <span>History</span>
                          </button>

                          <Link
                            to={`/admin/customers/${user.id}`}
                            className="px-3 h-8 bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] border border-[#ededed]/10 rounded-lg text-[12px] font-medium transition-colors inline-flex items-center gap-1.5"
                          >
                            <span>Profile</span>
                            <ChevronRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-4 border-t border-[#ededed]/8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#85858b]">
          <div className="flex items-center gap-4">
            <span className="font-mono tabular-nums">
              Showing {processedUsers.length > 0 ? currentPage * pageSize + 1 : 0}–
              {Math.min((currentPage + 1) * pageSize, processedUsers.length)} of {processedUsers.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="mr-2 font-mono text-[#ededed] tabular-nums">
              Page {currentPage + 1} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(0)}
              disabled={currentPage === 0 || loading}
              className="p-2 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="First page"
            >
              <ChevronsLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
              disabled={currentPage === 0 || loading}
              className="px-3 h-9 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              <span>Previous</span>
            </button>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))}
              disabled={currentPage >= totalPages - 1 || loading}
              className="px-3 h-9 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages - 1)}
              disabled={currentPage >= totalPages - 1 || loading}
              className="p-2 border border-[#ededed]/10 rounded-lg hover:bg-[#232325] hover:text-[#ededed] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Last page"
            >
              <ChevronsRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL 1: FULL CUSTOMER BROWSING TIMELINE */}
      {activeCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#19191b] border border-[#ededed]/12 rounded-2xl p-6 sm:p-7 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden relative shadow-xl">
            <div className="flex items-start justify-between border-b border-[#ededed]/8 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#232325] border border-[#ededed]/10 text-[#ededed] flex items-center justify-center font-medium text-[16px]">
                  {activeCustomerModal.name?.charAt(0).toUpperCase() || 'C'}
                </div>
                <div>
                  <h2 className="text-[20px] font-medium text-[#ededed]">{activeCustomerModal.name}</h2>
                  <div className="text-[13px] text-[#85858b] mt-0.5 flex flex-wrap items-center gap-3">
                    {activeCustomerModal.phone && (
                      <span className="flex items-center gap-1.5 font-mono text-[#ededed] tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                        {activeCustomerModal.phone}
                      </span>
                    )}
                    {activeCustomerModal.email && (
                      <span className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                        {activeCustomerModal.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveCustomerModal(null)}
                className="p-2 text-[#85858b] hover:text-[#ededed] bg-[#232325] rounded-lg transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-5 space-y-4">
              <div className="text-[13px] text-[#a1a1a6]">
                Products viewed ({activeCustomerModal.viewedProducts?.length || 0} items · {activeCustomerModal.totalViews || 0} total views)
              </div>

              {!activeCustomerModal.viewedProducts || activeCustomerModal.viewedProducts.length === 0 ? (
                <div className="p-8 text-center text-[#85858b] bg-[#141415] rounded-xl border border-[#ededed]/8 text-[14px]">
                  No products viewed yet by this customer.
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#ededed]/8 rounded-xl bg-[#141415]">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-[#ededed]/8 text-[#85858b] font-medium">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-3 py-3 whitespace-nowrap">Category</th>
                        <th className="px-3 py-3 whitespace-nowrap">Price</th>
                        <th className="px-3 py-3 text-center whitespace-nowrap">Views</th>
                        <th className="px-3 py-3 whitespace-nowrap">Last viewed</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ededed]/6">
                      {activeCustomerModal.viewedProducts.map((prod, idx) => (
                        <tr key={idx} className="hover:bg-[#19191b] transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              {prod.imageUrl ? (
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.title}
                                  className="w-9 h-9 object-contain rounded bg-white p-0.5 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded bg-[#232325] flex items-center justify-center shrink-0 text-[#85858b]">
                                  <Laptop className="w-4 h-4" strokeWidth={1.5} />
                                </div>
                              )}
                              <div className="font-medium text-[#ededed] line-clamp-1 max-w-[200px]">
                                {prod.title}
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 whitespace-nowrap text-[#a1a1a6]">{prod.category}</td>
                          <td className="p-3.5 whitespace-nowrap font-mono font-medium text-[#ededed] tabular-nums">
                            ₹{Number(prod.price || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap font-mono text-[#a1a1a6] tabular-nums">
                            {prod.viewCount || 1}
                          </td>
                          <td className="p-3.5 whitespace-nowrap text-[#85858b] font-mono text-[12px] tabular-nums">
                            {prod.viewedAt ? new Date(prod.viewedAt).toLocaleDateString() : 'Recently'}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              {activeCustomerModal.phone && (
                                <a
                                  href={generateWhatsAppInquiryUrl(
                                    activeCustomerModal.phone,
                                    activeCustomerModal.name,
                                    prod.title,
                                    prod.price,
                                    prod.category
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 h-8 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-lg text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                              <a
                                href={
                                  prod.category.includes('Prebuilt')
                                    ? `/prebuilt-pc/${prod.productId}`
                                    : `/products/${prod.productId}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 bg-[#232325] hover:bg-[#2c2c2e] text-[#a1a1a6] hover:text-[#ededed] rounded-lg transition-colors border border-[#ededed]/10"
                                title="Open product page"
                              >
                                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border-t border-[#ededed]/8 pt-4 flex items-center justify-between">
              <Link
                to={`/admin/customers/${activeCustomerModal.id}`}
                className="text-[13px] font-medium text-[#dc2626] hover:underline"
              >
                Open full customer profile →
              </Link>
              <button
                onClick={() => setActiveCustomerModal(null)}
                className="px-4 h-9 bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] rounded-lg text-[13px] font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: QUICK PRODUCT INQUIRY PREVIEW */}
      {selectedProductForInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#19191b] border border-[#ededed]/12 rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#ededed]/8 pb-4">
              <div>
                <div className="text-[12px] text-[#85858b]">Follow-up</div>
                <h3 className="text-[18px] font-medium text-[#ededed] mt-0.5">
                  Message customer on WhatsApp
                </h3>
              </div>
              <button
                onClick={() => setSelectedProductForInquiry(null)}
                className="p-1.5 text-[#85858b] hover:text-[#ededed] bg-[#232325] rounded-lg"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="bg-[#141415] border border-[#ededed]/8 rounded-xl p-4 flex items-center gap-4">
              {selectedProductForInquiry.product.imageUrl ? (
                <img
                  src={selectedProductForInquiry.product.imageUrl}
                  alt={selectedProductForInquiry.product.title}
                  className="w-16 h-16 object-contain rounded-lg bg-white p-1 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-[#232325] flex items-center justify-center shrink-0 text-[#85858b]">
                  <Laptop className="w-6 h-6" strokeWidth={1.5} />
                </div>
              )}
              <div>
                <div className="text-[12px] text-[#85858b]">{selectedProductForInquiry.product.category}</div>
                <h4 className="font-medium text-[#ededed] text-[14px] mt-0.5">
                  {selectedProductForInquiry.product.title}
                </h4>
                <div className="text-[16px] font-mono font-medium text-[#4cc38a] mt-1 tabular-nums">
                  ₹{Number(selectedProductForInquiry.product.price || 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="bg-[#141415] border border-[#ededed]/8 rounded-xl p-4 space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#85858b]">Customer</span>
                <span className="text-[#ededed] font-medium">{selectedProductForInquiry.customer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#85858b]">Phone</span>
                <span className="text-[#ededed] font-mono tabular-nums">
                  {selectedProductForInquiry.customer.phone || 'Not provided'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#85858b]">Times viewed</span>
                <span className="text-[#ededed] font-mono tabular-nums">
                  {selectedProductForInquiry.product.viewCount || 1}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {selectedProductForInquiry.customer.phone ? (
                <a
                  href={generateWhatsAppInquiryUrl(
                    selectedProductForInquiry.customer.phone,
                    selectedProductForInquiry.customer.name,
                    selectedProductForInquiry.product.title,
                    selectedProductForInquiry.product.price,
                    selectedProductForInquiry.product.category
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-lg text-[14px] font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Open WhatsApp chat</span>
                </a>
              ) : (
                <div className="text-[13px] text-[#e5484d] text-center">
                  No phone number saved for this customer.
                </div>
              )}

              <button
                onClick={() => setSelectedProductForInquiry(null)}
                className="w-full h-10 bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] rounded-lg text-[13px] font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
