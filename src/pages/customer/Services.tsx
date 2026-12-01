import React from 'react';
import { Wrench, ShieldCheck, Clock, Settings, Laptop, HardDrive, Battery, Phone, MapPin } from 'lucide-react';
import SEO from '../../components/ui/SEO';
import { useSettings } from '../../contexts/SettingsContext';

const servicesList = [
  {
    title: 'Screen replacement',
    description: 'Panel replacements for laptops and desktop monitors using tested OEM-grade displays.',
    icon: Laptop,
  },
  {
    title: 'Battery & power repair',
    description: 'Diagnosis of power delivery issues, battery replacements, and DC jack or USB-C port repairs.',
    icon: Battery,
  },
  {
    title: 'Data recovery & SSD upgrades',
    description: 'Recovery from failing drives and clean OS migrations from slow HDDs to NVMe SSDs.',
    icon: HardDrive,
  },
  {
    title: 'Motherboard micro-soldering',
    description: 'Component-level board diagnostics and repair for liquid damage, short circuits, and no-power faults.',
    icon: Settings,
  },
];

export default function Services() {
  const { settings } = useSettings();

  return (
    <div className="bg-[#fafafa] text-[#171717] min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Repair & Upgrade Services - Tech Beast Hubli"
        description="Computer and laptop repair services in Hubli. Screen replacement, data recovery, SSD/RAM upgrades, and motherboard repair."
      />

      <div className="max-w-[1440px] mx-auto space-y-12">
        {/* Header */}
        <div className="max-w-2xl space-y-3">
          <div className="text-[13px] font-medium text-[#737373]">Hubli workshop</div>
          <h1 className="text-[32px] sm:text-[42px] font-medium text-[#171717] tracking-[-0.02em] leading-[1.1]">
            Laptop, desktop, and board-level repair services
          </h1>
          <p className="text-[16px] text-[#525252] leading-relaxed">
            From display and battery replacements to component-level motherboard diagnostics, every repair starts with a clear upfront estimate.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Warranty on replaced parts',
              desc: 'All replaced components carry a documented store warranty for peace of mind.',
            },
            {
              icon: Clock,
              title: '24 to 48 hour turnaround',
              desc: 'Most screen, battery, SSD, and RAM jobs are completed within one to two business days.',
            },
            {
              icon: Wrench,
              title: 'In-house bench technicians',
              desc: 'Diagnostics and repairs are performed at our Shinde Complex workshop, not outsourced.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white border border-[#171717]/8 p-6 rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] flex items-center justify-center mb-4 text-[#171717]">
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-[16px] font-medium text-[#171717] mb-1.5">{item.title}</h3>
                <p className="text-[#525252] text-[14px] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Services List */}
        <div className="space-y-5">
          <h2 className="text-[24px] font-medium text-[#171717] tracking-tight">What we repair</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {servicesList.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  className="bg-white border border-[#171717]/8 p-6 rounded-xl flex gap-4 items-start"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] flex items-center justify-center text-[#171717] shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h4 className="text-[16px] font-medium text-[#171717] mb-1">{service.title}</h4>
                    <p className="text-[#525252] text-[14px] leading-relaxed">{service.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-[#141415] text-[#ededed] border border-[#ededed]/10 rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-medium text-white">Bring your device in for diagnostics</h2>
            <p className="text-[15px] text-[#a1a1a6] leading-relaxed">
              We inspect the hardware first and share an estimated cost before any repair begins.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <a
              href={`tel:${settings?.supportPhone?.replace(/\D/g, '') || '+919535225266'}`}
              className="bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium px-5 h-11 rounded-lg text-[14px] inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <Phone className="w-4 h-4" strokeWidth={1.5} />
              <span>Call workshop</span>
            </a>
            <div className="bg-[#19191b] px-4 py-2.5 rounded-lg border border-[#ededed]/10 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#a1a1a6] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div className="text-[13px]">
                <div className="text-white font-medium">{settings?.storeName || 'Tech Beast'}</div>
                <div className="text-[#a1a1a6]">Ground Floor, Shinde Complex, Hubballi</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
