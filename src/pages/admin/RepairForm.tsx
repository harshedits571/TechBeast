import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, X, Printer, User, Laptop, Wrench, FileText } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, addDoc, doc, getDocs, query, orderBy, limit, setDoc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import { FormSkeleton } from '../../components/ui/Skeleton';
import { useAdmin } from '../../contexts/AdminContext';

export default function RepairForm() {
  const { customersState } = useAdmin();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customerFound, setCustomerFound] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    deviceType: 'Laptop',
    brand: '',
    model: '',
    serialNumber: '',
    cosmeticCondition: '',
    accessories: [] as string[],
    issue: '',
    estimatedCost: '',
    deliveryDate: '',
    devicePassword: '',
    status: 'Pending'
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData(prev => ({ ...prev, customerPhone: val }));
    
    const cleanVal = val.replace(/[\s\-+]/g, '');
    if (cleanVal.length >= 10) {
      const match = customersState.data.find((c: any) => {
        const cPhone = (c.phone || '').replace(/[\s\-+]/g, '');
        return cPhone === cleanVal || cPhone.endsWith(cleanVal.slice(-10));
      });
      if (match) {
        setFormData(prev => ({
          ...prev,
          customerName: prev.customerName || match.name || '',
          customerEmail: prev.customerEmail || match.email || ''
        }));
        setCustomerFound(true);
      } else {
        setCustomerFound(false);
      }
    } else {
      setCustomerFound(false);
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (e.target.checked) {
      setFormData({ ...formData, accessories: [...formData.accessories, value] });
    } else {
      setFormData({ ...formData, accessories: formData.accessories.filter(a => a !== value) });
    }
  };

  const generateTicketNumber = async () => {
    let newSeq = 1;
    try {
      const snap = await getDocs(query(collection(db, 'repairs'), orderBy('createdAt', 'desc'), limit(1)));
      if (!snap.empty) {
        const lastTicket = snap.docs[0].data();
        if (lastTicket.ticketNumber) {
          const parts = lastTicket.ticketNumber.split('-');
          if (parts.length === 3) {
            const numPart = parseInt(parts[2], 10);
            if (!isNaN(numPart)) newSeq = numPart + 1;
          }
        }
      }
    } catch (err) {
      console.warn("Could not fetch last ticket for sequential ID, using fallback", err);
      newSeq = Math.floor(Math.random() * 9000) + 1000;
    }
    const date = new Date();
    return `REP-${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}-${newSeq.toString().padStart(4, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customerName || !formData.customerPhone || !formData.brand || !formData.model || !formData.serialNumber || !formData.issue) {
      alert("Please fill out all the required fields (Name, Phone, Brand, Model, Serial Number, and Issue).");
      return;
    }

    setIsSubmitting(true);
    try {
      // Auto-create customer if they don't exist
      try {
        const cleanPhone = formData.customerPhone.replace(/[\s\-+]/g, '');
        const existingCust = customersState.data.find((c: any) => {
          const cPhone = (c.phone || '').replace(/[\s\-+]/g, '');
          return cPhone === cleanPhone || cPhone.endsWith(cleanPhone.slice(-10));
        });
        
        if (!existingCust) {
          const customerId = formData.customerPhone.trim() || `${createSlug(formData.customerName)}-${generateShortId()}`;
          await setDoc(doc(db, 'customers', customerId), {
            name: formData.customerName,
            phone: formData.customerPhone.trim(),
            email: formData.customerEmail,
            totalSpent: 0,
            ordersCount: 0,
            createdAt: new Date().toISOString()
          });
        }
      } catch (custError) {
        console.error("Non-fatal error creating customer record:", custError);
        // Continue to save repair ticket even if CRM update fails (e.g. permission rules)
      }

      const ticketNumber = await generateTicketNumber();

      const dataToSave = {
        ...formData,
        ticketNumber,
        estimatedCost: Number(formData.estimatedCost) || 0,
        createdAt: new Date().toISOString(),
        internalNotes: []
      };
      
      await setDoc(doc(db, "repairs", ticketNumber), dataToSave);
      navigate('/admin/repairs');
    } catch (error) {
      console.error("Error adding ticket: ", error);
      alert("Error generating ticket: " + (error as any).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <FormSkeleton />;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">New service ticket</h1>
          <p className="text-[13px] text-[#85858b] mt-0.5">Log a repair order and generate a service receipt</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/admin/repairs')}
            className="px-4 h-9 text-[13px] font-medium text-[#a1a1a6] hover:text-[#ededed] bg-[#19191b] border border-[#ededed]/10 rounded-lg hover:bg-[#232325] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white px-4 h-9 rounded-lg text-[13px] font-medium transition-colors flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" strokeWidth={1.5} />
            <span>{isSubmitting ? 'Saving...' : 'Save ticket'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Customer Information */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                <span>Customer details</span>
              </div>
              {customerFound && (
                <span className="text-[12px] text-[#4cc38a] bg-[#4cc38a]/10 px-2.5 py-0.5 rounded-md border border-[#4cc38a]/20">
                  Existing customer
                </span>
              )}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Phone number *</label>
                <input
                  required
                  type="tel"
                  name="customerPhone"
                  value={formData.customerPhone}
                  onChange={handlePhoneChange}
                  placeholder="Enter phone number"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono tabular-nums text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                />
                <p className="text-[12px] text-[#85858b] mt-1">Auto-fills existing customer details</p>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Full name *</label>
                <input
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="Customer name"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Email</label>
                <input
                  name="customerEmail"
                  value={formData.customerEmail}
                  onChange={handleChange}
                  type="email"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="customer@example.com"
                />
              </div>
            </div>
          </div>

          {/* Device Information */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] flex items-center gap-2 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
              <span>Device details</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Device type *</label>
                <select
                  name="deviceType"
                  value={formData.deviceType}
                  onChange={handleChange}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                >
                  <option className="bg-[#19191b]" value="Laptop">Laptop</option>
                  <option className="bg-[#19191b]" value="Desktop">Desktop</option>
                  <option className="bg-[#19191b]" value="MacBook">MacBook</option>
                  <option className="bg-[#19191b]" value="iMac">iMac</option>
                  <option className="bg-[#19191b]" value="Tablet">Tablet</option>
                  <option className="bg-[#19191b]" value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Brand *</label>
                <input
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="Dell, Apple, HP"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Model *</label>
                <input
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="XPS 13, MacBook Pro"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Serial number *</label>
                <input
                  name="serialNumber"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="S/N or service tag"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Device password / PIN</label>
                <input
                  name="devicePassword"
                  value={formData.devicePassword}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="Leave blank if none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Cosmetic condition</label>
                <input
                  name="cosmeticCondition"
                  value={formData.cosmeticCondition}
                  onChange={handleChange}
                  type="text"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="Scratches on lid, clean screen"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-2">Accessories submitted</label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      value="Charger"
                      onChange={handleCheckboxChange}
                      className="rounded border-[#ededed]/20 bg-[#141415] accent-[#dc2626]"
                    />
                    <span className="text-[13px] text-[#ededed]">Charger / adapter</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      value="Bag"
                      onChange={handleCheckboxChange}
                      className="rounded border-[#ededed]/20 bg-[#141415] accent-[#dc2626]"
                    />
                    <span className="text-[13px] text-[#ededed]">Laptop bag</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      value="Mouse"
                      onChange={handleCheckboxChange}
                      className="rounded border-[#ededed]/20 bg-[#141415] accent-[#dc2626]"
                    />
                    <span className="text-[13px] text-[#ededed]">Mouse</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Issue Description */}
          <div className="bg-[#19191b] p-6 rounded-xl border border-[#ededed]/8">
            <h2 className="text-[15px] font-medium text-[#ededed] flex items-center gap-2 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
              <span>Service details</span>
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Reported issue *</label>
                <textarea
                  name="issue"
                  value={formData.issue}
                  onChange={handleChange}
                  rows={4}
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg p-3 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors resize-none"
                  placeholder="Describe the problem"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Estimated cost (₹)</label>
                <input
                  name="estimatedCost"
                  value={formData.estimatedCost}
                  onChange={handleChange}
                  type="number"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono tabular-nums text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#a1a1a6] mb-1.5">Expected delivery</label>
                <input
                  name="deliveryDate"
                  value={formData.deliveryDate}
                  onChange={handleChange}
                  type="date"
                  className="w-full bg-[#141415] border border-[#ededed]/10 rounded-lg px-3.5 h-10 text-[14px] font-mono text-[#ededed] focus:outline-none focus:border-[#ededed]/30 transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#19191b] p-5 rounded-xl border border-[#ededed]/8 text-[13px] text-[#a1a1a6] leading-relaxed">
            <p className="font-medium text-[#ededed] mb-1">Ticket QR tagging</p>
            Saving this ticket generates a unique QR code. Print the label to tag the device and accessories.
          </div>
        </div>
      </div>
    </form>
  );
}
