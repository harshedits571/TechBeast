import React, { useState } from 'react';
import { MessageCircle, Phone, Wrench, X, MapPin, Clock } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { Link, useLocation } from 'react-router-dom';

export default function FloatingContactWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const { settings } = useSettings();
  const location = useLocation();
  const hasMobileStickyBar = location.pathname.startsWith('/custom-pc/builder');

  const phoneRaw = settings.supportPhone || '+91 9876543210';
  const digitsOnly = phoneRaw.replace(/\D/g, '');
  const waNumber = digitsOnly.startsWith('91') || digitsOnly.length > 10 ? digitsOnly : `91${digitsOnly}`;
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Hi Tech Beast, I have an inquiry about custom PCs / laptops / repairs.'
  )}`;

  return (
    <div className={`fixed right-4 sm:right-6 z-50 flex flex-col items-end print:hidden ${hasMobileStickyBar ? 'bottom-20 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}>
      {isOpen && (
        <div className="mb-3 w-72 sm:w-80 bg-white rounded-2xl shadow-lg border border-[#171717]/10 overflow-hidden">
          <div className="bg-[#171717] text-[#ededed] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#232325] border border-white/10 flex items-center justify-center text-[#ededed]">
                  <MessageCircle className="w-4 h-4 text-[#4cc38a]" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="font-medium text-[14px] text-white leading-tight">Tech Beast Support</h4>
                  <span className="text-[12px] text-[#a1a1a6] flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                    Hubli store desk
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#a1a1a6] hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Close support menu"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="mt-3 pt-3 border-t border-white/10 text-[12px] text-[#a1a1a6] space-y-1.5">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="truncate">Shinde Complex, C Block, Hubballi</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span>Mon – Sat: 11:00 AM – 8:00 PM</span>
              </div>
            </div>
          </div>

          <div className="p-3 space-y-2 bg-[#fafafa]">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-xl transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-[13px] font-medium">Chat on WhatsApp</div>
                <div className="text-[12px] text-white/80">Specs and price inquiries</div>
              </div>
            </a>

            <a
              href={`tel:${phoneRaw}`}
              className="flex items-center gap-3 p-3 bg-white hover:bg-[#f4f4f5] text-[#171717] border border-[#171717]/8 rounded-xl transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-[#f4f4f5] text-[#525252] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-[13px] font-medium text-[#171717]">Call store</div>
                <div className="text-[12px] font-mono text-[#737373] tabular-nums">{phoneRaw}</div>
              </div>
            </a>

            <Link
              to="/services"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 p-3 bg-white hover:bg-[#f4f4f5] text-[#171717] border border-[#171717]/8 rounded-xl transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-[#f4f4f5] text-[#525252] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-[13px] font-medium text-[#171717]">Book computer repair</div>
                <div className="text-[12px] text-[#737373]">Laptops, desktops, and upgrades</div>
              </div>
            </Link>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center w-12 h-12 bg-[#171717] hover:bg-[#262626] text-white rounded-xl shadow-md border border-white/10 transition-colors duration-150 focus:outline-none"
        aria-label="Store support"
      >
        {isOpen ? (
          <X className="w-5 h-5" strokeWidth={1.5} />
        ) : (
          <MessageCircle className="w-5 h-5" strokeWidth={1.5} />
        )}
      </button>
    </div>
  );
}
