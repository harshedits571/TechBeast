import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, doc, query, where, increment, runTransaction, getDoc, setDoc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import { ShoppingBag, Printer, ArrowLeft, Package, User, CheckCircle2, Gift, ShieldCheck, Mail, Send, MessageCircle, Eye } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { FormSkeleton } from '../../components/ui/Skeleton';
import { useAdmin } from '../../contexts/AdminContext';
import { useSettings } from '../../contexts/SettingsContext';
import SendEmailModal from '../../components/admin/SendEmailModal';
import { shareInvoiceViaWhatsApp } from '../../utils/pdfGenerator';

export default function OfflineSale() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invoiceGenerated, setInvoiceGenerated] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');

  const [showEmailConfirmPrompt, setShowEmailConfirmPrompt] = useState(false);
  const [showSendEmailModal, setShowSendEmailModal] = useState(false);

  const { productsState, inventoryState, customersState } = useAdmin();
  const { settings } = useSettings();
  const accessoryCombos = settings?.accessoryCombos || [];

  const isLoading = productsState.loading || inventoryState.loading || customersState.loading;

  const products = productsState.data;
  const inventory = inventoryState.data;

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomerPhone(val);

    // Auto-fill logic
    const cleanVal = val.replace(/[\s\-+]/g, '');
    if (cleanVal.length >= 10) {
      const match = customersState.data.find((c: any) => {
        const cPhone = (c.phone || '').replace(/[\s\-+]/g, '');
        return cPhone === cleanVal || cPhone.endsWith(cleanVal.slice(-10));
      });
      if (match) {
        if (!customerName) setCustomerName(match.name || '');
        if (!customerEmail) setCustomerEmail(match.email || '');
        if (!customerAddress) setCustomerAddress(match.address || match.shippingAddress?.address || '');
      }
    }
  };

  interface SelectedProduct {
    id?: string;
    title: string;
    price: number;
    sku?: string;
    condition?: string;
    stock?: number;
    serialNumber?: string;
    conditionNote?: string;
  }
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customPrice, setCustomPrice] = useState<number | ''>('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState(0);

  const [warrantyType, setWarrantyType] = useState('none');
  const [warrantyPrice, setWarrantyPrice] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [originalItems, setOriginalItems] = useState<any[]>([]);
  const [originalTotal, setOriginalTotal] = useState(0);
  const [initialLoading, setInitialLoading] = useState(!!id);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id) return;
      setIsEditing(true);
      try {
        const orderSnap = await getDoc(doc(db, 'orders', id));
        if (orderSnap.exists()) {
          const data = orderSnap.data();
          setCustomerName(data.customerName || '');
          setCustomerPhone(data.customerPhone || '');
          setCustomerEmail(data.customerEmail || '');
          setCustomerAddress(data.customerAddress || data.shippingAddress?.address || '');
          setOrderId(data.orderNumber || '');
          setPaymentMethod(data.paymentMethod || 'Cash');

          const items = data.items || [];
          setOriginalItems(items);

          const prods: SelectedProduct[] = [];
          const accs: string[] = [];
          let wType = 'none';
          let wPrice = 0;

          items.forEach((item: any) => {
            if (item.type === 'product') {
              prods.push({
                id: item.id?.startsWith('CUSTOM-') ? undefined : item.id,
                title: item.name,
                price: item.price,
                sku: item.sku,
                serialNumber: item.serialNumber,
                conditionNote: item.conditionNote
              });
            } else if (item.type === 'accessory') {
              accs.push(item.id);
            } else if (item.type === 'warranty') {
              if (item.id === 'WARRANTY-6_months') wType = '6_months';
              else if (item.id === 'WARRANTY-1_year') wType = '1_year';
              wPrice = item.price;
            }
          });

          setSelectedProducts(prods);
          setSelectedAccessories(accs);
          setWarrantyType(wType);
          setWarrantyPrice(wPrice);
          const calcSubTotal = prods.reduce((acc, p) => acc + Number(p.price), 0) + wPrice;
          const calcDiscount = Math.max(0, calcSubTotal - data.totalAmount);
          setDiscountAmount(calcDiscount);
          setOriginalTotal(data.totalAmount || 0);
        }
      } catch (error) {
        console.error("Error fetching order:", error);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  const selectedAccessoriesData = inventory.filter(i => selectedAccessories.includes(i.id));

  const subTotal = selectedProducts.reduce((acc, p) => acc + Number(p.price), 0) + warrantyPrice;
  const total = Math.max(0, subTotal - discountAmount);

  const handleAddProduct = (product?: any) => {
    if (product) {
      setSelectedProducts([...selectedProducts, {
        id: product.id,
        title: product.title,
        price: product.price,
        sku: product.sku,
        condition: product.condition,
        stock: product.stock,
        serialNumber: '',
        conditionNote: ''
      }]);
      setSearchQuery('');
      setCustomPrice('');
      setShowSuggestions(false);
    } else {
      if (!searchQuery.trim()) { alert("Enter product name"); return; }
      if (customPrice === '' || Number(customPrice) < 0) { alert("Enter valid price"); return; }
      setSelectedProducts([...selectedProducts, {
        title: searchQuery.trim(),
        price: Number(customPrice),
        serialNumber: '',
        conditionNote: ''
      }]);
      setSearchQuery('');
      setCustomPrice('');
      setShowSuggestions(false);
    }
  };

  const handleWarrantyTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setWarrantyType(val);
    if (val === '6_months') setWarrantyPrice(500);
    else if (val === '1_year') setWarrantyPrice(1000);
    else setWarrantyPrice(0);
  };

  const toggleAccessory = (id: string) => {
    if (selectedAccessories.includes(id)) {
      setSelectedAccessories(selectedAccessories.filter(a => a !== id));
    } else {
      setSelectedAccessories([...selectedAccessories, id]);
    }
  };

  const generateInvoiceNumber = async () => {
    const counterRef = doc(db, 'settings', 'invoiceCounter');
    const newSeq = await runTransaction(db, async (transaction) => {
      const counterDoc = await transaction.get(counterRef);
      if (!counterDoc.exists()) {
        transaction.set(counterRef, { seq: 1 });
        return 1;
      }
      const newSeq = (counterDoc.data().seq || 0) + 1;
      transaction.update(counterRef, { seq: newSeq });
      return newSeq;
    });

    const date = new Date();
    return `INV-${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}-${newSeq.toString().padStart(4, '0')}`;
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProducts.length === 0 || !customerName || !customerPhone) {
      alert("Please add at least one product and provide customer details.");
      return;
    }

    setIsSubmitting(true);
    try {
      let invNumber = orderId;
      if (!isEditing) {
        invNumber = await generateInvoiceNumber();
      }
      const now = new Date().toISOString();

      const itemsPayload = [
        ...selectedProducts.map(p => ({
          type: 'product',
          id: p.id || `CUSTOM-${Math.random().toString(36).substring(2, 9)}`,
          name: p.title,
          price: p.price,
          sku: p.sku || '',
          serialNumber: p.serialNumber || '',
          conditionNote: p.conditionNote || ''
        })),
        ...selectedAccessoriesData.map(a => ({
          type: 'accessory',
          id: a.id,
          name: a.name,
          price: 0 // Free accessories
        }))
      ];

      if (warrantyType !== 'none') {
        itemsPayload.push({
          type: 'warranty',
          id: `WARRANTY-${warrantyType}`,
          name: `Extended Warranty (${warrantyType === '6_months' ? '6 Months' : '1 Year'})`,
          price: warrantyPrice
        });
      }

      if (isEditing) {
        // 0. Restore Original Stock
        for (const item of originalItems) {
          if (item.type === 'product' && item.id && !item.id.startsWith('CUSTOM-')) {
            await updateDoc(doc(db, 'products', item.id), { stock: increment(1) }).catch(console.error);
          } else if (item.type === 'accessory' && item.id) {
            await updateDoc(doc(db, 'inventory', item.id), { quantity: increment(1) }).catch(console.error);
          }
        }
      }

      // 1. Create or Update Order
      const orderData: any = {
        orderNumber: invNumber,
        customerName,
        customerPhone,
        customerEmail,
        customerAddress,
        totalAmount: total,
        paymentStatus: 'PAID',
        paymentMethod,
        fulfillmentStatus: 'FULFILLED',
        deliveryType: 'In-Store POS',
        items: itemsPayload,
        updatedAt: now
      };

      if (isEditing) {
        await updateDoc(doc(db, 'orders', id!), orderData);
        setOrderId(invNumber);
      } else {
        orderData.createdAt = now;
        await setDoc(doc(db, 'orders', invNumber), orderData);
        setOrderId(invNumber);
      }

      // 2. Reduce Product Stock (only for DB products)
      for (const p of selectedProducts) {
        if (p.id && !p.id.startsWith('CUSTOM-')) {
          await updateDoc(doc(db, 'products', p.id), {
            stock: increment(-1)
          }).catch(console.error);
        }
      }

      // 3. Reduce Accessories Inventory
      for (const acc of selectedAccessoriesData) {
        await updateDoc(doc(db, 'inventory', acc.id), {
          quantity: increment(-1)
        }).catch(console.error);
      }

      // 4. Create or Update Customer
      const cleanPhone = customerPhone.replace(/[\s\-+]/g, '');
      const existingCust = customersState.data.find((c: any) => {
        const cPhone = (c.phone || '').replace(/[\s\-+]/g, '');
        return cPhone === cleanPhone || cPhone.endsWith(cleanPhone.slice(-10));
      });

      if (!existingCust) {
        // Create new customer
        const customerId = customerPhone || `${createSlug(customerName)}-${generateShortId()}`;
        await setDoc(doc(db, 'customers', customerId), {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          address: customerAddress,
          totalSpent: total,
          ordersCount: 1,
          createdAt: now,
          lastOrderDate: now
        });
      } else {
        // Update existing customer
        const delta = isEditing ? total - originalTotal : total;
        const countDelta = isEditing ? 0 : 1;
        await updateDoc(doc(db, 'customers', existingCust.id), {
          totalSpent: increment(delta),
          ordersCount: increment(countDelta),
          lastOrderDate: now,
          ...(customerAddress ? { address: customerAddress } : {})
        });
      }

      setInvoiceDate(now);
      setInvoiceGenerated(true);
      if (customerEmail && customerEmail.trim()) {
        setShowEmailConfirmPrompt(true);
      }
    } catch (error: any) {
      console.error("Error processing checkout:", error);
      alert(`Failed to process sale. ${error?.message || "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCurrentItems = () => [
    ...selectedProducts.map(p => ({ name: p.title, price: p.price, sku: p.sku, serialNumber: p.serialNumber, conditionNote: p.conditionNote, type: 'product' })),
    ...selectedAccessoriesData.map(a => ({ name: a.name, price: 0, type: 'accessory' }))
  ];

  const handlePrint = () => {
    window.print();
  };

  const handlePreview = (e: React.MouseEvent) => {
    e.preventDefault();
    if (selectedProducts.length === 0) {
      alert("Please add at least one product or item to preview the invoice.");
      return;
    }
    if (!orderId) {
      const date = new Date();
      setOrderId(`INV-${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}-PREVIEW`);
    }
    setInvoiceDate(invoiceDate || new Date().toISOString());
    setIsPreview(true);
    setInvoiceGenerated(true);
  };

  const handleWhatsApp = async () => {
    const orderObj = {
      orderNumber: orderId,
      customerName,
      customerPhone,
      customerEmail,
      customerAddress,
      totalAmount: total,
      paymentMethod,
      items: getCurrentItems(),
      createdAt: invoiceDate || new Date().toISOString()
    };
    await shareInvoiceViaWhatsApp(orderObj);
  };

  if (isLoading) {
    return <FormSkeleton />;
  }

  // --- INVOICE VIEW (PRINTABLE) ---
  if (invoiceGenerated) {
    return (
      <div className="bg-white min-h-screen print:min-h-[95vh] print:flex print:flex-col text-black p-8 max-w-4xl mx-auto  relative print:shadow-none print:p-0 print:m-0">
        
        {/* Preview Mode Banner */}
        {isPreview && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between print:hidden">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-600 shrink-0" />
              <span><strong>Live Preview:</strong> This invoice is not saved to the database. No stock or order records have been altered.</span>
            </div>
            <button
              onClick={() => { setInvoiceGenerated(false); setIsPreview(false); }}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shrink-0 ml-3"
            >
              ← Back to Edit Form
            </button>
          </div>
        )}

        {/* Controls - Hidden on Print */}
        <div className="absolute top-8 right-8 print:hidden flex items-center gap-2">
          {isPreview ? (
            <button
              onClick={() => { setInvoiceGenerated(false); setIsPreview(false); }}
              className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-1.5 shadow-md transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Edit
            </button>
          ) : (
            <button onClick={() => window.location.reload()} className="text-sm text-blue-600 hover:underline px-3 py-2">
              New Sale
            </button>
          )}
          {customerEmail && (
            <button 
              onClick={() => setShowSendEmailModal(true)} 
              className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 shadow-md transition-colors"
            >
              <Mail className="h-4 w-4" /> Email Invoice
            </button>
          )}
          <button 
            onClick={handleWhatsApp} 
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 shadow-md transition-colors"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </button>
          <button onClick={handlePrint} className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 py-2 rounded-full font-bold text-sm flex items-center gap-2 shadow-md transition-colors">
            <Printer className="h-4 w-4" /> Print Invoice
          </button>
        </div>

        <div className="border-b-2 border-slate-200 pb-8 mb-8 flex justify-between items-start mt-8 print:mt-0 print:pb-4 print:mb-4">
          <div>
            <div className="text-3xl font-bold tracking-tight flex items-center gap-2 mb-2">
              <img src="/logo2.jpeg" alt="Store Logo" className="h-10 object-contain rounded" />
              {settings?.storeName || 'Tech Beast'}
            </div>
            <p className="text-sm text-slate-500">Ground Floor, Shinde Complex,</p>
            <p className="text-sm text-slate-500">No.183 C Block, Hubballi, Karnataka 580029</p>
            <p className="text-sm text-slate-500">{settings?.supportPhone || '+91-9248071734'} | {settings?.contactEmail || 'techbeasthubli@gmail.com'}</p>
          </div>
          <div className="text-right">
            <h2 className="text-2xl print:text-xl font-bold text-slate-200 tracking-widest mb-4">Proforma Invoice</h2>
            <p className="text-sm font-bold text-slate-700">Invoice No: {orderId}</p>
            <p className="text-sm text-slate-500">Date: {new Date(invoiceDate).toLocaleDateString()}</p>
            <p className="text-sm font-bold text-emerald-600 mt-2 bg-emerald-50 inline-block px-2 py-1 rounded">Paid via {paymentMethod}</p>
          </div>
        </div>

        <div className="mb-12 print:mb-4">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2 border-b border-slate-200 pb-2 print:mb-1 print:pb-1">Bill To</h3>
          <p className="font-bold text-lg print:text-base">{customerName}</p>
          <p className="text-sm print:text-xs text-slate-600">Phone: {customerPhone}</p>
          {customerEmail && <p className="text-sm print:text-xs text-slate-600">Email: {customerEmail}</p>}
          {customerAddress && <p className="text-sm print:text-xs text-slate-600">Address: {customerAddress}</p>}
        </div>

        <table className="w-full text-left mb-12 print:mb-4 border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-900">
              <th className="py-3 print:py-1 font-bold text-sm print:text-xs uppercase tracking-widest">Description</th>
              <th className="py-3 print:py-1 font-bold text-sm print:text-xs uppercase tracking-widest text-center">Qty</th>
              <th className="py-3 print:py-1 font-bold text-sm print:text-xs uppercase tracking-widest text-right">Price</th>
            </tr>
          </thead>
          <tbody>
            {selectedProducts.map((p, i) => (
              <tr key={i} className="border-b border-slate-200">
                <td className="py-4 print:py-1.5">
                  <p className="font-bold print:text-sm">{p.title}</p>
                  <p className="text-xs text-slate-500 print:text-[10px]">
                    {p.id ? `SKU: ${p.sku || 'N/A'}` : 'Custom Item'}
                    {p.serialNumber && ` | SN: ${p.serialNumber}`}
                  </p>
                  {p.conditionNote && (
                    <p className="text-xs text-amber-600 print:text-[9px] mt-0.5">Condition: {p.conditionNote}</p>
                  )}
                </td>
                <td className="py-4 print:py-1.5 text-center print:text-sm">1</td>
                <td className="py-4 print:py-1.5 text-right font-bold print:text-sm">₹{Number(p.price).toLocaleString()}</td>
              </tr>
            ))}
            {warrantyType !== 'none' && (
              <tr className="border-b border-slate-200">
                <td className="py-4 print:py-1.5">
                  <p className="font-semibold text-slate-700 print:text-sm">Extended Warranty ({warrantyType === '6_months' ? '6 Months' : '1 Year'})</p>
                  <p className="text-xs text-slate-500 print:text-[10px]">Add-on Service</p>
                </td>
                <td className="py-4 print:py-1.5 text-center print:text-sm">1</td>
                <td className="py-4 print:py-1.5 text-right font-bold print:text-sm">₹{warrantyPrice.toLocaleString()}</td>
              </tr>
            )}
            {selectedAccessoriesData.map((acc) => (
              <tr key={acc.id} className="border-b border-slate-200 bg-slate-50/50 print:bg-transparent">
                <td className="py-4 print:py-1.5">
                  <p className="font-semibold text-slate-700 print:text-sm">{acc.name}</p>
                  <p className="text-xs text-slate-500 print:text-[10px]">Included Free Accessory</p>
                </td>
                <td className="py-4 print:py-1.5 text-center print:text-sm">1</td>
                <td className="py-4 print:py-1.5 text-right font-semibold text-emerald-600 print:text-sm">FREE</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-64 print:w-48">
            <div className="flex justify-between py-2 print:py-1 border-b border-slate-200 text-sm print:text-xs">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold">₹{subTotal.toLocaleString()}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between py-2 print:py-1 border-b border-slate-200 text-sm print:text-xs text-emerald-600">
                <span>Discount</span>
                <span className="font-semibold">- ₹{discountAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between py-4 print:py-2 text-xl print:text-base font-bold">
              <span>Total</span>
              <span>₹{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="mt-16 print:mt-auto border-t border-slate-200 pt-8 print:pt-4 flex flex-col md:flex-row print:flex-row justify-between items-end gap-8 print:gap-4">
          <div className="flex-1">
            <h4 className="text-sm print:text-xs font-bold text-slate-700 mb-2 print:mb-1 uppercase tracking-wider">Terms & Conditions</h4>
            <ul className="text-xs print:text-[9px] text-slate-500 list-disc pl-4 space-y-1 print:space-y-0 text-left">
              <li>All second-hand electronics come with a standard 3-month warranty.</li>
              <li>Extended warranty (if purchased) covers internal hardware failures and OS and softwere issues only.</li>
              <li>Physical damage, liquid damage, and short circuits are not covered under warranty.</li>
              <li>Accessories (chargers, Battery,) are covered under warranty.</li>
              <li>Goods once sold cannot be returned or exchanged.</li>
            </ul>
          </div>

          <div className="w-48 print:w-40 text-center mt-8 md:mt-0 print:mt-0 shrink-0">
            <div className="h-16 print:h-10 border-b border-slate-400 mb-2 print:mb-1"></div>
            <p className="text-sm print:text-xs font-bold text-slate-700">Authorized Signature</p>
            <p className="text-xs print:text-[10px] text-slate-500">{settings?.storeName || 'Tech Beast'}</p>
          </div>
        </div>

        {/* Automatic Confirmation Prompt when Customer Email exists */}
        {showEmailConfirmPrompt && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
            <div className="bg-[#19191b] border border-[#ededed]/10 rounded-2xl w-full max-w-md p-6 text-white  space-y-5 animate-fade-in text-center">
              <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mx-auto">
                <Mail className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Send Proforma Invoice via Email?</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Customer email detected: <strong className="text-blue-400">{customerEmail}</strong>.<br />
                  Would you like to send Proforma Invoice <strong>#{orderId}</strong> to this email?
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmailConfirmPrompt(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#ededed]/10 text-slate-300 hover:bg-white/5 font-bold text-sm transition-colors"
                >
                  No, Skip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailConfirmPrompt(false);
                    setShowSendEmailModal(true);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-sm  transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Yes, Send Email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Send Email Modal */}
        {showSendEmailModal && (
          <SendEmailModal
            order={{
              orderNumber: orderId,
              customerName,
              customerPhone,
              customerEmail,
              customerAddress,
              totalAmount: total,
              paymentMethod,
              items: getCurrentItems(),
              createdAt: invoiceDate || new Date().toISOString()
            }}
            onClose={() => setShowSendEmailModal(false)}
          />
        )}
      </div>
    );
  }

  // --- POS VIEW ---
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-20 text-[#ededed]">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/orders"
          className="text-[#85858b] hover:text-[#ededed] p-2 rounded-lg hover:bg-[#19191b] transition-colors"
          aria-label="Back to orders"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
        </Link>
        <div>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">
            {isEditing ? `Edit invoice ${orderId}` : 'New POS sale'}
          </h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">
            {isEditing
              ? 'Update details and save to adjust inventory automatically'
              : 'Create an in-store invoice and deduct stock'}
          </p>
        </div>
      </div>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Details */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Customer details</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <input
                required
                type="text"
                placeholder="Customer name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
              />
              <input
                required
                type="tel"
                placeholder="Phone number *"
                value={customerPhone}
                onChange={handlePhoneChange}
                className="bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] font-mono tabular-nums text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 [&>option]:bg-[#19191b]"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI (PhonePe, GPay)</option>
                <option value="Credit/Debit Card">Credit / Debit Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
              <input
                type="text"
                placeholder="Address (optional)"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="md:col-span-2 bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
              />
            </div>
          </div>

          {/* Product Selection */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8 relative z-20">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Products</span>
            </h2>

            <div className="flex flex-col sm:flex-row gap-3 items-start mb-4 relative">
              <div className="w-full relative">
                <input
                  type="text"
                  placeholder="Search inventory or enter custom item"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
                />

                {showSuggestions && searchQuery.trim().length > 0 && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowSuggestions(false)} />
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-[#19191b] border border-[#ededed]/12 rounded-xl  max-h-60 overflow-y-auto z-50">
                      {products.filter((p) => p.title.toLowerCase().includes(searchQuery.toLowerCase())).length > 0 ? (
                        products
                          .filter((p) => p.title.toLowerCase().includes(searchQuery.toLowerCase()))
                          .map((p) => (
                            <div
                              key={p.id}
                              onClick={() => handleAddProduct(p)}
                              className="p-3 hover:bg-[#232325] cursor-pointer border-b border-[#ededed]/6 last:border-0 flex justify-between items-center gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-[#ededed] truncate">{p.title}</p>
                                <p className="text-[12px] font-mono text-[#85858b] tabular-nums">
                                  Stock: {p.stock ?? 0} · SKU: {p.sku || 'N/A'}
                                </p>
                              </div>
                              <span className="text-[#4cc38a] font-mono font-medium text-[13px] tabular-nums shrink-0">
                                ₹{Number(p.price).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))
                      ) : (
                        <div className="p-4 text-[13px] text-[#85858b]">
                          No matching inventory items. Enter a price and click Add for a custom item.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="w-full sm:w-32 relative shrink-0">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#85858b] text-[13px] font-mono">₹</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Price"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg pl-7 pr-3 h-10 text-[13px] font-mono tabular-nums text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddProduct()}
                className="w-full sm:w-auto bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] px-5 h-10 rounded-lg text-[13px] font-medium transition-colors shrink-0"
              >
                Add
              </button>
            </div>

            {selectedProducts.length > 0 && (
              <div className="space-y-3 mt-5">
                <h3 className="text-[12px] text-[#85858b]">Added items</h3>
                {selectedProducts.map((p, idx) => (
                  <div key={idx} className="flex flex-col bg-[#141415] border border-[#ededed]/8 p-4 rounded-xl gap-3">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div>
                        <p className="text-[14px] font-medium text-[#ededed]">{p.title}</p>
                        <p className="text-[12px] font-mono text-[#85858b]">
                          {p.id ? `Inventory · SKU: ${p.sku || 'N/A'}` : 'Custom item'}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                        <span className="text-[14px] font-mono font-medium text-[#ededed] tabular-nums">
                          ₹{Number(p.price).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedProducts(selectedProducts.filter((_, i) => i !== idx))}
                          className="text-[#e5484d] hover:underline text-[12px] font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Serial number / IMEI"
                        value={p.serialNumber || ''}
                        onChange={(e) => {
                          const newProds = [...selectedProducts];
                          newProds[idx].serialNumber = e.target.value;
                          setSelectedProducts(newProds);
                        }}
                        className="bg-[#19191b] border border-[#ededed]/10 rounded-lg px-3 h-9 text-[12px] font-mono text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
                      />
                      <input
                        type="text"
                        placeholder="Condition notes"
                        value={p.conditionNote || ''}
                        onChange={(e) => {
                          const newProds = [...selectedProducts];
                          newProds[idx].conditionNote = e.target.value;
                          setSelectedProducts(newProds);
                        }}
                        className="bg-[#19191b] border border-[#ededed]/10 rounded-lg px-3 h-9 text-[12px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/25"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Extended Warranty */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Extended warranty</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <select
                value={warrantyType}
                onChange={handleWarrantyTypeChange}
                className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 cursor-pointer"
              >
                <option value="none" className="bg-[#19191b]">None (Standard 3 months)</option>
                <option value="6_months" className="bg-[#19191b]">6 Months</option>
                <option value="1_year" className="bg-[#19191b]">1 Year</option>
              </select>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#85858b] font-mono text-[13px]">₹</span>
                <input
                  type="number"
                  min="0"
                  value={warrantyPrice}
                  onChange={(e) => setWarrantyPrice(Number(e.target.value))}
                  disabled={warrantyType === 'none'}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg pl-8 pr-3.5 h-10 text-[13px] font-mono tabular-nums text-[#ededed] focus:outline-none focus:border-[#ededed]/25 disabled:opacity-40"
                  placeholder="Price"
                />
              </div>
            </div>
          </div>

          {/* Free Accessories Selection */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-4 flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Included accessories</span>
            </h2>

            {accessoryCombos.length > 0 && (
              <div className="mb-4">
                <label className="block text-[12px] text-[#85858b] mb-1.5">Apply accessory combo</label>
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    const combo = accessoryCombos.find((c: any) => c.id === val);
                    if (combo && combo.items) {
                      const matchingIds = inventoryState.data
                        .filter((invItem: any) => combo.items.includes(invItem.id) || combo.items.includes(invItem.name))
                        .map((invItem: any) => invItem.id);

                      setSelectedAccessories((prev) => Array.from(new Set([...prev, ...matchingIds])));
                    }
                    e.target.value = '';
                  }}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[13px] text-[#ededed] focus:outline-none focus:border-[#ededed]/25 cursor-pointer"
                >
                  <option value="" className="bg-[#19191b]">Select a combo</option>
                  {accessoryCombos.map((combo: any) => (
                    <option key={combo.id} value={combo.id} className="bg-[#19191b]">
                      {combo.name} ({combo.items?.length || 0} items)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <p className="text-[12px] text-[#85858b] mb-3">
              Selected accessories are deducted from stock automatically.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {inventory.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedAccessories.includes(item.id)
                      ? 'border-[#4cc38a]/40 bg-[#4cc38a]/10'
                      : 'border-[#ededed]/8 bg-[#141415] hover:bg-[#232325]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedAccessories.includes(item.id)}
                    onChange={() => toggleAccessory(item.id)}
                    className="w-4 h-4 rounded border-[#ededed]/20 accent-[#4cc38a]"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#ededed] leading-tight truncate">{item.name}</p>
                    <p className="text-[12px] font-mono text-[#85858b] mt-0.5 tabular-nums">
                      {item.quantity ?? 0} in stock
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Summary */}
        <div>
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8 sticky top-24">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-4">Order summary</h2>

            <div className="space-y-3 mb-5">
              {selectedProducts.length > 0 ? (
                selectedProducts.map((p, i) => (
                  <div key={i} className="flex justify-between text-[13px] gap-3">
                    <span className="text-[#a1a1a6] line-clamp-1 flex-1">{p.title}</span>
                    <span className="text-[#ededed] font-mono font-medium tabular-nums whitespace-nowrap">
                      ₹{Number(p.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-[13px] text-[#85858b]">No items added</div>
              )}

              {warrantyType !== 'none' && (
                <div className="flex justify-between text-[13px] gap-3">
                  <span className="text-[#a1a1a6] line-clamp-1 flex-1">
                    Warranty ({warrantyType === '6_months' ? '6 months' : '1 year'})
                  </span>
                  <span className="text-[#ededed] font-mono font-medium tabular-nums whitespace-nowrap">
                    ₹{warrantyPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {selectedAccessoriesData.map((acc) => (
                <div key={acc.id} className="flex justify-between text-[12px] gap-3">
                  <span className="text-[#85858b] line-clamp-1 flex-1">+ {acc.name}</span>
                  <span className="text-[#4cc38a] font-medium whitespace-nowrap">Included</span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#ededed]/8 pt-4 mb-5 space-y-3">
              <div className="flex justify-between items-center text-[13px]">
                <span className="text-[#85858b]">Subtotal</span>
                <span className="font-mono text-[#ededed] tabular-nums">₹{subTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center text-[13px]">
                <span className="text-[#85858b]">Discount</span>
                <input
                  type="number"
                  min="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  className="w-24 bg-[#141415] border border-[#ededed]/10 rounded-lg px-2.5 h-8 text-right text-[13px] font-mono tabular-nums text-[#ededed] focus:outline-none focus:border-[#ededed]/25"
                />
              </div>
            </div>

            <div className="border-t border-[#ededed]/8 pt-4 mb-6">
              <div className="flex justify-between items-baseline">
                <span className="text-[13px] text-[#a1a1a6]">Total</span>
                <span className="text-[28px] font-mono font-medium text-[#ededed] tabular-nums">
                  ₹{total.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handlePreview}
                disabled={selectedProducts.length === 0}
                className="w-full bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 disabled:opacity-40 text-[#ededed] h-10 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors text-[13px]"
              >
                <Eye className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Preview invoice</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting || selectedProducts.length === 0}
                className="w-full bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-40 text-white h-11 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors text-[14px]"
              >
                <Printer className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {isSubmitting ? 'Processing...' : isEditing ? 'Update & complete sale' : 'Complete sale & print'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
