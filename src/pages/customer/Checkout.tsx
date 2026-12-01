import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { db } from '../../lib/firebase';
import { collection, addDoc, updateDoc, doc, increment, getDocs, getDoc, query, where, orderBy, limit, setDoc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import { ShoppingBag, MapPin, CreditCard, AlertCircle, Loader2, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Checkout() {
  const { cart, totalPrice, clearCart, validateCart } = useCart();
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    paymentMethod: 'COD'
  });

  if (cart.length === 0 && !isSubmitted) {
    return <Navigate to="/products" />;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 0. Pre-checkout validation
      for (const item of cart) {
        if (!item) continue;
        if (item.id && (item.id.startsWith('custom-pc-') || item.id.startsWith('custom-build-'))) {
          continue;
        }

        const rawId = item.id && item.id.startsWith('prebuilt-') 
          ? item.id.replace(/^prebuilt-/, '').replace(/-\d+$/, '') 
          : item.id;

        let docSnap = await getDoc(doc(db, 'products', item.id));
        if (!docSnap.exists() && rawId !== item.id) {
          docSnap = await getDoc(doc(db, 'products', rawId));
        }
        if (!docSnap.exists()) {
          docSnap = await getDoc(doc(db, 'prebuilts', item.id));
        }
        if (!docSnap.exists() && rawId !== item.id) {
          docSnap = await getDoc(doc(db, 'prebuilts', rawId));
        }
        if (!docSnap.exists()) {
          docSnap = await getDoc(doc(db, 'prebuilt-pcs', item.id));
        }
        if (!docSnap.exists() && rawId !== item.id) {
          docSnap = await getDoc(doc(db, 'prebuilt-pcs', rawId));
        }

        let isAvailable = docSnap.exists();
        if (docSnap.exists()) {
          const d = docSnap.data();
          if (d.status === 'Offline' || d.status === 'Out of Stock') {
            isAvailable = false;
          } else if (d.stock !== undefined && d.stock < item.quantity) {
            isAvailable = false;
          }
        } else {
          // Check settings prebuilts fallback
          try {
            const settingsSnap = await getDoc(doc(db, 'settings', 'prebuilts'));
            if (settingsSnap.exists() && settingsSnap.data().items) {
              const items = settingsSnap.data().items;
              const found = items[item.id] || items[rawId];
              if (found && found.status !== 'Offline' && found.status !== 'Out of Stock') {
                isAvailable = true;
              }
            }
          } catch {}
        }
        
        if (!isAvailable) {
          setError(`Sorry, "${item.title}" is currently out of stock or unavailable. Your cart has been updated.`);
          await validateCart(); // Auto-correct their cart
          setLoading(false);
          return;
        }
      }

      const now = new Date().toISOString();
      
      let nextNum = 1001;
      try {
        const ordersSnap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(1)));
        if (!ordersSnap.empty) {
          const lastOrder = ordersSnap.docs[0].data();
          if (lastOrder.orderNumber && lastOrder.orderNumber.startsWith('ORD-')) {
            const numPart = parseInt(lastOrder.orderNumber.replace('ORD-', ''), 10);
            if (!isNaN(numPart)) nextNum = numPart + 1;
          }
        }
      } catch (err) {
        console.warn("Could not fetch last order for sequential ID, using fallback", err);
        nextNum = Math.floor(Math.random() * 900000) + 100000;
      }
      const orderNumber = `ORD-${nextNum}`;

      // 1. Create Order
      const orderData = {
        orderNumber,
        customerName: formData.name,
        customerPhone: formData.phone,
        customerEmail: formData.email,
        shippingAddress: {
          firstName: formData.name.split(' ')[0] || formData.name,
          lastName: formData.name.split(' ').slice(1).join(' ') || '',
          address: formData.address,
          city: formData.city,
          state: '',
          zipCode: formData.pincode,
          apartment: ''
        },
        totalAmount: totalPrice,
        paymentStatus: formData.paymentMethod === 'COD' ? 'PENDING' : 'PAID',
        fulfillmentStatus: 'UNFULFILLED',
        deliveryType: 'Online Delivery',
        items: cart.map(item => ({
          type: 'product',
          id: item.id,
          name: item.title,
          price: item.price,
          quantity: item.quantity,
          sku: item.id // Fallback
        })),
        createdAt: now
      };

      await setDoc(doc(db, 'orders', orderNumber), orderData);

      // 2. Update Customer Record
      const customerId = formData.phone || `${createSlug(formData.name)}-${generateShortId()}`;
      const q = query(collection(db, 'customers'), where('phone', '==', formData.phone));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        await setDoc(doc(db, 'customers', customerId), {
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          totalSpent: totalPrice,
          ordersCount: 1,
          createdAt: now,
          lastOrderDate: now
        });
      } else {
        const custDoc = querySnapshot.docs[0];
        await updateDoc(doc(db, 'customers', custDoc.id), {
          totalSpent: increment(totalPrice),
          ordersCount: increment(1),
          lastOrderDate: now
        });
      }

      setIsSubmitted(true);
      clearCart();
      navigate('/checkout/success', { state: { orderNumber } });

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to process checkout. Please try again later.');
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 min-h-[60vh] flex flex-col items-center justify-center">
        <div className="bg-white p-8 rounded-2xl max-w-md w-full text-center border border-[#171717]/8">
          <div className="w-12 h-12 bg-[#f4f4f5] text-[#171717] rounded-xl flex items-center justify-center mx-auto mb-5">
            <User className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <h2 className="text-[20px] font-medium text-[#171717] mb-1.5">Sign in to checkout</h2>
          <p className="text-[14px] text-[#525252] mb-6">
            Sign in so we can link your inquiry and order history to your account.
          </p>
          <button
            onClick={openAuthModal}
            className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium h-11 px-5 rounded-lg text-[14px] transition-colors"
          >
            Sign in or register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] py-8 lg:py-12 text-[#171717]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-[28px] font-medium text-[#171717] tracking-tight">Checkout</h1>
        </div>

        {error && (
          <div className="bg-[#dc2626]/8 text-[#dc2626] p-4 rounded-xl flex items-center gap-3 mb-6 border border-[#dc2626]/15">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <p className="font-medium text-[13px]">{error}</p>
          </div>
        )}

        <form id="checkout-form" onSubmit={handleCheckout} className="flex flex-col lg:flex-row gap-8">
          {/* Left Column: Form */}
          <div className="flex-1 space-y-6">
            {/* Contact Details */}
            <div className="bg-white rounded-2xl border border-[#171717]/8 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <div className="h-7 w-7 rounded-lg bg-[#f4f4f5] text-[#171717] font-mono text-[13px] font-medium flex items-center justify-center">
                  1
                </div>
                <h2 className="text-[18px] font-medium text-[#171717]">Contact details</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#171717] block">Full name</label>
                  <input
                    required
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="Full name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#171717] block">Email (optional)</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="name@example.com"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[13px] font-medium text-[#171717] block">Phone number</label>
                  <input
                    required
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono tabular-nums focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="bg-white rounded-2xl border border-[#171717]/8 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <div className="h-7 w-7 rounded-lg bg-[#f4f4f5] text-[#171717] flex items-center justify-center">
                  <MapPin className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h2 className="text-[18px] font-medium text-[#171717]">Delivery address</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[13px] font-medium text-[#171717] block">Street address</label>
                  <input
                    required
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="House/Flat no., street, area"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#171717] block">City</label>
                  <input
                    required
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="Hubballi"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#171717] block">PIN code</label>
                  <input
                    required
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleChange}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono tabular-nums focus:outline-none focus:border-[#171717]/30 transition-colors"
                    placeholder="580029"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="w-full lg:w-[400px]">
            <div className="bg-white rounded-2xl border border-[#171717]/8 p-6 sticky top-24">
              <div className="flex items-center gap-2 mb-5">
                <ShoppingBag className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
                <h2 className="text-[16px] font-medium text-[#171717]">Order summary</h2>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto mb-5 pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-3 border-b border-[#171717]/6 pb-3 last:border-0 last:pb-0">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-[13px] font-medium text-[#171717] line-clamp-2 leading-snug">{item.title}</h4>
                      <p className="text-[12px] font-mono text-[#737373] mt-0.5 tabular-nums">Qty: {item.quantity}</p>
                    </div>
                    <div className="font-mono font-medium text-[#171717] text-[13px] tabular-nums shrink-0">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#171717]/8 pt-4 space-y-2.5">
                <div className="flex justify-between text-[#525252] text-[13px]">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium text-[#171717] tabular-nums">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#525252] text-[13px]">
                  <span>Shipping</span>
                  <span className="font-medium text-[#16a34a]">Free</span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-[#171717]/8">
                  <span className="text-[14px] font-medium text-[#171717]">Total</span>
                  <span className="text-[22px] font-mono font-semibold text-[#171717] tabular-nums">
                    ₹{totalPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={loading}
                className="w-full mt-6 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium h-11 px-5 rounded-lg text-[14px] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit inquiry</span>
                )}
              </button>

              <p className="text-center text-[12px] text-[#737373] mt-3">
                By submitting, you agree to our Terms & Conditions and Privacy Policy.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
