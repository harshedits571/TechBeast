import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, ShoppingCart, Wrench, CheckCircle2, Clock, Trash2, FileText, Eye, Laptop, Monitor, MessageCircle, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { db } from '../../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs, updateDoc, arrayUnion, onSnapshot } from 'firebase/firestore';
import InvoiceModal from '../../components/admin/InvoiceModal';
import { FormSkeleton } from '../../components/ui/Skeleton';
import { generateWhatsAppInquiryUrl } from '../../utils/activityTracker';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<any>(null);
  const [repairs, setRepairs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [viewedProducts, setViewedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNote, setNewNote] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  const safeFormatDate = (dateVal: any) => {
    if (!dateVal) return '-';
    try {
      let d: Date;
      if (typeof dateVal === 'object' && dateVal.seconds) {
        d = new Date(dateVal.seconds * 1000);
      } else if (typeof dateVal === 'object' && typeof dateVal.toDate === 'function') {
        d = dateVal.toDate();
      } else {
        d = new Date(dateVal);
      }
      if (isNaN(d.getTime())) return '-';
      return format(d, 'MMM d, yyyy');
    } catch (err) {
      return '-';
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const targetId = decodeURIComponent(id).trim();

    let rawUsers: any[] = [];
    let rawCustomers: any[] = [];
    let rawRepairs: any[] = [];
    let rawOrders: any[] = [];
    let rawViews: any[] = [];

    const syncCRMData = () => {
      const cleanTargetPhone = targetId.replace(/\D/g, '').slice(-10);
      const cleanTargetEmail = targetId.includes('@') ? targetId.toLowerCase().trim() : '';

      // 1. Locate customer profile across rawCustomers and rawUsers
      let custData: any = null;

      // Check rawCustomers first
      custData = rawCustomers.find(c => {
        const cPhone = c.phone ? c.phone.replace(/\D/g, '').slice(-10) : '';
        const cEmail = (c.email || '').toLowerCase().trim();
        const cUid = c.uid || c.id || '';
        return (
          c.id === targetId ||
          cUid === targetId ||
          (cleanTargetPhone && cPhone === cleanTargetPhone) ||
          (cleanTargetEmail && cEmail === cleanTargetEmail) ||
          (c.name && c.name.toLowerCase() === targetId.toLowerCase())
        );
      });

      // Also check rawUsers (Firebase Auth users collection)
      const userMatch = rawUsers.find(u => {
        const uPhone = u.phone ? u.phone.replace(/\D/g, '').slice(-10) : '';
        const uEmail = (u.email || '').toLowerCase().trim();
        const uid = u.id || u.uid;
        return (
          uid === targetId ||
          (cleanTargetPhone && uPhone === cleanTargetPhone) ||
          (cleanTargetEmail && uEmail === cleanTargetEmail) ||
          (u.name && u.name.toLowerCase() === targetId.toLowerCase())
        );
      });

      // Merge userMatch into custData
      if (userMatch) {
        if (!custData) {
          custData = {
            id: userMatch.id || targetId,
            name: userMatch.name || 'Customer',
            email: userMatch.email || '',
            phone: userMatch.phone || '',
            uid: userMatch.id || userMatch.uid || targetId,
            registeredOnline: true,
            createdAt: userMatch.createdAt || '',
            lastActive: userMatch.lastActive || '',
            notes: []
          };
        } else {
          if (!custData.email && userMatch.email) custData.email = userMatch.email;
          if (!custData.phone && userMatch.phone) custData.phone = userMatch.phone;
          if ((!custData.name || custData.name === 'Customer') && userMatch.name) custData.name = userMatch.name;
          if (!custData.uid && (userMatch.id || userMatch.uid)) custData.uid = userMatch.id || userMatch.uid;
          if (!custData.createdAt && userMatch.createdAt) custData.createdAt = userMatch.createdAt;
          if (userMatch.lastActive && (!custData.lastActive || new Date(userMatch.lastActive).getTime() > new Date(custData.lastActive).getTime())) {
            custData.lastActive = userMatch.lastActive;
          }
        }
      }

      const searchPhone = custData?.phone ? custData.phone.replace(/\D/g, '').slice(-10) : cleanTargetPhone;
      const searchEmail = (custData?.email || cleanTargetEmail || '').toLowerCase().trim();
      const searchUid = custData?.uid || (targetId.length > 20 && !targetId.includes('@') ? targetId : '');
      const searchName = custData?.name || targetId;

      // 2. Filter Repairs
      const filteredRepairs = rawRepairs.filter(r => {
        const rPhone = r.customerPhone ? r.customerPhone.replace(/\D/g, '').slice(-10) : '';
        const rEmail = (r.customerEmail || '').toLowerCase().trim();
        const rName = (r.customerName || '').toLowerCase().trim();
        return (
          (searchPhone && rPhone === searchPhone) ||
          (searchEmail && rEmail === searchEmail) ||
          (searchName && searchName !== 'Customer' && rName === searchName.toLowerCase())
        );
      });

      // 3. Filter Orders
      const filteredOrders = rawOrders.filter(o => {
        const oPhone = o.customerPhone ? o.customerPhone.replace(/\D/g, '').slice(-10) : '';
        const oEmail = (o.customerEmail || '').toLowerCase().trim();
        const oName = (o.customerName || '').toLowerCase().trim();
        return (
          (searchPhone && oPhone === searchPhone) ||
          (searchEmail && oEmail === searchEmail) ||
          (searchName && searchName !== 'Customer' && oName === searchName.toLowerCase())
        );
      });

      // 4. Merge Viewed Products
      const mergedViewsMap = new Map<string, any>();

      // From customer doc's viewedProducts array
      if (Array.isArray(custData?.viewedProducts)) {
        custData.viewedProducts.forEach((item: any) => {
          if (!item || !item.productId) return;
          mergedViewsMap.set(item.productId, { ...item, viewCount: item.viewCount || 1 });
        });
      }

      // From customer_views collection
      const relevantViews = rawViews.filter(v => {
        const vPhone = v.customerPhone ? v.customerPhone.replace(/\D/g, '').slice(-10) : '';
        const vEmail = (v.customerEmail || '').toLowerCase().trim();
        const vCustId = v.customerId || '';
        const vUserId = v.userId || '';
        return (
          (targetId && (vCustId === targetId || vUserId === targetId)) ||
          (searchUid && (vUserId === searchUid || vCustId === searchUid)) ||
          (searchPhone && (vPhone === searchPhone || vCustId === searchPhone)) ||
          (searchEmail && vEmail === searchEmail)
        );
      });

      relevantViews.forEach(rv => {
        if (!rv || !rv.productId) return;
        const existing = mergedViewsMap.get(rv.productId);
        const count = Math.max(existing?.viewCount || 0, rv.viewCount || 1);
        const viewedAt = (rv.lastViewedAt || rv.viewedAt || existing?.viewedAt || new Date().toISOString());

        mergedViewsMap.set(rv.productId, {
          productId: rv.productId,
          title: rv.productTitle || existing?.title || 'Product',
          category: rv.productCategory || existing?.category || 'General',
          price: Number(rv.productPrice || existing?.price || 0),
          oldPrice: rv.productOldPrice ? Number(rv.productOldPrice) : existing?.oldPrice,
          imageUrl: rv.productImage || existing?.imageUrl || '',
          condition: rv.productCondition || existing?.condition || '',
          brand: rv.productBrand || existing?.brand || '',
          sku: rv.productSku || existing?.sku || '',
          viewedAt: viewedAt,
          viewCount: count
        });
      });

      const mergedViews = Array.from(mergedViewsMap.values()).sort(
        (a: any, b: any) => new Date(b.viewedAt || 0).getTime() - new Date(a.viewedAt || 0).getTime()
      );

      // 5. Fallback customer record if not pre-existing
      if (!custData) {
        const firstOrder = filteredOrders[0];
        const firstRepair = filteredRepairs[0];
        const firstView = relevantViews[0];

        custData = {
          id: targetId,
          name: (searchName !== targetId ? searchName : '') || firstView?.customerName || firstOrder?.customerName || firstRepair?.customerName || 'Customer',
          phone: searchPhone || firstView?.customerPhone || firstOrder?.customerPhone || firstRepair?.customerPhone || '',
          email: searchEmail || firstView?.customerEmail || firstOrder?.customerEmail || firstRepair?.customerEmail || '',
          address: firstOrder?.shippingAddress?.address || firstOrder?.customerAddress || '',
          city: firstOrder?.shippingAddress?.city || '',
          notes: []
        };
      }

      setCustomer(custData);
      setRepairs(filteredRepairs);
      setOrders(filteredOrders);
      setViewedProducts(mergedViews);
      setLoading(false);
    };

    // Subscriptions
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      rawUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      syncCRMData();
    }, (err) => console.error("Users CRM sync error:", err));

    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snap) => {
      rawCustomers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      syncCRMData();
    }, (err) => console.error("Customer CRM sync error:", err));

    const unsubRepairs = onSnapshot(collection(db, 'repairs'), (snap) => {
      rawRepairs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      syncCRMData();
    }, (err) => console.error("Repairs CRM sync error:", err));

    const unsubOrders = onSnapshot(collection(db, 'orders'), (snap) => {
      rawOrders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      syncCRMData();
    }, (err) => console.error("Orders CRM sync error:", err));

    const unsubViews = onSnapshot(collection(db, 'customer_views'), (snap) => {
      rawViews = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      syncCRMData();
    }, (err) => console.error("Views CRM sync error:", err));

    return () => {
      unsubUsers();
      unsubCustomers();
      unsubRepairs();
      unsubOrders();
      unsubViews();
    };
  }, [id]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !id) return;
    
    const noteObj = {
      text: newNote.trim(),
      date: new Date().toISOString(),
      author: 'Admin'
    };

    try {
      const targetDocId = customer?.id || id;
      await updateDoc(doc(db, 'customers', targetDocId), {
        notes: arrayUnion(noteObj)
      });
      setCustomer((prev: any) => ({
        ...prev,
        notes: [...(prev.notes || []), noteObj]
      }));
      setNewNote('');
    } catch (error) {
      console.error("Error adding note:", error);
      alert("Failed to add note.");
    }
  };

  if (loading) {
    return <FormSkeleton />;
  }

  if (!customer) {
    return (
      <div className="p-8 text-center text-[#ededed] bg-[#19191b] rounded-xl border border-[#ededed]/8 max-w-xl mx-auto mt-12 space-y-4">
        <h2 className="text-[20px] font-medium">Customer profile not found</h2>
        <p className="text-[14px] text-[#85858b]">Could not find a record for this customer.</p>
        <button
          onClick={() => navigate('/admin/customers')}
          className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 h-10 rounded-lg text-[13px] font-medium transition-colors"
        >
          Back to customers
        </button>
      </div>
    );
  }

  const totalSpent = orders.reduce((sum, o) => sum + Number(o.totalAmount || o.total || 0), 0);
  const cleanPhoneForWa = customer.phone ? customer.phone.replace(/\D/g, '').slice(-10) : '';

  return (
    <div className="max-w-7xl mx-auto space-y-6 text-[#ededed] pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <button
            onClick={() => navigate('/admin/customers')}
            className="text-[#a1a1a6] hover:text-[#ededed] inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors mb-1"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back to customers</span>
          </button>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">
            {customer.name || 'Customer'}
          </h1>
          <p className="text-[13px] text-[#85858b]">
            Customer since {customer.createdAt ? safeFormatDate(customer.createdAt) : '—'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {customer.phone && (
            <a
              href={`tel:${customer.phone}`}
              className="px-4 h-10 text-[13px] font-medium text-[#ededed] bg-[#19191b] border border-[#ededed]/10 rounded-lg hover:bg-[#232325] transition-colors inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Call</span>
            </a>
          )}
          {cleanPhoneForWa && (
            <a
              href={`https://wa.me/91${cleanPhoneForWa}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 h-10 text-[13px] font-medium text-white bg-[#16a34a] hover:bg-[#15803d] rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              <span>WhatsApp</span>
            </a>
          )}
          <Link
            to="/admin/repairs/new"
            className="px-4 h-10 text-[13px] font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <Wrench className="w-4 h-4" strokeWidth={1.5} />
            <span>New repair</span>
          </Link>
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-5">
          <div className="text-[13px] text-[#85858b]">Total orders</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">{orders.length}</div>
        </div>
        <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-5">
          <div className="text-[13px] text-[#85858b]">Repair tickets</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">{repairs.length}</div>
        </div>
        <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-5">
          <div className="text-[13px] text-[#85858b]">Total spent</div>
          <div className="text-[26px] font-mono font-medium text-[#4cc38a] mt-1 tabular-nums">
            ₹{totalSpent.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-5">
          <div className="text-[13px] text-[#85858b]">Products viewed</div>
          <div className="text-[26px] font-mono font-medium text-[#ededed] mt-1 tabular-nums">
            {viewedProducts.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
        {/* LEFT COLUMN: Contact & Staff Notes */}
        <div className="space-y-6">
          {/* Contact & Address */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-5">
            <h2 className="text-[16px] font-medium text-[#ededed] border-b border-[#ededed]/8 pb-3">
              Contact details
            </h2>
            <div className="space-y-4 text-[14px]">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#85858b] shrink-0 mt-1" strokeWidth={1.5} />
                <div>
                  <div className="text-[12px] text-[#85858b]">Phone number</div>
                  {customer.phone ? (
                    <a href={`tel:${customer.phone}`} className="text-[#ededed] font-mono tabular-nums hover:text-[#dc2626] mt-0.5 block">
                      {customer.phone}
                    </a>
                  ) : (
                    <div className="text-[#85858b] mt-0.5">Not provided</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#85858b] shrink-0 mt-1" strokeWidth={1.5} />
                <div>
                  <div className="text-[12px] text-[#85858b]">Email address</div>
                  {customer.email ? (
                    <a href={`mailto:${customer.email}`} className="text-[#ededed] hover:text-[#dc2626] mt-0.5 block break-all">
                      {customer.email}
                    </a>
                  ) : (
                    <div className="text-[#85858b] mt-0.5">Not provided</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#85858b] shrink-0 mt-1" strokeWidth={1.5} />
                <div>
                  <div className="text-[12px] text-[#85858b]">Address</div>
                  <div className="text-[#a1a1a6] mt-0.5 leading-relaxed">
                    {customer.address || 'No address saved'}
                    {customer.city ? `, ${customer.city}` : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Staff Notes */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 flex flex-col">
            <h2 className="text-[16px] font-medium text-[#ededed] border-b border-[#ededed]/8 pb-3 mb-4">
              Staff notes
            </h2>

            <form onSubmit={handleAddNote} className="mb-5">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                rows={3}
                className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg p-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30 resize-none"
                placeholder="Write a note about this customer (e.g. prefers Dell laptops)..."
              />
              <button
                type="submit"
                disabled={!newNote.trim()}
                className="mt-2.5 w-full bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 disabled:opacity-40 text-[#ededed] h-10 rounded-lg text-[13px] font-medium transition-colors"
              >
                Save note
              </button>
            </form>

            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {!customer.notes || customer.notes.length === 0 ? (
                <div className="text-center text-[13px] text-[#85858b] py-6">
                  No notes saved yet
                </div>
              ) : (
                [...customer.notes].reverse().map((note: any, idx: number) => (
                  <div key={idx} className="bg-[#141415] p-3.5 rounded-lg border border-[#ededed]/8">
                    <p className="text-[13px] text-[#ededed] leading-relaxed mb-2">{note.text}</p>
                    <div className="flex justify-between items-center text-[11px] text-[#85858b] font-mono">
                      <span>{note.author}</span>
                      <span>{format(new Date(note.date), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Orders, Repairs, Viewed Products */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Orders & Invoices */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#ededed]/8 flex justify-between items-center">
              <h2 className="text-[16px] font-medium text-[#ededed] flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Orders & invoices ({orders.length})</span>
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-left text-[13px] text-[#85858b] border-b border-[#ededed]/8">
                    <th className="px-5 py-3.5 font-medium">Order</th>
                    <th className="px-5 py-3.5 font-medium">Amount</th>
                    <th className="px-5 py-3.5 font-medium">Payment</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 font-medium text-right">Date</th>
                    <th className="px-5 py-3.5 font-medium text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="text-[14px]">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-[#85858b] text-[13px]">
                        No orders found for this customer
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr key={order.id} className="border-t border-[#ededed]/6 hover:bg-[#232325]/60 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap font-mono text-[13px] text-[#ededed] tabular-nums">
                          {order.orderNumber || `ORD-${order.id.slice(0, 4).toUpperCase()}`}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap font-mono font-medium text-[#ededed] tabular-nums">
                          ₹{Number(order.totalAmount || order.total || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 text-[12px] rounded bg-[#4cc38a]/10 text-[#4cc38a] border border-[#4cc38a]/20">
                            {order.paymentStatus || 'Paid'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 text-[12px] rounded bg-[#232325] text-[#ededed] border border-[#ededed]/10">
                            {order.fulfillmentStatus || 'Fulfilled'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right text-[13px] font-mono text-[#85858b] tabular-nums">
                          {safeFormatDate(order.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right">
                          <button
                            onClick={() => setSelectedInvoice(order)}
                            className="px-3 h-8 bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                            <span>Invoice</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Repair History */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#ededed]/8 flex justify-between items-center">
              <h2 className="text-[16px] font-medium text-[#ededed] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Repair history ({repairs.length})</span>
              </h2>
              <Link
                to="/admin/repairs/new"
                className="px-3.5 h-8 text-[12px] font-medium text-white bg-[#dc2626] hover:bg-[#b91c1c] rounded-lg transition-colors inline-flex items-center"
              >
                New repair
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-left text-[13px] text-[#85858b] border-b border-[#ededed]/8">
                    <th className="px-5 py-3.5 font-medium">Ticket</th>
                    <th className="px-5 py-3.5 font-medium">Device & issue</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 font-medium text-right">Estimate</th>
                    <th className="px-5 py-3.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="text-[14px]">
                  {repairs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#85858b] text-[13px]">
                        No repair tickets found for this customer
                      </td>
                    </tr>
                  ) : (
                    repairs.map((repair) => (
                      <tr
                        key={repair.id}
                        onClick={() => navigate(`/admin/repairs/${repair.id}`)}
                        className="border-t border-[#ededed]/6 hover:bg-[#232325] transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3.5 whitespace-nowrap font-mono text-[13px] text-[#ededed] tabular-nums">
                          {repair.ticketNumber || `REP-${repair.id.slice(0, 4).toUpperCase()}`}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#ededed]">
                            {repair.deviceType} {repair.brand}
                          </div>
                          <div className="text-[12px] text-[#85858b] truncate max-w-[240px] mt-0.5">
                            {repair.issue}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 text-[12px] rounded border ${
                              repair.status === 'Completed' || repair.status === 'Ready for Delivery'
                                ? 'bg-[#4cc38a]/10 text-[#4cc38a] border-[#4cc38a]/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {repair.status || 'Pending'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right font-mono font-medium text-[#ededed] tabular-nums">
                          ₹{Number(repair.estimatedCost || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right text-[13px] font-mono text-[#85858b] tabular-nums">
                          {safeFormatDate(repair.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Products Viewed Online */}
          <div className="bg-[#19191b] rounded-xl border border-[#ededed]/8 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#ededed]/8 flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-[16px] font-medium text-[#ededed] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                  <span>Products viewed on website ({viewedProducts.length})</span>
                </h2>
                <p className="text-[12px] text-[#85858b] mt-0.5">
                  Items this customer looked at while signed in.
                </p>
              </div>
              {customer.phone && viewedProducts.length > 0 && (
                <a
                  href={generateWhatsAppInquiryUrl(
                    customer.phone,
                    customer.name,
                    viewedProducts[0].title,
                    viewedProducts[0].price,
                    viewedProducts[0].category
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 h-9 text-[13px] font-medium text-white bg-[#16a34a] hover:bg-[#15803d] rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Follow up on WhatsApp</span>
                </a>
              )}
            </div>

            <div className="p-5">
              {viewedProducts.length === 0 ? (
                <div className="text-center py-6 text-[#85858b] text-[13px]">
                  No website product views recorded yet
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#ededed]/8 rounded-xl bg-[#141415]">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-[#ededed]/8 text-[#85858b] font-medium">
                        <th className="p-3.5">Product</th>
                        <th className="p-3.5">Category</th>
                        <th className="p-3.5">Price</th>
                        <th className="p-3.5 text-center">Views</th>
                        <th className="p-3.5">Last viewed</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ededed]/6">
                      {viewedProducts.map((prod, idx) => (
                        <tr key={idx} className="hover:bg-[#19191b] transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              {prod.imageUrl ? (
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.title}
                                  className="w-9 h-9 object-contain rounded-lg bg-white p-0.5 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-[#232325] flex items-center justify-center shrink-0 text-[#85858b]">
                                  <Laptop className="w-4 h-4" strokeWidth={1.5} />
                                </div>
                              )}
                              <div className="font-medium text-[#ededed] line-clamp-1 max-w-[200px]">
                                {prod.title}
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 whitespace-nowrap text-[#a1a1a6]">
                            {prod.category || 'Product'}
                          </td>
                          <td className="p-3.5 whitespace-nowrap font-mono font-medium text-[#ededed] tabular-nums">
                            ₹{Number(prod.price || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap font-mono text-[#a1a1a6] tabular-nums">
                            {prod.viewCount || 1}
                          </td>
                          <td className="p-3.5 whitespace-nowrap text-[#85858b] font-mono text-[12px] tabular-nums">
                            {safeFormatDate(prod.viewedAt)}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              {customer.phone && (
                                <a
                                  href={generateWhatsAppInquiryUrl(
                                    customer.phone,
                                    customer.name,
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
                                  prod.category?.includes('Prebuilt')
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
          </div>
        </div>
      </div>

      {selectedInvoice && (
        <InvoiceModal order={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  );
}
