import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Monitor, ChevronRight, Headphones, Keyboard, Zap, Star, ShieldCheck, Cpu, MapPin, Clock, ExternalLink } from 'lucide-react';
import { db } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useSettings } from '../../contexts/SettingsContext';
import SEO from '../../components/ui/SEO';

function HomeProductCard({ product }: { product: any; key?: string | number }) {
  const isDiscounted = Boolean(product.oldPrice && Number(product.oldPrice) > Number(product.price));
  const discountPercent = isDiscounted
    ? Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100)
    : 0;

  return (
    <Link
      to={`/products/${product.id}`}
      className="group bg-white border border-[#171717]/8 hover:border-[#171717]/20 rounded-xl transition-colors duration-150 flex flex-col relative p-4 h-full"
    >
      {isDiscounted && discountPercent > 0 && (
        <div className="absolute top-3 left-3 z-10">
          <span className="bg-[#dc2626] text-white text-[11px] font-mono font-medium px-2 py-0.5 rounded tabular-nums">
            -{discountPercent}%
          </span>
        </div>
      )}

      <div className="w-full h-48 sm:h-52 flex items-center justify-center p-3 mb-3 bg-[#fafafa] rounded-lg overflow-hidden">
        {product.imageUrls && product.imageUrls.length > 0 ? (
          <img
            src={product.imageUrls[0]}
            alt={product.title}
            loading="lazy"
            className="max-h-full max-w-full w-auto h-auto object-contain object-center"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#737373]">
            <Monitor className="h-10 w-10 text-[#171717]/20" strokeWidth={1.5} />
          </div>
        )}
      </div>

      <div className="flex flex-col flex-grow">
        <div className="text-[12px] text-[#737373] mb-1">
          {product.brand || product.category}
        </div>
        <h3 className="h-10 font-medium text-[#171717] text-[14px] leading-snug mb-2 line-clamp-2 group-hover:text-[#dc2626] transition-colors">
          {product.title}
        </h3>

        <div className="mt-auto pt-3 border-t border-[#171717]/6 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="font-semibold text-[16px] text-[#171717]">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          {isDiscounted && (
            <span className="text-[12px] text-[#737373] line-through">
              ₹{Number(product.oldPrice).toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const { settings } = useSettings();
  const [flashSaleProducts, setFlashSaleProducts] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [newArrivals, setNewArrivals] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState({ hours: '00', minutes: '00', seconds: '00' });

  useEffect(() => {
    if (settings.flashSaleEnabled && settings.flashSaleEndTime) {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const end = new Date(settings.flashSaleEndTime).getTime();
        const distance = end - now;

        if (distance < 0) {
          clearInterval(interval);
          setTimeLeft({ hours: '00', minutes: '00', seconds: '00' });
        } else {
          const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const s = Math.floor((distance % (1000 * 60)) / 1000);
          setTimeLeft({
            hours: h.toString().padStart(2, '0'),
            minutes: m.toString().padStart(2, '0'),
            seconds: s.toString().padStart(2, '0'),
          });
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [settings.flashSaleEnabled, settings.flashSaleEndTime]);

  useEffect(() => {
    const fetchSelectedProducts = async () => {
      const fetchByIds = async (ids: string[]) => {
        if (!ids || ids.length === 0) return [];
        const promises = ids.map((id) => getDoc(doc(db, 'products', id)));
        const docs = await Promise.all(promises);
        return docs
          .filter((d) => d.exists() && d.data()?.status !== 'Offline')
          .map((d) => ({ id: d.id, ...d.data() }));
      };

      try {
        const [flash, best, arrivals] = await Promise.all([
          fetchByIds(settings.flashSaleProductIds || []),
          fetchByIds(settings.bestSellerIds || []),
          fetchByIds(settings.newArrivalIds || []),
        ]);
        setFlashSaleProducts(flash);
        setBestSellers(best);
        setNewArrivals(arrivals);
      } catch (err) {
        console.error('Error fetching curated products', err);
      }
    };
    fetchSelectedProducts();
  }, [settings]);

  return (
    <div className="flex flex-col min-h-screen bg-[#fafafa] text-[#171717]">
      <SEO />

      {/* 1. HERO BANNERS */}
      {settings.heroBanners && settings.heroBanners.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 w-full">
          <div
            style={{ aspectRatio: `${settings.heroAspectRatio || 1.5} / 1` }}
            className="hidden md:block relative w-full bg-[#f4f4f5] rounded-2xl overflow-hidden border border-[#171717]/8"
          >
            {settings.heroBanners.map((banner: any, idx: number) => {
              const x = banner.x !== undefined ? banner.x : idx === 0 ? 0 : 68;
              const y = banner.y !== undefined ? banner.y : idx === 0 ? 0 : idx === 1 ? 0 : 52;
              const w = banner.w !== undefined ? banner.w : idx === 0 ? 66 : 32;
              const h = banner.h !== undefined ? banner.h : idx === 0 ? 100 : 48;

              return (
                <Link
                  key={idx}
                  to={banner.link || '#'}
                  style={{
                    position: 'absolute',
                    left: `${x}%`,
                    top: `${y * (settings.heroAspectRatio || 1.5)}%`,
                    width: `${w}%`,
                    height: `${h * (settings.heroAspectRatio || 1.5)}%`,
                  }}
                  className="block rounded-xl overflow-hidden bg-[#141415]"
                >
                  {banner.fitMode === 'contain-blur' || !banner.fitMode ? (
                    <div className="relative w-full h-full overflow-hidden bg-[#141415] flex items-center justify-center">
                      <img
                        src={banner.imageUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-110"
                      />
                      <img
                        src={banner.imageUrl}
                        alt={`Featured banner ${idx + 1}`}
                        className="w-full h-full object-contain relative z-10"
                      />
                    </div>
                  ) : (
                    <img
                      src={banner.imageUrl}
                      alt={`Featured banner ${idx + 1}`}
                      className={`w-full h-full ${
                        banner.fitMode === 'contain'
                          ? 'object-contain bg-[#141415]'
                          : banner.fitMode === 'fill'
                          ? 'object-fill'
                          : 'object-cover'
                      }`}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="block md:hidden space-y-3">
            {settings.heroBanners.map((banner: any, idx: number) => (
              <Link
                key={idx}
                to={banner.link || '#'}
                className="block rounded-xl overflow-hidden border border-[#171717]/8 w-full bg-[#141415]"
              >
                <img
                  src={banner.imageUrl}
                  alt={`Featured banner ${idx + 1}`}
                  className="w-full h-auto object-contain"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. STOREFRONT INTRO */}
      <section className="border-b border-[#171717]/8 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#525252]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
              <span>Shinde Complex, Hubli · Est. 2018</span>
            </div>

            <h1 className="text-[32px] sm:text-[44px] lg:text-[52px] font-medium tracking-[-0.025em] leading-[1.06] text-[#171717]">
              Custom PCs, laptops, and hardware repairs in Hubli
            </h1>

            <p className="text-[15px] sm:text-[17px] text-[#525252] max-w-xl leading-relaxed">
              Tested business and gaming laptops, component-level repairs, and custom workstations built and serviced in-store.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/products"
                className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 h-11 rounded-lg text-[14px] font-medium transition-colors duration-150 inline-flex items-center gap-2"
              >
                <span>Shop catalog</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/custom-pc"
                className="bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 text-[#171717] border border-[#171717]/10 px-5 h-11 rounded-lg text-[14px] font-medium transition-colors duration-150 inline-flex items-center gap-2"
              >
                <span>Build a custom PC</span>
              </Link>
              <Link
                to="/services"
                className="text-[14px] font-medium text-[#525252] hover:text-[#171717] px-2 h-11 inline-flex items-center transition-colors"
              >
                Book a repair →
              </Link>
            </div>

            <div className="pt-4 border-t border-[#171717]/8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#525252]">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-medium text-[#171717] tabular-nums">4.9/5</span>
                <span>Google Rating</span>
              </div>
              <span className="text-[#171717]/20 hidden sm:inline">|</span>
              <div>
                Walk-in desk: <span className="text-[#171717] font-medium">Mon – Sat, 11 AM – 8 PM</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#171717]/10 bg-[#f4f4f5] aspect-[16/10] sm:aspect-[16/10]">
              <img
                src="/hero-studio.jpg"
                alt="Custom workstation tower and laptop at Tech Beast Hubli"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. BRANDS */}
      <section className="py-8 bg-white border-b border-[#171717]/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-[13px] text-[#737373] shrink-0">Brands we stock and service</span>
            <div className="flex items-center gap-6 sm:gap-10 overflow-x-auto hide-scrollbar py-1">
              {[
                { name: 'Asus', logo: 'https://logos-world.net/wp-content/uploads/2020/07/Asus-Logo-700x394.png', link: '/products?brand=Asus' },
                { name: 'Dell', logo: 'https://logos-world.net/wp-content/uploads/2020/08/Dell-Logo-700x394.png', link: '/products?brand=Dell' },
                { name: 'HP', logo: 'https://logos-world.net/wp-content/uploads/2020/11/HP-Logo-700x394.png', link: '/products?brand=HP' },
                { name: 'Lenovo', logo: 'https://logos-world.net/wp-content/uploads/2022/07/Lenovo-Logo-700x394.png', link: '/products?brand=Lenovo' },
                { name: 'MSI', logo: 'https://logos-world.net/wp-content/uploads/2020/11/MSI-Emblem-700x394.png', link: '/products?brand=MSI' },
                { name: 'Acer', logo: 'https://logos-world.net/wp-content/uploads/2022/11/Acer-Logo-500x281.png', link: '/products?brand=Acer' },
              ].map((brand) => (
                <Link
                  key={brand.name}
                  to={brand.link}
                  className="shrink-0 grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-opacity duration-150"
                  title={brand.name}
                >
                  <img src={brand.logo} alt={brand.name} className="h-8 w-auto object-contain" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. FLASH SALE */}
      {settings.flashSaleEnabled && flashSaleProducts.length > 0 && (
        <section className="py-14 bg-[#141415] text-[#ededed] border-b border-[#ededed]/8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-[#ededed]/10 pb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                  <span className="text-[#a1a1a6] text-[13px] font-medium">
                    {settings.flashSaleTitle || 'Flash sale'}
                  </span>
                </div>
                <h2 className="text-[28px] font-medium tracking-tight text-white">
                  {settings.flashSaleSubtitle || "Today's deals"}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px] text-[#a1a1a6]">Ends in</span>
                <div className="flex items-center gap-1.5 font-mono text-[16px] font-medium tabular-nums">
                  <span className="bg-[#232325] border border-[#ededed]/10 px-2.5 py-1.5 rounded-md">{timeLeft.hours}</span>
                  <span className="text-[#85858b]">:</span>
                  <span className="bg-[#232325] border border-[#ededed]/10 px-2.5 py-1.5 rounded-md">{timeLeft.minutes}</span>
                  <span className="text-[#85858b]">:</span>
                  <span className="bg-[#232325] border border-[#ededed]/10 px-2.5 py-1.5 rounded-md text-[#dc2626]">{timeLeft.seconds}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {flashSaleProducts.map((product) => (
                <HomeProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. CUSTOM PC BUILDER SHOWCASE */}
      <section className="py-14 bg-[#fafafa]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-[#171717]/8 rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-xl space-y-4">
              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#525252]">
                <Cpu className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
                <span>Custom PC configurator</span>
              </div>
              <h2 className="text-[28px] sm:text-[34px] font-medium tracking-tight text-[#171717] leading-[1.15]">
                Configure a custom Intel or AMD rig with live compatibility checks
              </h2>
              <p className="text-[15px] text-[#525252] leading-relaxed">
                Pick your processor first and our builder filters compatible motherboards, DDR4/DDR5 memory, graphics cards, and power supplies automatically.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/custom-pc/builder?platform=intel"
                  className="bg-[#171717] hover:bg-[#262626] text-white px-5 h-10 rounded-lg font-medium text-[14px] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Configure Intel build</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
                <Link
                  to="/custom-pc/builder?platform=amd"
                  className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 h-10 rounded-lg font-medium text-[14px] inline-flex items-center gap-2 transition-colors"
                >
                  <span>Configure AMD build</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              </div>
            </div>

            <div className="w-full max-w-sm aspect-[4/3] bg-[#fafafa] border border-[#171717]/8 rounded-xl p-4 flex items-center justify-center overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80"
                alt="Custom PC Build"
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. BEST SELLERS */}
      {bestSellers.length > 0 && (
        <section className="py-12 bg-[#fafafa] border-t border-[#171717]/8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-baseline mb-6">
              <h2 className="text-[24px] font-medium tracking-tight text-[#171717]">Best sellers</h2>
              <Link
                to="/products"
                className="text-[14px] font-medium text-[#dc2626] hover:text-[#b91c1c] inline-flex items-center gap-1"
              >
                <span>View all</span>
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {bestSellers.map((product) => (
                <HomeProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. NEW ARRIVALS */}
      {newArrivals.length > 0 && (
        <section className="py-12 bg-white border-t border-[#171717]/8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-baseline mb-6">
              <h2 className="text-[24px] font-medium tracking-tight text-[#171717]">New arrivals</h2>
              <Link
                to="/products"
                className="text-[14px] font-medium text-[#dc2626] hover:text-[#b91c1c] inline-flex items-center gap-1"
              >
                <span>View all</span>
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {newArrivals.map((product) => (
                <HomeProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. PROMOTIONAL CARDS */}
      {settings.promoCards && (
        <section className="py-12 bg-white border-t border-[#171717]/8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[settings.promoCards.card1, settings.promoCards.card2].map((card, i) => (
                <Link
                  key={i}
                  to={card.link || '#'}
                  className="group rounded-2xl bg-[#19191b] border border-[#ededed]/10 hover:border-[#ededed]/20 p-8 sm:p-10 flex flex-col justify-between min-h-[220px] transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[13px] text-[#a1a1a6] mb-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                      <span>{card.subtitle}</span>
                    </div>
                    <h3 className="text-[24px] sm:text-[28px] font-medium text-[#ededed] leading-snug max-w-md">
                      {card.title}
                    </h3>
                  </div>
                  <div className="pt-6">
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#ededed] group-hover:text-[#dc2626] transition-colors">
                      <span>Explore</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. ABOUT & WORKSHOP CAPABILITIES */}
      <section className="py-16 bg-[#fafafa] border-t border-[#171717]/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#525252]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                <span>About Tech Beast</span>
              </div>
              <h2 className="text-[28px] sm:text-[36px] font-medium tracking-tight text-[#171717] leading-[1.15]">
                Hardware sales and repair engineering under one roof in Hubli
              </h2>
              <p className="text-[15px] text-[#525252] leading-relaxed max-w-2xl">
                Since 2018, Tech Beast has supplied students, gamers, creators, and local offices with new and tested refurbished laptops, custom-built desktops, genuine components, and board-level repair services.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white p-6 border border-[#171717]/10 space-y-4">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#171717]/8">
                  <div>
                    <div className="text-[16px] font-semibold text-[#171717]">Tech Beast Hubli</div>
                    <div className="text-[13px] text-[#525252] mt-0.5">Sales, Custom Builds & Repair Lab</div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#16a34a]/10 text-[#16a34a] text-[12px] font-medium shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                    Open Mon–Sat
                  </span>
                </div>

                <div className="space-y-3 text-[13px]">
                  <div className="flex items-start gap-2.5 text-[#525252]">
                    <MapPin className="w-4 h-4 text-[#737373] shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>Ground Floor, Shinde Complex, No. 183 C Block, Hubballi, Karnataka</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[#525252]">
                    <Clock className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                    <span className="tabular-nums">11:00 AM – 8:00 PM (Mon – Sat)</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <a
                    href="https://maps.google.com/?q=Tech+Beast+Shinde+Complex+Hubli"
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-w-[140px] h-10 px-4 rounded-lg bg-[#171717] hover:bg-[#262626] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Get directions</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                  <Link
                    to="/services"
                    className="flex-1 min-w-[140px] h-10 px-4 rounded-lg bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 text-[#171717] border border-[#171717]/10 text-[13px] font-medium inline-flex items-center justify-center transition-colors"
                  >
                    Book a repair
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Monitor, title: 'New & refurbished systems', desc: 'Tested laptops and desktops from Asus, Dell, HP, Lenovo, MSI, and Acer.' },
              { icon: Cpu, title: 'Custom PC builds', desc: 'Gaming rigs and workstations assembled, cable-managed, and stress-tested.' },
              { icon: ShieldCheck, title: 'Warranty-backed hardware', desc: 'Clear invoice documentation and store-backed support on every system.' },
              { icon: Zap, title: 'Diagnostics & upgrades', desc: 'NVMe SSD, RAM upgrades, thermal repasting, and motherboard-level repairs.' },
              { icon: Keyboard, title: 'Genuine peripherals', desc: 'Monitors, mechanical keyboards, mice, and power backups from verified distributors.' },
              { icon: Headphones, title: 'Direct local support', desc: 'Walk-in assistance in Hubli with clear repair status tracking.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-6 rounded-xl bg-white border border-[#171717]/8">
                  <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] flex items-center justify-center text-[#171717] mb-4">
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-[15px] font-medium text-[#171717] mb-1.5">{item.title}</h3>
                  <p className="text-[14px] text-[#525252] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. WORKSHOP REELS */}
      <section className="py-16 bg-white border-t border-[#171717]/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
            <div>
              <h2 className="text-[24px] font-medium tracking-tight text-[#171717]">From the workshop</h2>
              <p className="text-[14px] text-[#525252] mt-1">Recent builds, upgrades, and board repairs.</p>
            </div>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-medium text-[#171717] hover:text-[#dc2626] bg-[#f4f4f5] px-4 h-9 rounded-lg inline-flex items-center gap-1.5 border border-[#171717]/8 transition-colors"
            >
              <span>@TechBeast</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {[
              { id: 1, link: 'https://www.instagram.com/reel/Dbk_Y3bTVj7/' },
              { id: 2, link: 'https://www.instagram.com/p/Da7xYwxhWYA/' },
              { id: 3, link: 'https://www.instagram.com/p/DamNpeORcUY/' },
              { id: 4, link: 'https://www.instagram.com/p/DYFIAfopI1e/' },
            ].map((video) => {
              let embedUrl = video.link;
              if (embedUrl.includes('?')) embedUrl = embedUrl.split('?')[0];
              if (!embedUrl.endsWith('/')) embedUrl += '/';
              embedUrl += 'embed/?hidecaption=true';

              return (
                <div key={video.id} className="relative aspect-[4/5] bg-[#141415] rounded-xl overflow-hidden border border-[#171717]/8">
                  <iframe
                    src={embedUrl}
                    className="absolute left-0 w-full h-[calc(100%+220px)] -top-[58px]"
                    frameBorder="0"
                    scrolling="no"
                    allowTransparency={true}
                    allow="encrypted-media"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. CUSTOMER REVIEWS */}
      <section className="py-16 bg-[#fafafa] border-t border-[#171717]/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
            <div>
              <h2 className="text-[24px] font-medium tracking-tight text-[#171717]">Customer reviews</h2>
              <p className="text-[14px] text-[#525252] mt-1">Verified feedback from Hubli buyers and repair clients.</p>
            </div>
            <div className="flex items-center gap-2 text-[14px] font-medium text-[#171717]">
              <div className="flex text-[#d97706]">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-4 h-4" fill="currentColor" strokeWidth={1.5} />
                ))}
              </div>
              <span className="font-mono tabular-nums">4.9 / 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                name: 'Akshatha H.',
                role: 'Student',
                review:
                  'I had a wonderful experience buying my new laptop here. The team took the time to understand what I needed, answered all my questions patiently, and guided me to the right choice without any sales pressure.',
                avatar: 'A',
              },
              {
                name: 'Ramjan Hulakoti',
                role: 'Student',
                review:
                  'Great shop for laptops, desktops, and accessories. Purchased a laptop in very neat condition at a fair price with helpful guidance from the staff.',
                avatar: 'R',
              },
              {
                name: 'Esther Dandagi',
                role: 'Student',
                review:
                  'Bought my laptop here and had it upgraded as well. All my data was transferred safely and the work was completed on time.',
                avatar: 'E',
              },
            ].map((review, idx) => (
              <div key={idx} className="bg-white border border-[#171717]/8 p-6 rounded-xl flex flex-col h-full">
                <div className="flex text-[#d97706] mb-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-4 h-4" fill="currentColor" strokeWidth={1.5} />
                  ))}
                </div>
                <p className="text-[#525252] mb-6 leading-relaxed text-[14px] flex-1">
                  "{review.review}"
                </p>
                <div className="flex items-center gap-3 pt-4 border-t border-[#171717]/6 mt-auto">
                  <div className="w-9 h-9 bg-[#171717] text-white rounded-lg flex items-center justify-center font-medium text-[14px] shrink-0">
                    {review.avatar}
                  </div>
                  <div>
                    <div className="text-[14px] font-medium text-[#171717]">{review.name}</div>
                    <div className="text-[12px] text-[#737373]">{review.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
