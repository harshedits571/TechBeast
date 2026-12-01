import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Home,
  Cpu,
  Monitor,
  ShoppingBag,
  Wrench,
  ShieldCheck,
  FileText,
  MapPin,
  ChevronRight,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import SEO from '../../components/ui/SEO';

export default function SitemapPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const sitemapSections = [
    {
      title: "Core Pages & Navigation",
      icon: Home,
      links: [
        { name: "Home Page", path: "/", desc: "Tech Beast Hubli main store home" },
        { name: "All Products Catalog", path: "/products", desc: "Browse laptops, desktops & accessories" },
        { name: "Repair Services", path: "/services", desc: "Laptop, PC repair & ticket tracking" },
        { name: "Checkout & Cart", path: "/checkout", desc: "Review items and buy online" },
      ]
    },
    {
      title: "PC Building & Prebuilt Rigs",
      icon: Cpu,
      links: [
        { name: "Custom PC Landing", path: "/custom-pc", desc: "Select Intel or AMD platform" },
        { name: "Live Custom PC Configurator", path: "/custom-pc/builder", desc: "Interactive socket & RAM matching builder" },
        { name: "Prebuilt Gaming Desktops", path: "/prebuilt-pc", desc: "Pre-configured rigs with custom upgrades" },
      ]
    },
    {
      title: "Product Categories",
      icon: ShoppingBag,
      links: [
        { name: "New Laptops", path: "/products?category=Laptops&condition=New", desc: "Brand new ASUS, MSI, HP, Lenovo & Dell Laptops" },
        { name: "Used Laptops", path: "/products?category=Laptops&condition=Used", desc: "Certified pre-owned & refurbished laptops with warranty" },
        { name: "Desktop Computers", path: "/products?category=Desktops", desc: "High-performance assembled desktop PCs" },
        { name: "PC Components & Accessories", path: "/products?category=Accessories", desc: "Monitors, keyboards, mice, RAM & SSDs" },
      ]
    },
    {
      title: "Legal & Store Policies",
      icon: FileText,
      links: [
        { name: "Terms & Conditions", path: "/legal/terms-and-conditions", desc: "Store policies and service agreements" },
        { name: "Privacy Policy", path: "/legal/privacy-policy", desc: "Data protection and privacy guidelines" },
        { name: "Shipping & Delivery Policy", path: "/legal/shipping-policy", desc: "Hubli local & pan-India shipping details" },
        { name: "Return & Refund Policy", path: "/legal/return-policy", desc: "Warranty claims & replacement rules" },
      ]
    }
  ];

  return (
    <div className="bg-slate-50 text-slate-800 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <SEO
        title="Sitemap - Tech Beast Hubli"
        description="Comprehensive sitemap and directory of all pages, custom PC builders, prebuilt desktops, and repair services at Tech Beast Hubli."
      />

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-white border border-[#171717]/8 rounded-2xl p-8 space-y-2">
          <div className="text-[13px] font-medium text-[#737373]">Directory</div>
          <h1 className="text-[28px] font-medium text-[#171717] tracking-tight">
            Tech Beast Site Map
          </h1>
          <p className="text-[14px] text-[#525252] max-w-2xl leading-relaxed">
            Browse all sections of Tech Beast Hubli, including custom PC builders, prebuilt desktops, repair services, and store policies.
          </p>
        </div>

        {/* Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sitemapSections.map((section, idx) => {
            const Icon = section.icon;
            return (
              <div key={idx} className="bg-white border border-[#171717]/8 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3 border-b border-[#171717]/8 pb-4">
                  <div className="bg-[#f4f4f5] text-[#171717] p-2 rounded-lg">
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <h2 className="text-[16px] font-medium text-[#171717]">{section.title}</h2>
                </div>

                <ul className="space-y-1.5">
                  {section.links.map((link, lIdx) => (
                    <li key={lIdx}>
                      <Link
                        to={link.path}
                        className="group flex items-start justify-between p-3 rounded-xl hover:bg-[#fafafa] border border-transparent hover:border-[#171717]/8 transition-colors"
                      >
                        <div>
                          <div className="text-[14px] font-medium text-[#171717] group-hover:text-[#dc2626] transition-colors flex items-center gap-1.5">
                            {link.name}
                            <ChevronRight className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
                          </div>
                          <p className="text-[12px] text-[#737373] mt-0.5">{link.desc}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Store Location Banner */}
        <div className="bg-[#141415] text-[#ededed] border border-[#ededed]/10 rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h3 className="text-[16px] font-medium flex items-center gap-2 text-white">
              <MapPin className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
              <span>Visit Tech Beast in Hubli</span>
            </h3>
            <p className="text-[13px] text-[#a1a1a6] leading-relaxed">
              Ground Floor, Shinde Complex, No.183 C Block, Hubballi, Karnataka 580029 · +91 95352 25266
            </p>
          </div>
          <Link
            to="/services"
            className="shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[13px] font-medium px-5 h-10 rounded-lg inline-flex items-center transition-colors"
          >
            Contact & location
          </Link>
        </div>
      </div>
    </div>
  );
}
