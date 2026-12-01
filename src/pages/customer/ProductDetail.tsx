import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, Share2, Check, ShieldCheck, Truck, RotateCcw, Cpu, HardDrive, Monitor, Battery, Gift, Star, Maximize2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { doc, getDoc, collection, getDocs, addDoc, query, orderBy, updateDoc, increment, setDoc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { trackProductView } from '../../utils/activityTracker';
import WarrantyModal from '../../components/WarrantyModal';
import ProductImageLightbox from '../../components/customer/ProductImageLightbox';
import { DetailSkeleton } from '../../components/ui/Skeleton';
import SEO from '../../components/ui/SEO';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('specs');
  const { user } = useAuth();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { settings, loading: settingsLoading } = useSettings();

  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [mainImageIndex, setMainImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isWarrantyModalOpen, setIsWarrantyModalOpen] = useState(false);
  const [accessoryImages, setAccessoryImages] = useState<Record<string, string>>({});
  const [selectedAccessoryImage, setSelectedAccessoryImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProduct = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, "products", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const productData = docSnap.data();

          if (productData.status === 'Offline') {
            setProduct(null);
            setLoading(false);
            return;
          }

          // Track this product view for customer inquiries & CRM lead follow-up
          trackProductView({
            id: docSnap.id,
            title: productData.title || '',
            category: productData.category || 'General',
            price: Number(productData.price || 0),
            oldPrice: productData.oldPrice ? Number(productData.oldPrice) : undefined,
            imageUrl: productData.imageUrls?.[0] || productData.imageUrl || '',
            condition: productData.condition || '',
            brand: productData.brand || '',
            sku: productData.sku || '',
            modelNumber: productData.modelNumber || ''
          }, user);

          const currentViews = productData.views || 0;

          const viewedProducts = JSON.parse(localStorage.getItem('viewedProducts') || '[]');

          if (!viewedProducts.includes(id)) {
            // First time viewing for this user
            setProduct({ id: docSnap.id, ...productData, views: currentViews + 1 });

            // Save to localStorage
            viewedProducts.push(id);
            localStorage.setItem('viewedProducts', JSON.stringify(viewedProducts));

            // Update in Firestore
            updateDoc(docRef, {
              views: increment(1)
            }).catch(e => console.error("Error updating views:", e));
          } else {
            // Already viewed by this user
            setProduct({ id: docSnap.id, ...productData, views: currentViews });
          }

        } else {
          console.error("No such product!");
        }
      } catch (error) {
        console.error("Error fetching product:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchReviews = async () => {
      if (!id) return;
      try {
        const revQuery = query(collection(db, "products", id, "reviews"), orderBy("createdAt", "desc"));
        const revSnap = await getDocs(revQuery);
        setReviews(revSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

        // Fetch inventory for accessory images
        try {
          const invRef = collection(db, 'inventory');
          const invSnap = await getDocs(invRef);
          const images: Record<string, string> = {};
          invSnap.docs.forEach(d => {
            const data = d.data();
            if (data.name && data.imageUrls && data.imageUrls.length > 0) {
              images[data.name] = data.imageUrls[0];
            }
          });
          setAccessoryImages(images);
        } catch (err) {
          console.error("Error fetching accessory images", err);
        }
      } catch (e) {
        console.error("Error fetching reviews", e);
      }
    };

    fetchProduct();
    fetchReviews();
  }, [id]);

  // Ensure product view is recorded for current user once product & user are resolved
  useEffect(() => {
    if (product && product.id) {
      trackProductView({
        id: product.id,
        title: product.title || '',
        category: product.category || 'General',
        price: Number(product.price || 0),
        oldPrice: product.oldPrice ? Number(product.oldPrice) : undefined,
        imageUrl: product.imageUrls?.[0] || product.imageUrl || '',
        condition: product.condition || '',
        brand: product.brand || '',
        sku: product.sku || '',
        modelNumber: product.modelNumber || ''
      }, user);
    }
  }, [product?.id, user?.uid]);

  if (loading || settingsLoading) {
    return <DetailSkeleton />;
  }

  if (!product) {
    return <div className="bg-white min-h-screen flex flex-col items-center justify-center text-slate-900">
      <h2 className="text-2xl font-bold mb-4">Product not found</h2>
      <Link to="/products" className="text-blue-600 hover:underline">Back to products</Link>
    </div>;
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !reviewForm.name || !reviewForm.comment) return;
    setSubmittingReview(true);
    try {
      const newReview = { ...reviewForm, createdAt: new Date().toISOString() };
      const docId = `${createSlug(reviewForm.name)}-${generateShortId()}`;
      await setDoc(doc(db, "products", id, "reviews", docId), newReview);
      setReviews([{ id: docId, ...newReview }, ...reviews]);
      setReviewForm({ name: '', rating: 5, comment: '' });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const isDiscounted = product.oldPrice && product.oldPrice > product.price;
  const discountAmount = isDiscounted ? (product.oldPrice - product.price) : 0;
  const discountPercent = isDiscounted ? Math.round((discountAmount / product.oldPrice) * 100) : 0;

  const isDesktop = product.category === 'Desktops' || product.category === 'Prebuilt PC' || product.category === 'Pre-built PC' || product.category === 'Components';
  const isFullSystem = product.category === 'Laptops' || product.category === 'New Laptops' || product.category === 'Used Laptops' || product.category === 'Desktops' || product.category === 'Prebuilt PC' || product.category === 'Pre-built PC' || (isDesktop && product.componentType === 'Assembled PC');
  const isRAM = isDesktop && product.componentType === 'RAM';
  const isProcessor = isDesktop && product.componentType === 'Processor';
  const isStorage = isDesktop && product.componentType === 'Storage (SSD/HDD)';
  const isGraphics = isDesktop && product.componentType === 'Graphics Card';
  const isCabinet = isDesktop && product.componentType === 'Cabinet';
  const isMotherboard = isDesktop && product.componentType === 'Motherboard';
  const isPowerSupply = isDesktop && product.componentType === 'Power Supply';

  const specs: Record<string, string> = {
    'Brand': product.brand || (product.title ? product.title.split(' ')[0] : 'Unknown'),
    'Model Number': product.modelNumber || 'Not Specified',
  };

  if (product.brandWarranty) {
    specs['Brand Warranty'] = product.brandWarranty;
  }

  if (isFullSystem || isProcessor) {
    specs['Processor'] = [product.processor, product.processorGen !== 'N/A' ? product.processorGen : '', product.processorModel].filter(Boolean).join(' ') || 'Not Specified';
  }
  if (isFullSystem || isRAM) {
    specs['Memory (RAM)'] = [product.ram, product.ramType, product.ramFreq].filter(Boolean).join(' ') || 'Not Specified';
  }
  if (isFullSystem) {
    specs['Storage'] = [product.storage, product.storageType].filter(Boolean).join(' ') || 'Not Specified';
    specs['Graphics (GPU)'] = product.graphics || 'Not Specified';
    specs['Display'] = product.displayType || 'Not Specified';
    specs['Operating System'] = product.os || 'Not Specified';
  }
  if (isStorage) {
    specs['Storage Capacity'] = product.storage || 'Not Specified';
    specs['Storage Type'] = product.storageType || 'Not Specified';
  }
  if (isGraphics) {
    specs['Graphics (GPU)'] = product.graphics || 'Not Specified';
  }
  if (isCabinet) {
    specs['Form Factor'] = product.cabinetFormFactor || 'Not Specified';
    specs['Included Fans'] = product.cabinetFans || 'Not Specified';
  }
  if (isMotherboard) {
    specs['CPU Socket'] = product.motherboardSocket || 'Not Specified';
    specs['Form Factor'] = product.motherboardFormFactor || 'Not Specified';
  }
  if (isPowerSupply) {
    specs['Wattage'] = product.powerSupplyWattage || 'Not Specified';
    specs['Efficiency Rating'] = product.powerSupplyRating || 'Not Specified';
  }

  const isProductInStock = product && (product.status === 'In Stock' || (!product.status && Number(product.stock) > 0)) && product.status !== 'Out of Stock' && Number(product.stock) > 0;

  const productSchema = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.title,
    "image": product.imageUrls && product.imageUrls.length > 0 ? product.imageUrls : ["https://www.techbeasthubli.in/logo.png"],
    "description": product.description || `Buy ${product.title} at Tech Beast Hubli. Best second hand laptop store in Hubli.`,
    "sku": product.sku || product.id,
    "mpn": product.modelNumber || undefined,
    "brand": {
      "@type": "Brand",
      "name": product.brand || "Unknown"
    },
    "offers": {
      "@type": "Offer",
      "url": `https://www.techbeasthubli.in/products/${product.id}`,
      "priceCurrency": "INR",
      "price": product.price,
      "priceValidUntil": new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
      "itemCondition": product.condition === 'New' ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
      "availability": isProductInStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "Organization",
        "name": "Tech Beast Hubli"
      }
    },
    "aggregateRating": reviews.length > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1),
      "reviewCount": reviews.length
    } : undefined
  };

  const handleBuyNow = () => {
    if (!product || !isProductInStock) return;
    addToCart({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      quantity: quantity,
      image: product.imageUrls?.[0],
      stock: product.stock
    });
    navigate('/checkout');
  };

  const getCategoryDetails = () => {
    const cat = (product.category || '').toLowerCase();
    const cond = (product.condition || '').toLowerCase();

    // If Used Laptops
    if (cat === 'used laptops' || (cat.includes('laptop') && (cond.includes('used') || cond.includes('second') || cond.includes('refurbished')))) {
      return {
        label: 'Used Laptops',
        link: '/products?category=Laptops&condition=Used'
      };
    }

    // If New Laptops
    if (cat === 'new laptops' || (cat.includes('laptop') && (cond === 'new' || !cond))) {
      return {
        label: 'New Laptops',
        link: '/products?category=Laptops&condition=New'
      };
    }

    // If Prebuilt PC
    if (cat === 'prebuilt pc' || cat === 'pre-built pc' || product.isPrebuilt) {
      return {
        label: 'Prebuilt PC',
        link: '/prebuilt-pc'
      };
    }

    // If Desktops
    if (cat === 'desktops' || cat === 'desktop') {
      return {
        label: 'Desktops',
        link: '/products?category=Desktops'
      };
    }

    // If Components
    if (cat === 'components' || cat === 'component' || cat === 'desktop parts') {
      return {
        label: 'Components',
        link: '/products?category=Components'
      };
    }

    // If Accessories
    if (cat === 'accessories' || cat === 'accessory') {
      return {
        label: 'Accessories',
        link: '/products?category=Accessories'
      };
    }

    // If Spare Parts
    if (cat === 'spare parts') {
      return {
        label: 'Spare Parts',
        link: '/products?category=Spare%20Parts'
      };
    }

    // Fallback
    return {
      label: product.category || 'Products',
      link: product.category ? `/products?category=${encodeURIComponent(product.category)}` : '/products'
    };
  };

  const { label: categoryLabel, link: categoryLink } = getCategoryDetails();

  return (
    <div className="bg-[#fafafa] min-h-screen text-[#171717] font-sans pb-20">
      <SEO
        title={`${product.title} - Tech Beast Hubli`}
        description={product.description ? product.description.substring(0, 155) : `Buy ${product.title} at Tech Beast Hubli`}
        schema={productSchema}
        ogImage={product.imageUrls && product.imageUrls.length > 0 ? product.imageUrls[0] : undefined}
      />

      {/* Breadcrumb */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 text-[13px] text-[#737373] flex items-center gap-2">
        <Link to="/" className="hover:text-[#171717] transition-colors">Home</Link>
        <span>/</span>
        <Link to={categoryLink} className="hover:text-[#171717] transition-colors">{categoryLabel}</Link>
        <span>/</span>
        <span className="text-[#171717] font-medium line-clamp-1">{product.title}</span>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="flex flex-col lg:grid lg:grid-cols-[1fr_440px] gap-6 items-start">
          {/* 1. Image Gallery Card */}
          <div className="order-1 lg:col-start-1 lg:row-start-1 bg-white rounded-2xl border border-[#171717]/8 p-5 sm:p-6 relative w-full">
            {isDiscounted && (
              <div className="absolute top-6 left-6 bg-[#dc2626] text-white text-[12px] font-mono font-medium px-2.5 py-0.5 rounded z-10">
                Sale
              </div>
            )}

            <div className="w-full aspect-[4/3] sm:aspect-video bg-[#fafafa] rounded-xl flex items-center justify-center relative mb-4 overflow-hidden border border-[#171717]/6">
              <button
                onClick={() => setIsLightboxOpen(true)}
                title="View full screen"
                aria-label="View full screen"
                className="absolute top-3 right-3 bg-white hover:bg-[#f4f4f5] border border-[#171717]/10 rounded-lg p-2 text-[#525252] hover:text-[#171717] z-10 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
              </button>

              {product.imageUrls && product.imageUrls.length > 0 ? (
                <img
                  src={product.imageUrls[mainImageIndex]}
                  alt={product.title}
                  onClick={() => setIsLightboxOpen(true)}
                  className="w-full h-full object-contain p-6 cursor-zoom-in"
                />
              ) : (
                <div className="w-4/5 h-4/5 flex flex-col items-center justify-center text-[#737373]">
                  <Monitor className="w-12 h-12 text-[#171717]/15 mb-2" strokeWidth={1.5} />
                  <span className="text-[13px]">No image available</span>
                </div>
              )}
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.imageUrls && product.imageUrls.length > 0 && product.imageUrls.map((url: string, index: number) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => setMainImageIndex(index)}
                  className={`shrink-0 w-18 sm:w-20 aspect-square border ${
                    mainImageIndex === index ? 'border-[#dc2626]' : 'border-[#171717]/10'
                  } rounded-lg flex items-center justify-center cursor-pointer hover:border-[#171717]/30 transition-colors bg-white overflow-hidden p-1.5`}
                >
                  <img src={url} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          </div>

          {/* 3. Information Tabs Card */}
          <div className="order-3 lg:col-start-1 lg:row-start-2 bg-white rounded-2xl border border-[#171717]/8 overflow-hidden w-full">
            <div className="flex border-b border-[#171717]/8 px-6 bg-[#fafafa]">
              <nav className="flex space-x-8 overflow-x-auto">
                <button
                  onClick={() => setActiveTab('specs')}
                  className={`py-4 text-[14px] font-medium transition-colors border-b-2 whitespace-nowrap ${
                    activeTab === 'specs'
                      ? 'border-[#dc2626] text-[#171717]'
                      : 'border-transparent text-[#737373] hover:text-[#171717]'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('shipping')}
                  className={`py-4 text-[14px] font-medium transition-colors border-b-2 whitespace-nowrap ${
                    activeTab === 'shipping'
                      ? 'border-[#dc2626] text-[#171717]'
                      : 'border-transparent text-[#737373] hover:text-[#171717]'
                  }`}
                >
                  Specs & Shipping
                </button>

                <button
                  onClick={() => setActiveTab('faqs')}
                  className={`py-4 text-[14px] font-medium transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
                    activeTab === 'faqs'
                      ? 'border-[#dc2626] text-[#171717]'
                      : 'border-transparent text-[#737373] hover:text-[#171717]'
                  }`}
                >
                  <span>Q&A</span>
                  <span className="bg-[#f4f4f5] text-[#525252] px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums">4</span>
                </button>
              </nav>
            </div>

            <div className="p-6 sm:p-8">
              {activeTab === 'specs' && (
                <div className="prose prose-sm prose-slate max-w-none text-slate-600 text-[13px] leading-relaxed">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-widest mb-4">Product Details</h4>
                  <ul className="list-disc pl-4 space-y-2 marker:text-slate-300">
                    <li>Premium Build Quality</li>
                    <li>High Performance Components</li>
                    <li>Tested by TechBeast Certified Technicians</li>
                    <li>Secure Packaging & Dispatch</li>
                  </ul>

                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-widest mt-8 mb-4">Specifications</h4>
                  <div className="flex flex-col gap-1.5">
                    {Object.entries(specs).map(([key, value]) => (
                      value !== 'Not Specified' && (
                        <div key={key} className="flex border-b border-slate-50 pb-1">
                          <div className="w-[140px] text-xs font-semibold text-slate-500">{key}</div>
                          <div className="flex-1 text-xs text-slate-800">{value}</div>
                        </div>
                      )
                    ))}
                  </div>

                  {product.rawSpecifications && (
                    <div className="mt-8">
                      <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
                        {product.rawSpecifications.split('\n').filter(line => line.trim()).map((line: string, idx: number) => {
                          const isEven = idx % 2 === 0;
                          const formattedLine = line.trim().replace(/^-/, '').trim();

                          if (formattedLine.includes(':')) {
                            const [key, ...rest] = formattedLine.split(':');
                            const value = rest.join(':').trim();

                            return (
                              <div key={idx} className={`flex flex-col sm:flex-row px-5 py-3.5 ${isEven ? 'bg-[#f8f9fa]' : 'bg-white'}`}>
                                <div className="w-full sm:w-[200px] shrink-0 text-[13px] font-semibold text-slate-600">{key.trim()}</div>
                                <div className="w-full sm:flex-1 text-[13px] text-slate-800 mt-1 sm:mt-0">{value}</div>
                              </div>
                            );
                          }

                          return (
                            <div key={idx} className={`px-5 py-3.5 ${isEven ? 'bg-[#f8f9fa]' : 'bg-white'}`}>
                              <div className="text-[13px] font-bold text-slate-800 uppercase tracking-widest">{formattedLine}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'shipping' && (
                <div className="prose prose-sm text-slate-600 text-[13px] leading-relaxed">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-widest mb-4">In-Store Pickup</h4>
                  <p className="mb-6">Available immediately during store hours for items in stock. Reserve online and pay at the store.</p>

                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-widest mb-4">Return Policy</h4>
                  <p>Used items come with a 7-day return window if the device is defective. The item must be returned in the exact condition it was purchased with all included accessories.</p>
                </div>
              )}



              {activeTab === 'faqs' && (
                <div>
                  <div className="space-y-4">
                    <div className="bg-[#f8f9fa] rounded-2xl p-5 border border-slate-100">
                      <p className="font-bold text-slate-800 text-sm mb-2 flex items-start gap-2">
                        <span className="text-red-500 font-black">Q:</span> Does this product come with a warranty?
                      </p>
                      <p className="text-[13px] text-slate-600 ml-6 leading-relaxed">
                        Yes, all our refurbished products come with a minimum warranty covering hardware defects. New products have 1 year warranty.
                      </p>
                    </div>
                    <div className="bg-[#f8f9fa] rounded-2xl p-5 border border-slate-100">
                      <p className="font-bold text-slate-800 text-sm mb-2 flex items-start gap-2">
                        <span className="text-red-500 font-black">Q:</span> What condition is this device in?
                      </p>
                      <p className="text-[13px] text-slate-600 ml-6 leading-relaxed">
                        Our products are fully tested and professionally refurbished. The specific cosmetic condition is listed in the product specifications above.
                      </p>
                    </div>
                    <div className="bg-[#f8f9fa] rounded-2xl p-5 border border-slate-100">
                      <p className="font-bold text-slate-800 text-sm mb-2 flex items-start gap-2">
                        <span className="text-red-500 font-black">Q:</span> Can I return the product if I don't like it?
                      </p>
                      <p className="text-[13px] text-slate-600 ml-6 leading-relaxed">
                        We offer a 7-day return policy for defective devices. Please refer to our Shipping & Return tab for more detailed information.
                      </p>
                    </div>
                    <div className="bg-[#f8f9fa] rounded-2xl p-5 border border-slate-100">
                      <p className="font-bold text-slate-800 text-sm mb-2 flex items-start gap-2">
                        <span className="text-red-500 font-black">Q:</span> Do you offer EMI options?
                      </p>
                      <p className="text-[13px] text-slate-600 ml-6 leading-relaxed">
                        NO, we dont support EMI options.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* 2. Right Column - Product Info */}
          <div className="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 flex flex-col gap-5 w-full">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-[#171717]/8 p-6 relative">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-block px-2.5 py-0.5 text-[12px] font-medium rounded bg-[#f4f4f5] text-[#171717]">
                  {product.category || 'Product'} {product.componentType && `(${product.componentType})`}
                </span>
                <button className="flex items-center gap-1.5 text-[12px] font-medium text-[#737373] hover:text-[#171717] transition-colors">
                  <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} /> Share
                </button>
              </div>

              <h1 className="text-[22px] sm:text-[26px] font-medium text-[#171717] mb-2 leading-snug tracking-tight">
                {product.title}
              </h1>

              <div className="text-[12px] font-mono text-[#737373] tabular-nums">
                SKU: {product.sku || 'N/A'}
              </div>
            </div>

            {/* Pricing & Actions Card */}
            <div className="bg-white rounded-2xl border border-[#171717]/8 p-6 flex flex-col gap-5">
              <div>
                <div className="flex items-baseline gap-3 font-mono tabular-nums">
                  <span className="text-[28px] font-semibold text-[#171717]">
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </span>
                  {product.oldPrice && Number(product.oldPrice) > Number(product.price) && (
                    <span className="text-[14px] text-[#737373] line-through">
                      ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>

              {/* Availability */}
              <div className="flex items-center justify-between border-b border-[#171717]/8 pb-4">
                <div className="text-[13px] text-[#737373]">Availability</div>
                <div className={`text-[13px] font-medium flex items-center gap-1.5 ${isProductInStock ? 'text-[#16a34a]' : 'text-[#dc2626]'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isProductInStock ? 'bg-[#16a34a]' : 'bg-[#dc2626]'}`} />
                  {isProductInStock ? 'In stock' : 'Out of stock'}
                </div>
              </div>

              {/* Add to Cart Actions */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className={`flex items-center border border-[#171717]/15 rounded-lg bg-white px-3 h-11 w-full sm:w-28 justify-between ${!isProductInStock ? 'opacity-50 pointer-events-none' : ''}`}>
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="text-[#525252] hover:text-[#171717] font-medium focus:outline-none px-1">−</button>
                  <span className="text-[14px] font-mono font-medium text-[#171717] tabular-nums">{quantity}</span>
                  <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} className="text-[#525252] hover:text-[#171717] font-medium focus:outline-none px-1">+</button>
                </div>
                <button
                  onClick={() => addToCart({
                    id: product.id,
                    title: product.title,
                    price: Number(product.price),
                    quantity: quantity,
                    image: product.imageUrls?.[0],
                    stock: product.stock
                  })}
                  disabled={!isProductInStock}
                  className={`flex-1 w-full text-[14px] font-medium h-11 px-5 rounded-lg transition-colors flex items-center justify-center border ${
                    isProductInStock
                      ? 'border-[#171717] text-[#171717] hover:bg-[#f4f4f5]'
                      : 'bg-[#f4f4f5] border-[#171717]/10 text-[#737373] cursor-not-allowed'
                  }`}
                >
                  {isProductInStock ? 'Add to cart' : 'Out of stock'}
                </button>
              </div>

              {isProductInStock && (
                <button
                  onClick={handleBuyNow}
                  className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[14px] font-medium h-11 px-5 rounded-lg transition-colors flex items-center justify-center"
                >
                  Buy now
                </button>
              )}

              {/* Warranty */}
              <div className="space-y-2.5 pt-4 border-t border-[#171717]/8 text-[13px] text-[#525252]">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12px] text-[#737373]">Warranty</span>
                  <span>
                    {product.condition === 'New' ? (
                      <span className="font-medium text-[#171717]">
                        {product.brandWarranty || '1 Year'} by {product.brand || 'Brand'} Service Center
                        {isFullSystem && ' + 1-Year TechBeast Software Support'}
                      </span>
                    ) : (
                      <span className="font-medium text-[#171717]">
                        {settings.warrantyText || '3 Months TechBeast Certified Warranty'}
                      </span>
                    )}
                    <button
                      onClick={() => setIsWarrantyModalOpen(true)}
                      className="text-[#dc2626] font-medium hover:underline bg-transparent border-none p-0 cursor-pointer ml-1.5"
                    >
                      Details
                    </button>
                  </span>
                </div>
                {product.condition !== 'New' && (
                  <div>
                    Extended warranty –{' '}
                    <button onClick={() => setIsWarrantyModalOpen(true)} className="text-[#dc2626] font-medium hover:underline">
                      View options
                    </button>
                  </div>
                )}
              </div>

              {/* Free Accessories Highlight */}
              {(() => {
                const combo = settings.accessoryCombos?.find(c => c.id === product.comboId);
                const comboItems = combo?.items || [];
                const customItems = product.accessories ? product.accessories.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
                const allAccessories = [...new Set([...comboItems, ...customItems])];

                if (allAccessories.length === 0) return null;

                return (
                  <div className="bg-[#fafafa] border border-[#171717]/8 rounded-xl p-4 mt-1">
                    <div className="flex items-center gap-2 mb-2.5">
                      <Gift className="w-4 h-4 text-[#16a34a]" strokeWidth={1.5} />
                      <h3 className="font-medium text-[#171717] text-[13px]">Included accessories</h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {allAccessories.map((accessory: string, idx: number) => {
                        const hasImage = !!accessoryImages[accessory];
                        return (
                          <span
                            key={idx}
                            onClick={() => hasImage && setSelectedAccessoryImage(accessoryImages[accessory])}
                            className={`bg-white border border-[#171717]/10 text-[#171717] text-[12px] px-2.5 py-1 rounded-md flex items-center gap-1.5 ${
                              hasImage ? 'cursor-pointer hover:bg-[#f4f4f5] transition-colors' : ''
                            }`}
                            title={hasImage ? 'Click to view image' : ''}
                          >
                            <Check className="w-3 h-3 text-[#16a34a]" strokeWidth={1.5} />
                            {accessory}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      <WarrantyModal
        isOpen={isWarrantyModalOpen}
        onClose={() => setIsWarrantyModalOpen(false)}
        isNew={product?.condition === 'New'}
        brandWarranty={product?.brandWarranty}
        isDesktopPart={!isFullSystem}
      />

      {/* Accessory Image Modal */}
      {selectedAccessoryImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" onClick={() => setSelectedAccessoryImage(null)}>
          <div className="relative max-w-3xl w-full max-h-[90vh] bg-white rounded-lg p-2 flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedAccessoryImage(null)} className="absolute -top-12 right-0 text-white hover:text-gray-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <img src={selectedAccessoryImage} alt="Accessory" className="max-w-full max-h-[85vh] object-contain rounded-lg" />
          </div>
        </div>
      )}

      {/* Product Image Fullscreen Lightbox */}
      <ProductImageLightbox
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={product.imageUrls && product.imageUrls.length > 0 ? product.imageUrls : []}
        initialIndex={mainImageIndex}
        productTitle={product.title}
        onIndexChange={(newIndex) => setMainImageIndex(newIndex)}
      />
    </div>
  );
}
