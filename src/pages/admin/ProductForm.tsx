import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, ChevronDown } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, doc, getDoc, updateDoc, getDocs, query, where, setDoc } from 'firebase/firestore';
import { createSlug, generateShortId } from '../../utils/slugify';
import ImageUpload from '../../components/admin/ImageUpload';
import { FormSkeleton } from '../../components/ui/Skeleton';
import { useSettings } from '../../contexts/SettingsContext';

const PREDEFINED_BRANDS = ['Asus', 'Dell', 'HP', 'Lenovo', 'MSI', 'Acer', 'Antec', 'Corsair', 'Gigabyte'];

const inputClass =
  'w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/35 transition-colors';
const selectClass =
  'w-full bg-[#141415] border border-[#ededed]/12 rounded-lg px-3.5 h-11 text-[14px] text-[#ededed] focus:outline-none focus:border-[#ededed]/35 transition-colors cursor-pointer';
const labelClass = 'block text-[13px] font-medium text-[#ededed] mb-1.5';
const hintClass = 'text-[12px] text-[#85858b] mt-1';

export default function ProductForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();
  const combos = settings.accessoryCombos || [];
  const [availableAccessories, setAvailableAccessories] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    brand: '',
    sku: '',
    category: 'New Laptops',
    componentType: '',
    condition: 'New',
    stock: 1,
    price: 0,
    oldPrice: 0,
    status: 'In Stock',
    processor: '',
    ram: '',
    storage: '',
    graphics: '',
    description: '',
    accessories: '',
    comboId: '',
    modelNumber: '',
    processorGen: '',
    processorModel: '',
    cpuPlatform: '',
    cpuSocket: '',
    ramType: '',
    ramFreq: '',
    storageType: '',
    displayType: '',
    os: '',
    color: '',
    brandWarranty: '',
    cabinetFormFactor: '',
    cabinetFans: '',
    motherboardSocket: '',
    motherboardFormFactor: '',
    powerSupplyWattage: '',
    powerSupplyRating: '',
    rawSpecifications: '',
    imageUrls: [] as string[],
  });

  const [brandOpen, setBrandOpen] = useState(false);
  const brandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (brandRef.current && !brandRef.current.contains(event.target as Node)) {
        setBrandOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let inventoryAccessories: string[] = [];
        try {
          const accQuery = query(collection(db, 'inventory'), where('isFreeAccessory', '==', true));
          const accSnap = await getDocs(accQuery);
          inventoryAccessories = accSnap.docs.map((d) => d.data().name).filter(Boolean);
        } catch (err) {
          console.error('Inventory fetch blocked by Firebase Rules or failed', err);
        }

        setAvailableAccessories([...new Set([...inventoryAccessories])]);

        if (id) {
          const docRef = doc(db, 'products', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setFormData(docSnap.data() as any);
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const newFormData = { ...formData, [name]: value };

    if (name === 'category') {
      if (value === 'New Laptops') {
        newFormData.condition = 'New';
      } else if (value === 'Used Laptops' && newFormData.condition === 'New') {
        newFormData.condition = 'Used';
      } else if (value === 'Custom PCs') {
        newFormData.condition = 'New';
      }
    }

    setFormData(newFormData);
  };

  const handleAccessoryCheck = (accName: string, checked: boolean) => {
    const current = formData.accessories
      ? formData.accessories.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];
    const updated = checked
      ? [...new Set([...current, accName])]
      : current.filter((s: string) => s !== accName);
    setFormData({ ...formData, accessories: updated.join(', ') });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const dataToSave: any = {
        ...formData,
        stock: Number(formData.stock),
        price: Number(formData.price),
        oldPrice: Number(formData.oldPrice) || 0,
      };

      if (id) {
        dataToSave.updatedAt = new Date().toISOString();
        await updateDoc(doc(db, 'products', id), dataToSave);
      } else {
        dataToSave.createdAt = new Date().toISOString();
        const docId = formData.sku
          ? createSlug(formData.sku)
          : `${createSlug(formData.title)}-${generateShortId()}`;
        await setDoc(doc(db, 'products', docId), dataToSave);
      }
      navigate('/admin/products');
    } catch (error) {
      console.error('Error saving document:', error);
      alert('Error saving item. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <FormSkeleton />;
  }

  const isDesktop =
    formData.category === 'Desktops' ||
    formData.category === 'Prebuilt PC' ||
    formData.category === 'Components';
  const isFullSystem =
    formData.category === 'Laptops' ||
    formData.category === 'New Laptops' ||
    formData.category === 'Used Laptops' ||
    formData.category === 'Desktops' ||
    formData.category === 'Prebuilt PC' ||
    (isDesktop && formData.componentType === 'Assembled PC');
  const isRAM = isDesktop && formData.componentType === 'RAM';
  const isProcessor = isDesktop && formData.componentType === 'Processor';
  const isStorage = isDesktop && formData.componentType === 'Storage (SSD/HDD)';
  const isGraphics = isDesktop && formData.componentType === 'Graphics Card';
  const isCabinet = isDesktop && formData.componentType === 'Cabinet';
  const isMotherboard = isDesktop && formData.componentType === 'Motherboard';
  const isPowerSupply = isDesktop && formData.componentType === 'Power Supply';

  const showSpecsSection =
    isFullSystem ||
    isRAM ||
    isProcessor ||
    isStorage ||
    isGraphics ||
    isCabinet ||
    isMotherboard ||
    isPowerSupply;

  const hasDiscount = Number(formData.oldPrice) > Number(formData.price) && Number(formData.price) > 0;
  const discountPercent = hasDiscount
    ? Math.round(((Number(formData.oldPrice) - Number(formData.price)) / Number(formData.oldPrice)) * 100)
    : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-20 text-[#ededed]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="text-[#85858b] hover:text-[#ededed] p-2 rounded-lg hover:bg-[#19191b] transition-colors"
            aria-label="Back to products"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <div>
            <h1 className="text-[28px] font-medium tracking-tight text-[#ededed]">
              {id ? 'Edit product' : 'Add new product'}
            </h1>
            <p className="text-[13px] text-[#85858b] mt-0.5">
              {id ? 'Update product details, pricing, and stock.' : 'Fill in the sections below to list a new item.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="bg-[#19191b] hover:bg-[#232325] border border-[#ededed]/10 text-[#a1a1a6] hover:text-[#ededed] px-4 h-10 rounded-lg text-[13px] font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={isSubmitting}
            className="bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white px-5 h-10 rounded-lg text-[13px] font-medium transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" strokeWidth={1.5} />
            <span>{isSubmitting ? 'Saving...' : 'Save product'}</span>
          </button>
        </div>
      </div>

      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 COLS): MAIN PRODUCT SECTIONS */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Basic Information */}
          <section className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-5">
            <div className="border-b border-[#ededed]/8 pb-3">
              <h2 className="text-[16px] font-medium text-[#ededed]">1. Basic information</h2>
              <p className="text-[13px] text-[#85858b] mt-0.5">Name, brand, category, and condition shown to customers.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className={labelClass}>Product title *</label>
                <input
                  required
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  type="text"
                  className={inputClass}
                  placeholder="e.g. Dell Vostro 3420 Core i5 12th Gen / 8GB / 256GB"
                />
              </div>

              <div className="relative" ref={brandRef}>
                <label className={labelClass}>Brand</label>
                <div className="relative">
                  <input
                    name="brand"
                    value={formData.brand}
                    onChange={handleChange}
                    onFocus={() => setBrandOpen(true)}
                    className={`${inputClass} pr-10`}
                    placeholder="Select or type brand"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setBrandOpen(!brandOpen)}
                    className="absolute right-0 top-0 h-full px-3 flex items-center justify-center text-[#85858b] hover:text-[#ededed]"
                    aria-label="Toggle brand list"
                  >
                    <ChevronDown className={`w-4 h-4 transition-transform ${brandOpen ? 'rotate-180' : ''}`} strokeWidth={1.5} />
                  </button>
                </div>

                {brandOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-[#19191b] border border-[#ededed]/15 rounded-xl overflow-hidden z-50 max-h-48 overflow-y-auto shadow-xl">
                    {PREDEFINED_BRANDS.filter((b) => b.toLowerCase().includes(formData.brand.toLowerCase())).map((b) => (
                      <button
                        key={b}
                        type="button"
                        className="w-full text-left px-4 py-2.5 text-[14px] text-[#ededed] hover:bg-[#232325] transition-colors"
                        onClick={() => {
                          setFormData({ ...formData, brand: b });
                          setBrandOpen(false);
                        }}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>SKU / Serial number *</label>
                <input
                  required
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
                  type="text"
                  className={`${inputClass} font-mono`}
                  placeholder="e.g. VOSTRO-3420"
                />
              </div>

              <div>
                <label className={labelClass}>Category *</label>
                <select name="category" value={formData.category} onChange={handleChange} className={selectClass}>
                  <option value="New Laptops" className="bg-[#19191b]">New Laptops</option>
                  <option value="Used Laptops" className="bg-[#19191b]">Used Laptops</option>
                  <option value="Desktops" className="bg-[#19191b]">Desktops</option>
                  <option value="Prebuilt PC" className="bg-[#19191b]">Prebuilt PC</option>
                  <option value="Components" className="bg-[#19191b]">Components</option>
                  <option value="Accessories" className="bg-[#19191b]">Accessories</option>
                  <option value="Spare Parts" className="bg-[#19191b]">Spare Parts</option>
                </select>
              </div>

              {(formData.category === 'Desktops' || formData.category === 'Prebuilt PC' || formData.category === 'Components') && (
                <div>
                  <label className={labelClass}>Component type</label>
                  <select name="componentType" value={formData.componentType} onChange={handleChange} className={selectClass}>
                    <option value="" className="bg-[#19191b]">Select component type</option>
                    <option value="Assembled PC" className="bg-[#19191b]">Assembled PC</option>
                    <option value="RAM" className="bg-[#19191b]">RAM</option>
                    <option value="Storage (SSD/HDD)" className="bg-[#19191b]">Storage (SSD/HDD)</option>
                    <option value="Graphics Card" className="bg-[#19191b]">Graphics Card</option>
                    <option value="Processor" className="bg-[#19191b]">Processor</option>
                    <option value="Motherboard" className="bg-[#19191b]">Motherboard</option>
                    <option value="Power Supply" className="bg-[#19191b]">Power Supply</option>
                    <option value="Cabinet" className="bg-[#19191b]">Cabinet</option>
                    <option value="moniter" className="bg-[#19191b]">Monitor</option>
                  </select>
                </div>
              )}

              <div>
                <label className={labelClass}>Condition *</label>
                <select required name="condition" value={formData.condition} onChange={handleChange} className={selectClass}>
                  <option value="" className="bg-[#19191b]">Select condition</option>
                  {formData.category !== 'Used Laptops' && <option value="New" className="bg-[#19191b]">New</option>}
                  {formData.category !== 'New Laptops' && formData.category !== 'Custom PCs' && (
                    <option value="Used" className="bg-[#19191b]">Used / Second Hand</option>
                  )}
                  {formData.category !== 'New Laptops' && formData.category !== 'Custom PCs' && (
                    <option value="Refurbished" className="bg-[#19191b]">Refurbished</option>
                  )}
                </select>
              </div>

              {formData.condition === 'New' && (
                <div>
                  <label className={labelClass}>Brand warranty *</label>
                  <input
                    required
                    name="brandWarranty"
                    value={formData.brandWarranty}
                    onChange={handleChange}
                    type="text"
                    className={inputClass}
                    placeholder="e.g. 1 Year, 3 Years + ADP"
                  />
                </div>
              )}
            </div>
          </section>

          {/* 2. Technical Specifications */}
          {showSpecsSection && (
            <section className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-6">
              <div className="border-b border-[#ededed]/8 pb-3">
                <h2 className="text-[16px] font-medium text-[#ededed]">2. Technical specifications</h2>
                <p className="text-[13px] text-[#85858b] mt-0.5">Optional hardware specs used for store filters and product details.</p>
              </div>

              {/* Processor Group */}
              {(isFullSystem || isProcessor || isMotherboard) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-5 border-b border-[#ededed]/8">
                  {(isFullSystem || isProcessor) && (
                    <>
                      <div>
                        <label className={labelClass}>Processor</label>
                        <select name="processor" value={formData.processor} onChange={handleChange} className={selectClass}>
                          <option value="" className="bg-[#19191b]">Select processor</option>
                          <option value="Core i3" className="bg-[#19191b]">Core i3</option>
                          <option value="Core i5" className="bg-[#19191b]">Core i5</option>
                          <option value="Core i7" className="bg-[#19191b]">Core i7</option>
                          <option value="Core i9" className="bg-[#19191b]">Core i9</option>
                          <option value="Ryzen 3" className="bg-[#19191b]">Ryzen 3</option>
                          <option value="Ryzen 5" className="bg-[#19191b]">Ryzen 5</option>
                          <option value="Ryzen 7" className="bg-[#19191b]">Ryzen 7</option>
                          <option value="Ryzen 9" className="bg-[#19191b]">Ryzen 9</option>
                          <option value="Apple M1" className="bg-[#19191b]">Apple M1</option>
                          <option value="Apple M2" className="bg-[#19191b]">Apple M2</option>
                          <option value="Apple M3" className="bg-[#19191b]">Apple M3</option>
                          {formData.processor &&
                            !['Core i3', 'Core i5', 'Core i7', 'Core i9', 'Ryzen 3', 'Ryzen 5', 'Ryzen 7', 'Ryzen 9', 'Apple M1', 'Apple M2', 'Apple M3'].includes(formData.processor) && (
                              <option value={formData.processor} className="bg-[#19191b]">{formData.processor}</option>
                            )}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Generation</label>
                        <select name="processorGen" value={formData.processorGen} onChange={handleChange} className={selectClass}>
                          <option value="" className="bg-[#19191b]">Select gen</option>
                          {[...Array(14)].map((_, i) => (
                            <option key={i} value={`${i + 1}th Gen`} className="bg-[#19191b]">
                              {i + 1}th Gen
                            </option>
                          ))}
                          <option value="N/A" className="bg-[#19191b]">N/A</option>
                          {formData.processorGen &&
                            formData.processorGen !== 'N/A' &&
                            !formData.processorGen.includes('th Gen') &&
                            !formData.processorGen.includes('st Gen') &&
                            !formData.processorGen.includes('nd Gen') &&
                            !formData.processorGen.includes('rd Gen') && (
                              <option value={formData.processorGen} className="bg-[#19191b]">{formData.processorGen}</option>
                            )}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Processor model</label>
                        <input
                          name="processorModel"
                          value={formData.processorModel || ''}
                          onChange={handleChange}
                          type="text"
                          className={inputClass}
                          placeholder="e.g. 14600K / 7800X3D"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className={labelClass}>CPU platform</label>
                    <select name="cpuPlatform" value={formData.cpuPlatform || ''} onChange={handleChange} className={selectClass}>
                      <option value="" className="bg-[#19191b]">Auto-detect / Any</option>
                      <option value="Intel" className="bg-[#19191b]">Intel</option>
                      <option value="AMD" className="bg-[#19191b]">AMD</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className={labelClass}>CPU socket</label>
                    <select name="cpuSocket" value={formData.cpuSocket || ''} onChange={handleChange} className={selectClass}>
                      <option value="" className="bg-[#19191b]">Auto-detect socket</option>
                      <option value="LGA1155" className="bg-[#19191b]">LGA1155 (Intel 2nd/3rd Gen)</option>
                      <option value="LGA1150" className="bg-[#19191b]">LGA1150 (Intel 4th Gen)</option>
                      <option value="LGA1151" className="bg-[#19191b]">LGA1151 (Intel 6th–9th Gen)</option>
                      <option value="LGA1200" className="bg-[#19191b]">LGA1200 (Intel 10th/11th Gen)</option>
                      <option value="LGA1700" className="bg-[#19191b]">LGA1700 (Intel 12th–14th Gen)</option>
                      <option value="LGA1851" className="bg-[#19191b]">LGA1851 (Intel Core Ultra)</option>
                      <option value="AM3/AM3+" className="bg-[#19191b]">AM3 / AM3+ (Older AMD)</option>
                      <option value="AM4" className="bg-[#19191b]">AM4 (Ryzen 1000–5000)</option>
                      <option value="AM5" className="bg-[#19191b]">AM5 (Ryzen 7000–9000)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* RAM Group */}
              {(isFullSystem || isRAM || isMotherboard) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-5 border-b border-[#ededed]/8">
                  {(isFullSystem || isRAM) && (
                    <div>
                      <label className={labelClass}>Memory (RAM)</label>
                      <select name="ram" value={formData.ram} onChange={handleChange} className={selectClass}>
                        <option value="" className="bg-[#19191b]">Select RAM</option>
                        <option value="4GB" className="bg-[#19191b]">4GB</option>
                        <option value="8GB" className="bg-[#19191b]">8GB</option>
                        <option value="16GB" className="bg-[#19191b]">16GB</option>
                        <option value="32GB" className="bg-[#19191b]">32GB</option>
                        <option value="64GB" className="bg-[#19191b]">64GB</option>
                        {formData.ram && !['4GB', '8GB', '16GB', '32GB', '64GB'].includes(formData.ram) && (
                          <option value={formData.ram} className="bg-[#19191b]">{formData.ram}</option>
                        )}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className={labelClass}>RAM type</label>
                    <select name="ramType" value={formData.ramType} onChange={handleChange} className={selectClass}>
                      <option value="" className="bg-[#19191b]">Select type</option>
                      <option value="DDR3" className="bg-[#19191b]">DDR3</option>
                      <option value="DDR4" className="bg-[#19191b]">DDR4</option>
                      <option value="DDR5" className="bg-[#19191b]">DDR5</option>
                      {formData.ramType && !['DDR3', 'DDR4', 'DDR5'].includes(formData.ramType) && (
                        <option value={formData.ramType} className="bg-[#19191b]">{formData.ramType}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>RAM speed</label>
                    <input
                      name="ramFreq"
                      value={formData.ramFreq || ''}
                      onChange={handleChange}
                      type="text"
                      className={inputClass}
                      placeholder="e.g. 4800MHz"
                    />
                  </div>
                </div>
              )}

              {/* Full System Details */}
              {isFullSystem && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>Storage</label>
                    <input name="storage" value={formData.storage} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 512GB SSD" />
                  </div>
                  <div>
                    <label className={labelClass}>Storage type</label>
                    <input name="storageType" value={formData.storageType} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. NVMe PCIe 4.0" />
                  </div>
                  <div>
                    <label className={labelClass}>Graphics (GPU)</label>
                    <input name="graphics" value={formData.graphics} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Intel Iris Xe / RTX 4060" />
                  </div>
                  <div>
                    <label className={labelClass}>Display</label>
                    <input name="displayType" value={formData.displayType} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 15.6' FHD IPS 144Hz" />
                  </div>
                  <div>
                    <label className={labelClass}>Operating system</label>
                    <input name="os" value={formData.os} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Windows 11 Home" />
                  </div>
                  <div>
                    <label className={labelClass}>Model number</label>
                    <input name="modelNumber" value={formData.modelNumber} onChange={handleChange} type="text" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Color</label>
                    <input name="color" value={formData.color} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Space Gray" />
                  </div>
                </div>
              )}

              {/* Component-specific fields */}
              {isStorage && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>Storage capacity</label>
                    <input name="storage" value={formData.storage} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 1TB" />
                  </div>
                  <div>
                    <label className={labelClass}>Storage type</label>
                    <input name="storageType" value={formData.storageType} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. NVMe PCIe 4.0" />
                  </div>
                </div>
              )}

              {isGraphics && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>Graphics (GPU)</label>
                    <input name="graphics" value={formData.graphics} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. RTX 4070 12GB" />
                  </div>
                </div>
              )}

              {isCabinet && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>Form factor</label>
                    <input name="cabinetFormFactor" value={formData.cabinetFormFactor || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. ATX Mid Tower" />
                  </div>
                  <div>
                    <label className={labelClass}>Included fans</label>
                    <input name="cabinetFans" value={formData.cabinetFans || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 3x 120mm ARGB" />
                  </div>
                </div>
              )}

              {isMotherboard && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>CPU socket</label>
                    <input name="motherboardSocket" value={formData.motherboardSocket || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. LGA 1700, AM5" />
                  </div>
                  <div>
                    <label className={labelClass}>Form factor</label>
                    <input name="motherboardFormFactor" value={formData.motherboardFormFactor || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. ATX, Micro-ATX" />
                  </div>
                </div>
              )}

              {isPowerSupply && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#ededed]/8">
                  <div>
                    <label className={labelClass}>Wattage</label>
                    <input name="powerSupplyWattage" value={formData.powerSupplyWattage || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 750W" />
                  </div>
                  <div>
                    <label className={labelClass}>Efficiency rating</label>
                    <input name="powerSupplyRating" value={formData.powerSupplyRating || ''} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 80+ Gold" />
                  </div>
                </div>
              )}

              {/* Raw Specifications */}
              <div>
                <label className={labelClass}>Copy-paste specifications (optional)</label>
                <p className={hintClass}>Paste specs from a brand website — each line becomes a clean bullet point.</p>
                <textarea
                  name="rawSpecifications"
                  value={formData.rawSpecifications || ''}
                  onChange={handleChange}
                  rows={6}
                  className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg p-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/35 transition-colors mt-2"
                  placeholder={'Model: V240\nForm Factor: Mid Tower\nMotherboard: ATX | mATX'}
                />
              </div>
            </section>
          )}

          {/* 3. Accessories & Description */}
          <section className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-5">
            <div className="border-b border-[#ededed]/8 pb-3">
              <h2 className="text-[16px] font-medium text-[#ededed]">3. Free accessories & description</h2>
              <p className="text-[13px] text-[#85858b] mt-0.5">Select any bundled accessories and write a short customer description.</p>
            </div>

            <div>
              <label className={labelClass}>Accessory combo</label>
              <select name="comboId" value={formData.comboId} onChange={handleChange} className={selectClass}>
                <option value="" className="bg-[#19191b]">None / Custom only</option>
                {combos.map((combo) => (
                  <option key={combo.id} value={combo.id} className="bg-[#19191b]">
                    {combo.name} ({combo.items?.length || 0} items)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Included free accessories</label>
              <div className="bg-[#141415] border border-[#ededed]/10 rounded-xl p-4">
                {availableAccessories.length === 0 ? (
                  <p className="text-[13px] text-[#85858b]">
                    No free accessories found in Inventory. Mark items as free accessories in Inventory to list them here.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {availableAccessories.map((acc, idx) => {
                      const isChecked = formData.accessories
                        ? formData.accessories.split(',').map((s: string) => s.trim()).includes(acc)
                        : false;
                      return (
                        <label
                          key={idx}
                          className={`flex items-center gap-2.5 cursor-pointer px-3.5 h-10 rounded-lg border transition-colors ${
                            isChecked
                              ? 'bg-[#dc2626]/12 border-[#dc2626]/40 text-[#ededed]'
                              : 'bg-[#19191b] border-[#ededed]/10 text-[#a1a1a6] hover:border-[#ededed]/25'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => handleAccessoryCheck(acc, e.target.checked)}
                            className="w-4 h-4 rounded accent-[#dc2626]"
                          />
                          <span className="text-[13px] font-medium">{acc}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className={labelClass}>Additional accessories (comma separated)</label>
              <input
                name="accessories"
                value={formData.accessories}
                onChange={handleChange}
                type="text"
                className={inputClass}
                placeholder="e.g. Laptop Bag, Wireless Mouse"
              />
            </div>

            <div>
              <label className={labelClass}>Product description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full bg-[#141415] border border-[#ededed]/12 rounded-lg p-3.5 text-[14px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/35 transition-colors"
                placeholder="Write a short summary about condition, battery health, or highlights..."
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (4 COLS): PHOTOS, PRICING & SAVE */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* Photos */}
          <section className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-4">
            <div className="border-b border-[#ededed]/8 pb-3">
              <h2 className="text-[16px] font-medium text-[#ededed]">Product photos</h2>
            </div>
            <ImageUpload
              images={formData.imageUrls}
              onChange={(urls) => setFormData({ ...formData, imageUrls: urls })}
            />
          </section>

          {/* Pricing & Stock */}
          <section className="bg-[#19191b] rounded-xl border border-[#ededed]/8 p-6 space-y-4">
            <div className="border-b border-[#ededed]/8 pb-3 flex items-center justify-between">
              <h2 className="text-[16px] font-medium text-[#ededed]">Pricing & stock</h2>
              {hasDiscount && (
                <span className="text-[12px] font-mono text-[#4cc38a] bg-[#4cc38a]/10 px-2 py-0.5 rounded tabular-nums">
                  {discountPercent}% off
                </span>
              )}
            </div>

            <div>
              <label className={labelClass}>Selling price (₹) *</label>
              <input
                required
                name="price"
                value={formData.price}
                onChange={handleChange}
                type="number"
                className={`${inputClass} font-mono tabular-nums text-[16px]`}
              />
            </div>

            <div>
              <label className={labelClass}>Original / MRP price (₹)</label>
              <input
                name="oldPrice"
                value={formData.oldPrice}
                onChange={handleChange}
                type="number"
                className={`${inputClass} font-mono tabular-nums`}
                placeholder="0"
              />
              <p className={hintClass}>Leave 0 if there is no strike-through price.</p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Stock qty *</label>
                <input
                  required
                  name="stock"
                  value={formData.stock}
                  onChange={handleChange}
                  type="number"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Status *</label>
                <select name="status" value={formData.status} onChange={handleChange} className={selectClass}>
                  <option value="In Stock" className="bg-[#19191b]">In Stock</option>
                  <option value="Out of Stock" className="bg-[#19191b]">Out of Stock</option>
                  <option value="Offline" className="bg-[#19191b]">Offline (Hidden)</option>
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ededed]/8 flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white h-11 rounded-lg text-[14px] font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" strokeWidth={1.5} />
                <span>{isSubmitting ? 'Saving...' : 'Save product'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/products')}
                className="w-full bg-[#141415] hover:bg-[#232325] border border-[#ededed]/10 text-[#a1a1a6] hover:text-[#ededed] h-10 rounded-lg text-[13px] font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
