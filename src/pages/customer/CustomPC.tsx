import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Zap, ShieldCheck, ArrowRight } from 'lucide-react';
import SEO from '../../components/ui/SEO';

export default function CustomPC() {
  const [sortBy, setSortBy] = useState('lowToHigh');

  const platforms = [
    {
      id: 'intel',
      badge: 'Intel platform',
      title: 'Intel Custom PC Build',
      desc: 'Configure Intel Core and Core Ultra processors with compatible motherboards, DDR4/DDR5 memory, and GPUs from our active inventory.',
      image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80',
      href: '/custom-pc/builder?platform=intel',
      buttonClass: 'bg-[#171717] hover:bg-[#262626] text-white',
    },
    {
      id: 'amd',
      badge: 'AMD Ryzen platform',
      title: 'AMD Custom PC Build',
      desc: 'Configure AMD Ryzen 5000 and 7000 series processors with AM4/AM5 socket motherboards and high-speed memory.',
      image: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=600&q=80',
      href: '/custom-pc/builder?platform=amd',
      buttonClass: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white',
    },
  ];

  return (
    <div className="bg-[#fafafa] text-[#171717] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Custom PC Builder - Tech Beast Hubli"
        description="Build your custom PC with store inventory items, live price estimates, and official PC quotations."
      />

      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#171717]/8">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-medium text-[#171717] tracking-tight">
              Custom PC Builder
            </h1>
            <p className="text-[14px] text-[#525252] mt-1">
              Select a processor platform and configure a custom build from live store inventory.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#fafafa] text-[13px] text-[#171717] border border-[#171717]/10 rounded-lg px-3 h-9 focus:outline-none focus:border-[#171717]/30 font-medium"
            >
              <option value="lowToHigh">Price: Low to high</option>
              <option value="highToLow">Price: High to low</option>
            </select>
            <span className="text-[12px] font-mono text-[#737373] tabular-nums">2 platforms</span>
          </div>
        </div>

        {/* Platform Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {platforms.map((platform) => (
            <div
              key={platform.id}
              className="bg-white border border-[#171717]/8 hover:border-[#171717]/20 rounded-2xl overflow-hidden transition-colors flex flex-col justify-between"
            >
              <div className="p-6 bg-[#fafafa] flex items-center justify-center min-h-[240px] border-b border-[#171717]/8 relative">
                <div className="w-full max-w-[220px] aspect-square flex items-center justify-center">
                  <img
                    src={platform.image}
                    alt={platform.title}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <span className="absolute bottom-4 left-4 bg-[#171717] text-white px-2.5 py-1 rounded-md text-[12px] font-medium">
                  {platform.badge}
                </span>
              </div>

              <div className="p-6 flex flex-col justify-between flex-1 space-y-5">
                <div>
                  <h3 className="text-[20px] font-medium text-[#171717]">{platform.title}</h3>
                  <p className="text-[14px] text-[#525252] mt-1.5 leading-relaxed">{platform.desc}</p>
                </div>

                <div className="pt-4 border-t border-[#171717]/8 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[12px] text-[#737373] block">Starting from</span>
                    <span className="text-[18px] font-mono font-semibold text-[#171717] tabular-nums">
                      ₹50,000
                    </span>
                  </div>

                  <Link
                    to={platform.href}
                    className={`${platform.buttonClass} px-4 h-10 rounded-lg font-medium text-[13px] inline-flex items-center gap-2 transition-colors`}
                  >
                    <span>Configure build</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
          {[
            {
              icon: Cpu,
              title: 'Live store inventory',
              desc: 'Components are pulled directly from our active Hubli stock and catalog.',
            },
            {
              icon: Zap,
              title: 'Itemized pricing',
              desc: 'See the exact price for every part in real time as you configure.',
            },
            {
              icon: ShieldCheck,
              title: 'Quotation & assembly',
              desc: 'Generate an official PDF/shareable quotation for in-store assembly and testing.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="bg-white border border-[#171717]/8 p-6 rounded-xl flex items-start gap-4">
                <div className="p-2.5 bg-[#f4f4f5] text-[#171717] rounded-lg shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-[15px] font-medium text-[#171717]">{feat.title}</h4>
                  <p className="text-[13px] text-[#525252] mt-1 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
