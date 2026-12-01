import React from 'react';
import { Link, useLocation, Navigate } from 'react-router-dom';
import { CheckCircle2, ShoppingBag } from 'lucide-react';

export default function CheckoutSuccess() {
  const location = useLocation();
  const orderNumber = location.state?.orderNumber;

  if (!orderNumber) {
    return <Navigate to="/products" />;
  }

  return (
    <div className="min-h-screen bg-[#fafafa] py-14">
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-[#171717]/8 p-8 text-center md:p-10">
          <div className="w-14 h-14 bg-[#16a34a]/10 rounded-xl flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-7 h-7 text-[#16a34a]" strokeWidth={1.5} />
          </div>

          <h1 className="text-[26px] font-medium text-[#171717] mb-2">Inquiry submitted</h1>
          <p className="text-[15px] text-[#525252] mb-2">
            We have received your request and product details.
          </p>
          <p className="text-[14px] text-[#525252] mb-6">
            Reference number:{' '}
            <span className="font-mono font-medium text-[#171717] bg-[#f4f4f5] px-2 py-0.5 rounded border border-[#171717]/8 tabular-nums">
              {orderNumber}
            </span>
          </p>

          <div className="bg-[#fafafa] rounded-xl p-5 mb-6 text-left border border-[#171717]/8">
            <h3 className="text-[14px] font-medium text-[#171717] mb-1">Next steps</h3>
            <p className="text-[13px] text-[#525252] leading-relaxed">
              Our Hubli store team will review your inquiry and contact you within 24 hours to confirm availability and delivery or pickup.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium h-11 px-6 rounded-lg text-[14px] transition-colors"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
            <span>Continue shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
