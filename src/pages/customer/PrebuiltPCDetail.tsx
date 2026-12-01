import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Cpu, 
  MessageCircle, 
  ShoppingCart, 
  Sparkles, 
  ArrowLeft,
  Gift,
  Building2,
  Check,
  Maximize2
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { trackProductView } from '../../utils/activityTracker';
import SEO from '../../components/ui/SEO';
import ProductImageLightbox from '../../components/customer/ProductImageLightbox';

interface UpgradeOption {
  id: string;
  name: string;
  price: number;
}

export default function PrebuiltPCDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const { user } = useAuth();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mainImage, setMainImage] = useState<string>('');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Sourced Inventory for Upgrades
  const [ramUpgrades, setRamUpgrades] = useState<UpgradeOption[]>([]);
  const [coolerUpgrades, setCoolerUpgrades] = useState<UpgradeOption[]>([]);
  const [primarySsdUpgrades, setPrimarySsdUpgrades] = useState<UpgradeOption[]>([]);
  const [secStorageUpgrades, setSecStorageUpgrades] = useState<UpgradeOption[]>([]);
  const [osOptions, setOsOptions] = useState<UpgradeOption[]>([]);

  // Selected Upgrade States
  const [selectedRam, setSelectedRam] = useState<UpgradeOption>({ id: 'base-ram', name: 'Keep Base RAM (Included)', price: 0 });
  const [selectedCooler, setSelectedCooler] = useState<UpgradeOption>({ id: 'base-cooler', name: 'Keep Base Cooler (Included)', price: 0 });
  const [selectedPrimarySsd, setSelectedPrimarySsd] = useState<UpgradeOption>({ id: 'base-ssd', name: 'Keep Base Storage (Included)', price: 0 });
  const [selectedSecStorage, setSelectedSecStorage] = useState<UpgradeOption>({ id: 'none-sec', name: 'No Secondary Storage (Included)', price: 0 });
  const [selectedOS, setSelectedOS] = useState<UpgradeOption>({ id: 'base-os', name: 'Windows 11 Professional 64 Bit (Activated)', price: 0 });

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchPrebuilt = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        let data: any = null;

        // 1. Check settings prebuilts
        try {
          const settingsSnap = await getDoc(doc(db, 'settings', 'prebuilts'));
          if (settingsSnap.exists() && settingsSnap.data().items && settingsSnap.data().items[id]) {
            data = settingsSnap.data().items[id];
          }
        } catch (e) {
          console.warn("Settings prebuilts fetch error:", e);
        }

        // 2. Check prebuilts collection
        if (!data) {
          try {
            const prebuiltSnap = await getDoc(doc(db, "prebuilts", id));
            if (prebuiltSnap.exists()) {
              data = prebuiltSnap.data();
            }
          } catch (e) {}
        }

        // 3. Check products collection
        if (!data) {
          try {
            const docSnap = await getDoc(doc(db, "products", id));
            if (docSnap.exists()) {
              data = docSnap.data();
            }
          } catch (e) {}
        }

        // 4. Check prebuilt-pcs collection
        if (!data) {
          try {
            const pcsSnap = await getDoc(doc(db, "prebuilt-pcs", id));
            if (pcsSnap.exists()) {
              data = pcsSnap.data();
            }
          } catch (e) {}
        }

        if (data && data.status !== 'Offline') {
          const loadedProduct = {
            id: id,
            title: data.title || data.name || 'Prebuilt Gaming Desktop',
            price: Number(data.price || 0),
            oldPrice: Number(data.oldPrice || 0),
            status: data.status || 'In Stock',
            imageUrl: data.imageUrl || (data.imageUrls && data.imageUrls[0]) || 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80',
            imageUrls: data.imageUrls || (data.imageUrl ? [data.imageUrl] : []),
            cabinet: data.cabinet || data.cabinetFormFactor || 'Ant Esports ARGB Gaming Cabinet',
            processor: data.processor || data.processorModel || 'High Performance Gaming CPU',
            motherboard: data.motherboard || 'Gaming WiFi Motherboard',
            gpu: data.gpu || data.graphics || 'Dedicated Gaming GPU',
            psu: data.psu || '80+ Gold Power Supply',
            ram: data.ram || 'High Speed DDR5 Memory',
            cooler: data.cooler || 'Liquid CPU Cooler',
            primarySsd: data.primarySsd || data.storage || 'Gen4 NVMe M.2 SSD',
            secStorage: data.secStorage || 'No Secondary Storage',
            os: data.os || 'Windows 11 Professional 64 Bit',
            monitor: data.monitor || '',
            keyboard: data.keyboard || '',
            mouse: data.mouse || '',
            freeGiftTitle: data.freeGiftTitle || 'Premium Warranty Package (Worth ₹9,999) - FREE',
            freeGiftSubtext: data.freeGiftSubtext || 'Includes expert troubleshooting and free pick-up & drop.',
            freeGifts: data.freeGifts || '',
            ramUpgrades: data.ramUpgrades || [],
            coolerUpgrades: data.coolerUpgrades || [],
            ssdUpgrades: data.ssdUpgrades || [],
            secStorageUpgrades: data.secStorageUpgrades || []
          };
          setProduct(loadedProduct);
          setMainImage(loadedProduct.imageUrl);
          setRamUpgrades(data.ramUpgrades || []);
          setCoolerUpgrades(data.coolerUpgrades || []);
          setPrimarySsdUpgrades(data.ssdUpgrades || []);
          setSecStorageUpgrades(data.secStorageUpgrades || []);

          // Track this Prebuilt Desktop view for customer inquiries & CRM lead follow-up
          trackProductView({
            id: loadedProduct.id,
            title: loadedProduct.title,
            category: 'Prebuilt PC',
            price: loadedProduct.price,
            oldPrice: loadedProduct.oldPrice,
            imageUrl: loadedProduct.imageUrl,
            condition: 'New',
            brand: 'Tech Beast Gaming'
          }, user);
        } else {
          setProduct(null);
        }
      } catch (err) {
        console.error("Error fetching prebuilt product:", err);
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPrebuilt();
  }, [id]);

  // Ensure prebuilt view is recorded for current user once product & user are resolved
  useEffect(() => {
    if (product && product.id) {
      trackProductView({
        id: product.id,
        title: product.title || 'Prebuilt Gaming Desktop',
        category: 'Prebuilt PC',
        price: product.price,
        oldPrice: product.oldPrice,
        imageUrl: product.imageUrl,
        condition: 'New',
        brand: 'Tech Beast Gaming'
      }, user);
    }
  }, [product?.id, user?.uid]);

  // Pricing
  const basePrice = product?.price || 98500;
  const upgradeTotal = selectedRam.price + selectedCooler.price + selectedPrimarySsd.price + selectedSecStorage.price + selectedOS.price;
  const finalTotalPrice = basePrice + upgradeTotal;

  // Add Upgraded Prebuilt to Cart
  const handleAddToCart = () => {
    if (!product) return;
    addToCart({
      id: `prebuilt-${product.id}-${Date.now()}`,
      title: `${product.title} (Custom Upgraded)`,
      price: finalTotalPrice,
      image: mainImage,
      quantity: 1
    });
  };

  // Get WhatsApp Quotation
  const handleWhatsAppQuote = () => {
    const storePhone = settings?.supportPhone || '+919535225266';
    const cleanPhone = storePhone.replace(/[^0-9]/g, '');

    const quoteMsg = [
      `*PREBUILT PC QUOTATION - TECH BEAST HUBLI*`,
      `*Desktop Model:* ${product?.title}`,
      ``,
      `*BASE CONFIGURATION:*`,
      `• *Cabinet:* ${product?.cabinet}`,
      `• *Processor:* ${product?.processor}`,
      `• *Motherboard:* ${product?.motherboard}`,
      `• *GPU:* ${product?.gpu}`,
      `• *PSU:* ${product?.psu}`,
      `• *RAM:* ${product?.ram}`,
      `• *Cooler:* ${product?.cooler}`,
      `• *Primary SSD:* ${product?.primarySsd}`,
      `• *OS:* ${product?.os}`,
      product?.monitor ? `• *Monitor:* ${product.monitor}` : null,
      product?.keyboard ? `• *Keyboard:* ${product.keyboard}` : null,
      product?.mouse ? `• *Mouse:* ${product.mouse}` : null,
      ``,
      `*CHOSEN UPGRADES:*`,
      selectedRam.price > 0 ? `• *RAM Upgrade:* ${selectedRam.name} (+₹${selectedRam.price.toLocaleString('en-IN')})` : '• *RAM:* Base Specification',
      selectedCooler.price > 0 ? `• *Cooler Upgrade:* ${selectedCooler.name} (+₹${selectedCooler.price.toLocaleString('en-IN')})` : '• *Cooler:* Base Specification',
      selectedPrimarySsd.price > 0 ? `• *Primary SSD Upgrade:* ${selectedPrimarySsd.name} (+₹${selectedPrimarySsd.price.toLocaleString('en-IN')})` : '• *Primary Storage:* Base Specification',
      selectedSecStorage.price > 0 ? `• *Secondary Storage:* ${selectedSecStorage.name} (+₹${selectedSecStorage.price.toLocaleString('en-IN')})` : '• *Secondary Storage:* None',
      selectedOS.price > 0 ? `• *OS:* ${selectedOS.name} (+₹${selectedOS.price.toLocaleString('en-IN')})` : '• *OS:* Windows 11 Professional Activated',
      ``,
      `*Base Price:* ₹${basePrice.toLocaleString('en-IN')}`,
      `*Upgrade Cost:* ₹${upgradeTotal.toLocaleString('en-IN')}`,
      `*Final Total Price:* ₹${finalTotalPrice.toLocaleString('en-IN')}`,
      ``,
      `Hi Tech Beast Hubli team! Please confirm availability for this Prebuilt Desktop and chosen upgrades.`
    ].filter(x => x !== null).join('\n');

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(quoteMsg)}`, '_blank');
  };

  if (loading) {
    return (
      <div className="bg-slate-50 min-h-screen py-12 px-4 flex items-center justify-center text-slate-600">
        Loading Prebuilt PC specifications...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-[#fafafa] min-h-screen py-16 px-4 flex flex-col items-center justify-center text-center space-y-4">
        <Cpu className="w-12 h-12 text-[#dc2626]" strokeWidth={1.5} />
        <h2 className="text-[22px] font-medium text-[#171717]">Prebuilt desktop not found</h2>
        <p className="text-[14px] text-[#525252] max-w-md">This prebuilt desktop was not found or has been removed.</p>
        <Link
          to="/prebuilt-pc"
          className="bg-[#171717] hover:bg-[#262626] text-white text-[13px] font-medium px-5 h-10 rounded-lg transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>View all prebuilt PCs</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#fafafa] text-[#171717] min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <SEO
        title={`${product?.title || 'Prebuilt PC'} - Tech Beast Hubli`}
        description="Review base specs and customize component upgrades for prebuilt gaming desktops."
      />

      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center justify-between border border-[#171717]/8 bg-white px-5 py-3.5 rounded-xl">
          <div className="text-[13px] text-[#737373] flex items-center gap-2">
            <Link to="/" className="hover:text-[#171717]">Home</Link>
            <span>/</span>
            <Link to="/prebuilt-pc" className="hover:text-[#171717]">Prebuilt PCs</Link>
            <span>/</span>
            <span className="text-[#171717] font-medium">{product?.title}</span>
          </div>

          <button
            onClick={() => navigate('/prebuilt-pc')}
            className="text-[#525252] hover:text-[#171717] flex items-center gap-1.5 text-[13px] font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back</span>
          </button>
        </div>

        {/* Section 1: Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Photo & Gifts */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white border border-[#171717]/8 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[420px] gap-5 relative">
              <div className="relative w-full aspect-square max-w-md flex items-center justify-center bg-[#fafafa] rounded-xl border border-[#171717]/6 p-4">
                {mainImage ? (
                  <>
                    <button
                      onClick={() => setIsLightboxOpen(true)}
                      title="View full screen"
                      aria-label="View full screen"
                      className="absolute top-3 right-3 bg-white hover:bg-[#f4f4f5] border border-[#171717]/10 rounded-lg p-2 text-[#525252] hover:text-[#171717] z-10 transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                    <img
                      src={mainImage}
                      alt={product?.title}
                      onClick={() => setIsLightboxOpen(true)}
                      className="w-full h-full object-contain cursor-zoom-in"
                    />
                  </>
                ) : (
                  <span className="text-[#737373] text-[14px]">No image available</span>
                )}
              </div>

              {product?.imageUrls && product.imageUrls.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1 w-full justify-center">
                  {product.imageUrls.map((url: string, index: number) => (
                    <button
                      type="button"
                      key={index}
                      onClick={() => setMainImage(url)}
                      className={`shrink-0 w-16 h-16 border ${
                        mainImage === url ? 'border-[#dc2626]' : 'border-[#171717]/10'
                      } rounded-lg flex items-center justify-center cursor-pointer hover:border-[#171717]/30 transition-colors bg-white overflow-hidden p-1.5`}
                    >
                      <img src={url} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#171717]/8 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="bg-[#f4f4f5] text-[#171717] p-2.5 rounded-lg shrink-0">
                  <Gift className="w-5 h-5 text-[#16a34a]" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-[14px] font-medium text-[#171717]">Included accessories</h4>
                  <p className="text-[13px] text-[#525252] mt-0.5">
                    {product?.freeGifts || 'USB Keyboard, Mouse, WiFi Receiver, Mousepad, USB Speaker'}
                  </p>
                </div>
              </div>
              <span className="bg-[#16a34a]/10 text-[#16a34a] px-2.5 py-1 rounded-md text-[12px] font-medium shrink-0">
                Included
              </span>
            </div>
          </div>

          {/* Right: Specs Breakdown */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white border border-[#171717]/8 rounded-2xl p-6 space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[12px] font-medium px-2.5 py-0.5 rounded ${
                    product?.status === 'Out of Stock'
                      ? 'bg-[#dc2626]/10 text-[#dc2626]'
                      : product?.status === 'Pre-Order'
                      ? 'bg-[#171717]/8 text-[#171717]'
                      : 'bg-[#16a34a]/10 text-[#16a34a]'
                  }`}
                >
                  {product?.status || 'In stock'}
                </span>
              </div>
              <h1 className="text-[24px] sm:text-[28px] font-medium tracking-tight text-[#171717]">
                {product?.title}
              </h1>
            </div>

            <div className="bg-white border border-[#171717]/8 rounded-2xl p-6 space-y-4">
              <h2 className="text-[16px] font-medium text-[#171717]">Base specifications</h2>

              <ul className="space-y-2.5 text-[13px] text-[#525252] divide-y divide-[#171717]/6">
                <li className="pt-2.5 first:pt-0">{product?.cabinet}</li>
                <li className="pt-2.5 font-medium text-[#171717]">{product?.processor}</li>
                <li className="pt-2.5">{product?.motherboard}</li>
                <li className="pt-2.5 font-medium text-[#dc2626]">{product?.gpu}</li>
                <li className="pt-2.5">{product?.psu}</li>
                <li className="pt-2.5">{product?.ram}</li>
                <li className="pt-2.5">{product?.cooler}</li>
                <li className="pt-2.5">{product?.primarySsd}</li>
                <li className="pt-2.5">{product?.secStorage}</li>
                <li className="pt-2.5">{product?.os}</li>
                {product?.monitor && <li className="pt-2.5">{product.monitor}</li>}
                {product?.keyboard && <li className="pt-2.5">{product.keyboard}</li>}
                {product?.mouse && <li className="pt-2.5">{product.mouse}</li>}
              </ul>
            </div>

            <div className="bg-white border border-[#171717]/8 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="bg-[#f4f4f5] text-[#171717] p-2.5 rounded-lg shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#171717]" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-[14px] font-medium text-[#171717]">
                    {product?.freeGiftTitle || '3-Year Store Warranty Package'}
                  </h4>
                  <p className="text-[13px] text-[#525252] mt-0.5">
                    {product?.freeGiftSubtext || 'Includes troubleshooting and Hubli store support.'}
                  </p>
                </div>
              </div>
              <span className="bg-[#f4f4f5] text-[#171717] px-2.5 py-1 rounded-md text-[12px] font-medium shrink-0">
                Included
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Upgrade Your Prebuilt */}
        <div className="bg-white border border-[#171717]/8 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-[22px] font-medium text-[#171717]">Customize components</h2>
            <p className="text-[14px] text-[#525252]">
              Upgrade memory, cooling, or storage before adding this system to your cart.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#171717] block">RAM</label>
              <select
                value={selectedRam.id}
                onChange={(e) => {
                  if (e.target.value === 'base-ram') {
                    setSelectedRam({ id: 'base-ram', name: 'Keep Base RAM (Included)', price: 0 });
                  } else {
                    const opt = ramUpgrades.find((r) => r.id === e.target.value);
                    if (opt) setSelectedRam(opt);
                    else setSelectedRam({ id: e.target.value, name: 'Upgrade to 32GB DDR5 RAM', price: 4500 });
                  }
                }}
                className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg h-10 px-3 text-[13px] text-[#171717] focus:outline-none focus:border-[#171717]/30"
              >
                <option value="base-ram">Keep Base RAM (Included)</option>
                {ramUpgrades.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} (+₹{r.price.toLocaleString('en-IN')})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#171717] block">CPU Cooler</label>
              <select
                value={selectedCooler.id}
                onChange={(e) => {
                  if (e.target.value === 'base-cooler') {
                    setSelectedCooler({ id: 'base-cooler', name: 'Keep Base Cooler (Included)', price: 0 });
                  } else {
                    const opt = coolerUpgrades.find((c) => c.id === e.target.value);
                    if (opt) setSelectedCooler(opt);
                  }
                }}
                className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg h-10 px-3 text-[13px] text-[#171717] focus:outline-none focus:border-[#171717]/30"
              >
                <option value="base-cooler">Keep Base Cooler (Included)</option>
                {coolerUpgrades.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} (+₹{c.price.toLocaleString('en-IN')})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#171717] block">Primary Storage</label>
              <select
                value={selectedPrimarySsd.id}
                onChange={(e) => {
                  if (e.target.value === 'base-ssd') {
                    setSelectedPrimarySsd({ id: 'base-ssd', name: 'Keep Base Storage (Included)', price: 0 });
                  } else {
                    const opt = primarySsdUpgrades.find((s) => s.id === e.target.value);
                    if (opt) setSelectedPrimarySsd(opt);
                  }
                }}
                className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg h-10 px-3 text-[13px] text-[#171717] focus:outline-none focus:border-[#171717]/30"
              >
                <option value="base-ssd">Keep Base Storage (Included)</option>
                {primarySsdUpgrades.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} (+₹{s.price.toLocaleString('en-IN')})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#171717] block">Secondary Storage</label>
              <select
                value={selectedSecStorage.id}
                onChange={(e) => {
                  if (e.target.value === 'none-sec') {
                    setSelectedSecStorage({ id: 'none-sec', name: 'No Secondary Storage (Included)', price: 0 });
                  } else {
                    const opt = secStorageUpgrades.find((s) => s.id === e.target.value);
                    if (opt) setSelectedSecStorage(opt);
                  }
                }}
                className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg h-10 px-3 text-[13px] text-[#171717] focus:outline-none focus:border-[#171717]/30"
              >
                <option value="none-sec">No Secondary Storage (Included)</option>
                {secStorageUpgrades.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} (+₹{s.price.toLocaleString('en-IN')})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[13px] font-medium text-[#171717] block">Operating System</label>
              <select
                value={selectedOS.id}
                onChange={(e) => setSelectedOS({ id: e.target.value, name: e.target.options[e.target.selectedIndex].text, price: 0 })}
                className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg h-10 px-3 text-[13px] text-[#171717] focus:outline-none focus:border-[#171717]/30"
              >
                <option value="win-11-pro">Windows 11 Professional 64 Bit (Activated) - Included</option>
                <option value="win-11-home">Windows 11 Home (Activated) - Included</option>
              </select>
            </div>
          </div>

          <div className="pt-5 border-t border-[#171717]/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#fafafa] p-5 rounded-xl border border-[#171717]/8">
            <div>
              <span className="text-[12px] text-[#737373] block">Total configuration price</span>
              <div className="flex items-baseline gap-3 mt-0.5">
                <span className="text-[28px] font-mono font-semibold text-[#171717] tabular-nums">
                  ₹{finalTotalPrice.toLocaleString('en-IN')}
                </span>
                {upgradeTotal > 0 && (
                  <span className="text-[12px] font-mono text-[#525252] bg-[#f4f4f5] px-2 py-0.5 rounded tabular-nums">
                    +₹{upgradeTotal.toLocaleString('en-IN')} upgrades
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleWhatsAppQuote}
                className="w-full sm:w-auto bg-[#16a34a] hover:bg-[#15803d] text-white h-11 px-5 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                <span>{product?.status === 'Out of Stock' ? 'Inquire on WhatsApp' : 'WhatsApp quote'}</span>
              </button>

              {product?.status === 'Out of Stock' ? (
                <button
                  disabled
                  className="w-full sm:w-auto bg-[#f4f4f5] text-[#737373] h-11 px-5 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2 cursor-not-allowed border border-[#171717]/10"
                >
                  <ShoppingCart className="w-4 h-4" strokeWidth={1.5} />
                  <span>Out of stock</span>
                </button>
              ) : (
                <button
                  onClick={handleAddToCart}
                  className="w-full sm:w-auto bg-[#dc2626] hover:bg-[#b91c1c] text-white h-11 px-5 rounded-lg font-medium text-[14px] flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" strokeWidth={1.5} />
                  <span>Add to cart</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ProductImageLightbox
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={product?.imageUrls && product.imageUrls.length > 0 ? product.imageUrls : mainImage ? [mainImage] : []}
        initialIndex={product?.imageUrls?.indexOf(mainImage) >= 0 ? product.imageUrls.indexOf(mainImage) : 0}
        productTitle={product?.title || 'Prebuilt PC'}
        onIndexChange={(newIndex) => {
          if (product?.imageUrls?.[newIndex]) {
            setMainImage(product.imageUrls[newIndex]);
          }
        }}
      />
    </div>
  );
}
