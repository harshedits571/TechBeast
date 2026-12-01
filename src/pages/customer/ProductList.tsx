import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, ChevronDown, Check, Star, X, Search, Monitor } from 'lucide-react';
import { db } from '../../lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import SEO from '../../components/ui/SEO';

function normalizeBrand(brand: string) {
  if (!brand) return 'Unknown';
  const upper = brand.trim().toUpperCase();
  if (['HP', 'MSI', 'LG', 'IBM', 'JBL', 'AMD'].includes(upper)) return upper;
  return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
}

function inferComponentType(product: any): string {
  if (product.componentType) return product.componentType;
  const title = (product.title || '').toLowerCase();
  const cat = (product.category || '').toLowerCase();
  if (title.includes('motherboard') || title.includes('atx') || title.includes('matx') || title.includes('b650') || title.includes('b760') || title.includes('x870') || title.includes('z790')) return 'Motherboard';
  if (title.includes('processor') || title.includes('intel core') || title.includes('ryzen') || title.includes('i3') || title.includes('i5') || title.includes('i7') || title.includes('i9')) return 'Processor';
  if (title.includes('cabinet') || title.includes('case') || title.includes('tower')) return 'Cabinet';
  if (title.includes('ram') || title.includes('ddr4') || title.includes('ddr5') || title.includes('memory')) return 'RAM';
  if (title.includes('graphics') || title.includes('gpu') || title.includes('rtx') || title.includes('gtx') || title.includes('radeon')) return 'Graphics Card';
  if (title.includes('power supply') || title.includes('psu') || title.includes('smps')) return 'Power Supply';
  if (title.includes('ssd') || title.includes('nvme') || title.includes('hdd') || title.includes('hard drive')) return 'Storage';
  if (title.includes('cooler') || title.includes('fan') || title.includes('liquid')) return 'Cooler';
  if (cat === 'components' || cat === 'component' || cat === 'desktop parts') return 'Component';
  return '';
}

export default function ProductList() {
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category');
  const conditionFilter = searchParams.get('condition');
  
  const [sortBy, setSortBy] = useState('featured');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedGens, setSelectedGens] = useState<string[]>([]);
  const [selectedRamTypes, setSelectedRamTypes] = useState<string[]>([]);
  const [selectedComponentTypes, setSelectedComponentTypes] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination State (10, 20, 30, 50 per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [viewMode, setViewMode] = useState<'grid-2' | 'grid-3' | 'grid-4' | 'list'>('grid-4');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "products"));
        const productsData = querySnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          .filter((p: any) => p.status !== 'Offline');
        // Sort newest first by default
        productsData.sort((a: any, b: any) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.updatedAt ? new Date(a.updatedAt).getTime() : 0);
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.updatedAt ? new Date(b.updatedAt).getTime() : 0);
          return timeB - timeA;
        });
        setProducts(productsData);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const productMatchesCategoryAndCondition = (p: any) => {
    // Exclude Prebuilt PCs from standard store listings (they have dedicated /prebuilt-pc page)
    const isPrebuiltPC = p.isPrebuilt || p.category === 'Pre-built PC' || p.category === 'Prebuilt PC';
    if (isPrebuiltPC && categoryFilter !== 'Pre-built PC' && categoryFilter !== 'Prebuilt PC') return false;

    const pCatLower = (p.category || '').toLowerCase();
    const condLower = (p.condition || '').toLowerCase();
    const isLaptop = pCatLower.includes('laptop');
    const isDesktop = pCatLower.includes('desktop') || pCatLower.includes('component');
    const isUsed = condLower.includes('used') || condLower.includes('second') || condLower.includes('refurbished') || condLower.includes('pre-owned') || pCatLower.includes('used');
    const isNew = condLower === 'new' || (!condLower && !pCatLower.includes('used'));

    // Category Filter
    if (categoryFilter) {
      const catLow = categoryFilter.toLowerCase();
      if (catLow === 'used laptops' || (catLow.includes('laptop') && catLow.includes('used'))) {
        if (!isLaptop || !isUsed) return false;
      } else if (catLow === 'new laptops' || (catLow.includes('laptop') && catLow.includes('new'))) {
        if (!isLaptop || !isNew) return false;
      } else if (catLow.includes('laptop')) {
        if (!isLaptop) return false;
      } else if (catLow.includes('desktop')) {
        if (!isDesktop) return false;
      } else if (catLow.includes('component')) {
        const isComponent = pCatLower.includes('component') || pCatLower.includes('desktop') || pCatLower.includes('processor') || pCatLower.includes('ram') || pCatLower.includes('motherboard') || pCatLower.includes('graphic');
        if (!isComponent) return false;
      } else if (pCatLower !== catLow) {
        return false;
      }
    }

    // Condition Filter (from URL condition parameter)
    if (conditionFilter) {
      const condParam = conditionFilter.toLowerCase();
      if (condParam === 'new') {
        if (!isNew) return false;
      } else if (condParam === 'used') {
        if (!isUsed) return false;
      } else {
        if (condLower !== condParam && !pCatLower.includes(condParam)) return false;
      }
    }

    return true;
  };

  const relevantProducts = products.filter(productMatchesCategoryAndCondition);

  const availableBrands = Array.from(new Set(relevantProducts.map(p => {
    let b = p.brand;
    if (!b && p.title) b = p.title.split(' ')[0];
    return normalizeBrand(b);
  }))).filter(Boolean).sort();

  const availableGens = Array.from(new Set(relevantProducts.map(p => p.processorGen))).filter(Boolean).sort();
  const availableRamTypes = Array.from(new Set(relevantProducts.map(p => p.ramType))).filter(Boolean).sort();
  const availableComponentTypes = Array.from(new Set(relevantProducts.map(p => inferComponentType(p)))).filter(Boolean).sort();
  const availableConditions = Array.from(new Set(relevantProducts.map(p => p.condition))).filter(Boolean).sort();

  const pageTitle = (() => {
    if (conditionFilter && categoryFilter) {
      const catClean = categoryFilter.toLowerCase().includes('laptop') ? 'Laptops' : categoryFilter;
      return `${conditionFilter} ${catClean}`;
    }
    if (conditionFilter) {
      return `${conditionFilter} Products`;
    }
    if (categoryFilter) {
      return categoryFilter;
    }
    return 'All Products';
  })();

  const displayedProducts = relevantProducts.filter(p => {
    // Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesTitle = p.title?.toLowerCase().includes(q);
      const matchesSku = p.sku?.toLowerCase().includes(q);
      if (!matchesTitle && !matchesSku) return false;
    }
    
    // Brand Filter
    let productBrand = p.brand || (p.title ? p.title.split(' ')[0] : 'Unknown');
    productBrand = normalizeBrand(productBrand);
    if (selectedBrands.length > 0 && !selectedBrands.includes(productBrand)) return false;
    
    // Condition Filter (from checkboxes)
    if (selectedConditions.length > 0) {
      const pCond = (p.condition || '').toLowerCase();
      const pCatLower = (p.category || '').toLowerCase();
      const matchesCond = selectedConditions.some(c => {
        const cLow = c.toLowerCase();
        if (cLow === 'used' || cLow.includes('second')) {
          return pCond.includes('used') || pCond.includes('second') || pCond.includes('refurbished') || pCatLower.includes('used');
        }
        if (cLow === 'new') {
          return pCond === 'new' || pCatLower.includes('new');
        }
        return pCond === cLow;
      });
      if (!matchesCond) return false;
    }

    // Generation Filter
    if (selectedGens.length > 0 && (!p.processorGen || !selectedGens.includes(p.processorGen))) return false;

    // RAM Type Filter
    if (selectedRamTypes.length > 0 && (!p.ramType || !selectedRamTypes.includes(p.ramType))) return false;

    // Component Type Filter
    const productCompType = inferComponentType(p);
    if (selectedComponentTypes.length > 0 && (!productCompType || !selectedComponentTypes.includes(productCompType))) return false;

    // In Stock Only Filter
    if (inStockOnly && (p.status === 'Out of Stock' || (!p.status && Number(p.stock) <= 0) || Number(p.stock) <= 0)) return false;
    
    // Price Filter
    const price = Number(p.price);
    if (minPrice && price < Number(minPrice)) return false;
    if (maxPrice && price > Number(maxPrice)) return false;
    
    return true;
  }).sort((a, b) => {
    if (sortBy === 'price-low') return Number(a.price) - Number(b.price);
    if (sortBy === 'price-high') return Number(b.price) - Number(a.price);
    if (sortBy === 'newest') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    return 0; // 'featured'
  });

  return (
    <div className="bg-[#fafafa] min-h-screen text-[#171717] font-sans pb-20">
      <SEO
        title={`${pageTitle} - Tech Beast Hubli`}
        description={`Explore ${pageTitle.toLowerCase()} at Tech Beast Hubli. Tested hardware, honest pricing, and local support.`}
      />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* LEFT SIDEBAR - FILTERS */}
          <aside className={`w-full lg:w-64 shrink-0 ${isFilterOpen ? 'block' : 'hidden lg:block'} bg-white p-5 border border-[#171717]/8 rounded-xl h-fit`}>
            <div className="text-[15px] font-medium text-[#171717] mb-5">Filters</div>

            <div className="space-y-5">
              {/* COMPONENT TYPE Filter */}
              {(categoryFilter === 'Desktops' || categoryFilter === 'Components') && availableComponentTypes.length > 0 && (
                <div>
                  <div className="text-[13px] font-medium text-[#171717] mb-2.5">Component type</div>
                  <ul className="space-y-2">
                    {availableComponentTypes.map((type: any) => {
                      const count = relevantProducts.filter((p) => inferComponentType(p) === type).length;
                      if (count === 0) return null;
                      return (
                        <li key={type} className="flex items-center justify-between group">
                          <label className="flex items-center cursor-pointer text-[13px] text-[#525252] group-hover:text-[#171717]">
                            <input
                              type="checkbox"
                              checked={selectedComponentTypes.includes(type)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedComponentTypes([...selectedComponentTypes, type]);
                                else setSelectedComponentTypes(selectedComponentTypes.filter((t) => t !== type));
                              }}
                              className="mr-2.5 h-4 w-4 rounded border-[#171717]/20 accent-[#dc2626]"
                            />
                            {type}
                          </label>
                          <span className="text-[12px] font-mono text-[#737373] tabular-nums">{count}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* BRAND Filter */}
              <div className={categoryFilter === 'Desktops' && availableComponentTypes.length > 0 ? 'border-t border-[#171717]/8 pt-4' : ''}>
                <div className="text-[13px] font-medium text-[#171717] mb-2.5">Brand</div>
                <ul className="space-y-2">
                  {availableBrands.map((brand: any) => {
                    const count = relevantProducts.filter((p) => {
                      let b = p.brand;
                      if (!b && p.title) b = p.title.split(' ')[0];
                      return normalizeBrand(b) === brand;
                    }).length;
                    if (count === 0) return null;
                    return (
                      <li key={brand} className="flex items-center justify-between group">
                        <label className="flex items-center cursor-pointer text-[13px] text-[#525252] group-hover:text-[#171717]">
                          <input
                            type="checkbox"
                            checked={selectedBrands.includes(brand)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedBrands([...selectedBrands, brand]);
                              else setSelectedBrands(selectedBrands.filter((b) => b !== brand));
                            }}
                            className="mr-2.5 h-4 w-4 rounded border-[#171717]/20 accent-[#dc2626]"
                          />
                          {brand}
                        </label>
                        <span className="text-[12px] font-mono text-[#737373] tabular-nums">{count}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* AVAILABILITY Filter */}
              <div className="border-t border-[#171717]/8 pt-4">
                <div className="text-[13px] font-medium text-[#171717] mb-2.5">Availability</div>
                <label className="flex items-center cursor-pointer text-[13px] text-[#525252] hover:text-[#171717]">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="mr-2.5 h-4 w-4 rounded border-[#171717]/20 accent-[#dc2626]"
                  />
                  In stock only
                </label>
              </div>

              {/* GENERATION Filter */}
              {availableGens.length > 0 && (
                <div className="border-t border-[#171717]/8 pt-4">
                  <div className="text-[13px] font-medium text-[#171717] mb-2.5">Generation</div>
                  <ul className="space-y-2">
                    {availableGens.map((gen: any) => {
                      const count = relevantProducts.filter((p) => p.processorGen === gen).length;
                      if (count === 0) return null;
                      return (
                        <li key={gen} className="flex items-center justify-between group">
                          <label className="flex items-center cursor-pointer text-[13px] text-[#525252] group-hover:text-[#171717]">
                            <input
                              type="checkbox"
                              checked={selectedGens.includes(gen)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedGens([...selectedGens, gen]);
                                else setSelectedGens(selectedGens.filter((g) => g !== gen));
                              }}
                              className="mr-2.5 h-4 w-4 rounded border-[#171717]/20 accent-[#dc2626]"
                            />
                            {gen}
                          </label>
                          <span className="text-[12px] font-mono text-[#737373] tabular-nums">{count}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* RAM TYPE Filter */}
              {availableRamTypes.length > 0 && (
                <div className="border-t border-[#171717]/8 pt-4">
                  <div className="text-[13px] font-medium text-[#171717] mb-2.5">Memory type</div>
                  <ul className="space-y-2">
                    {availableRamTypes.map((rt: any) => {
                      const count = relevantProducts.filter((p) => p.ramType === rt).length;
                      if (count === 0) return null;
                      return (
                        <li key={rt} className="flex items-center justify-between group">
                          <label className="flex items-center cursor-pointer text-[13px] text-[#525252] group-hover:text-[#171717]">
                            <input
                              type="checkbox"
                              checked={selectedRamTypes.includes(rt)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedRamTypes([...selectedRamTypes, rt]);
                                else setSelectedRamTypes(selectedRamTypes.filter((r) => r !== rt));
                              }}
                              className="mr-2.5 h-4 w-4 rounded border-[#171717]/20 accent-[#dc2626]"
                            />
                            {rt}
                          </label>
                          <span className="text-[12px] font-mono text-[#737373] tabular-nums">{count}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* PRICE Filter */}
              <div className="border-t border-[#171717]/8 pt-4">
                <div className="text-[13px] font-medium text-[#171717] mb-2.5">Price range</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-2.5 h-9 text-[13px] font-mono tabular-nums focus:outline-none focus:border-[#171717]/30"
                  />
                  <span className="text-[#737373]">–</span>
                  <input
                    type="number"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full bg-[#fafafa] border border-[#171717]/10 rounded-lg px-2.5 h-9 text-[13px] font-mono tabular-nums focus:outline-none focus:border-[#171717]/30"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT SIDE - PRODUCT GRID */}
          <div className="flex-1 min-w-0">
            {/* Header Block */}
            <div className="bg-white p-6 border border-[#171717]/8 rounded-xl mb-5">
              <h1 className="text-[28px] font-medium tracking-tight text-[#171717] mb-1.5">
                {pageTitle}
              </h1>
              <p className="text-[14px] text-[#525252] leading-relaxed max-w-3xl">
                Tested laptops, desktops, components, and accessories from Asus, Dell, HP, Lenovo, Acer, and MSI with store-backed warranty and support in Hubli.
              </p>
            </div>

            {/* Toolbar */}
            <div className="bg-white p-3.5 border border-[#171717]/8 rounded-xl mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  className="lg:hidden flex items-center gap-2 text-[13px] font-medium text-[#171717] bg-[#f4f4f5] border border-[#171717]/10 px-3 h-9 rounded-lg"
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                >
                  <Filter className="w-4 h-4" strokeWidth={1.5} />
                  <span>Filters</span>
                </button>
                <span className="text-[13px] font-mono text-[#737373] whitespace-nowrap tabular-nums">
                  {displayedProducts.length} items
                </span>
              </div>

              <div className="flex-1 max-w-md relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                <input
                  type="text"
                  placeholder="Search by name or SKU"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 h-9 bg-[#fafafa] border border-[#171717]/10 rounded-lg text-[13px] focus:outline-none focus:border-[#171717]/30 transition-colors"
                />
              </div>

              {/* View Toggles */}
              <div className="hidden lg:flex items-center gap-1">
                {(['grid-2', 'grid-3', 'grid-4', 'list'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    title={mode === 'list' ? 'List view' : `${mode.split('-')[1]} columns`}
                    onClick={() => setViewMode(mode)}
                    className={`px-2.5 h-8 rounded-md text-[12px] font-mono transition-colors cursor-pointer ${
                      viewMode === mode
                        ? 'bg-[#171717] text-white'
                        : 'text-[#737373] hover:text-[#171717] hover:bg-[#f4f4f5]'
                    }`}
                  >
                    {mode === 'list' ? 'List' : `${mode.split('-')[1]}c`}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-[13px] font-medium text-[#171717] border border-[#171717]/10 bg-[#fafafa] rounded-lg h-9 pl-3 pr-7 cursor-pointer appearance-none outline-none"
                  >
                    <option value="featured">Featured</option>
                    <option value="newest">Newest</option>
                    <option value="price-low">Price: Low to high</option>
                    <option value="price-high">Price: High to low</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] pointer-events-none" strokeWidth={1.5} />
                </div>

                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="text-[13px] font-mono text-[#171717] border border-[#171717]/10 bg-[#fafafa] rounded-lg h-9 px-2.5 cursor-pointer outline-none"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={30}>30</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            {/* Product Grid / List */}
            {loading ? (
              <CardGridSkeleton count={8} />
            ) : (
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-3'
                    : viewMode === 'grid-2'
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-5'
                    : viewMode === 'grid-3'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
                }
              >
                {displayedProducts
                  .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                  .map((product) => {
                    const isDiscounted = Boolean(product.oldPrice && Number(product.oldPrice) > Number(product.price));
                    const discountPercent = isDiscounted
                      ? Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100)
                      : 0;

                    const isProductInStock =
                      (product.status === 'In Stock' || (!product.status && Number(product.stock) > 0)) &&
                      product.status !== 'Out of Stock' &&
                      Number(product.stock) > 0;

                    if (viewMode === 'list') {
                      return (
                        <Link
                          key={product.id}
                          to={`/products/${product.id}`}
                          className="group bg-white border border-[#171717]/8 hover:border-[#171717]/20 rounded-xl transition-colors flex flex-col sm:flex-row items-center p-4 gap-5 relative"
                        >
                          {isDiscounted && discountPercent > 0 && (
                            <div className="absolute top-3 left-3 z-10">
                              <span className="bg-[#dc2626] text-white text-[11px] font-mono font-medium px-2 py-0.5 rounded tabular-nums">
                                -{discountPercent}%
                              </span>
                            </div>
                          )}

                          <div className="w-full sm:w-52 h-44 flex items-center justify-center p-3 bg-[#fafafa] rounded-lg overflow-hidden shrink-0">
                            {product.imageUrls && product.imageUrls.length > 0 ? (
                              <img
                                src={product.imageUrls[0]}
                                alt={product.title}
                                loading="lazy"
                                className="max-h-full max-w-full w-auto h-auto object-contain"
                              />
                            ) : (
                              <Monitor className="h-10 w-10 text-[#171717]/20" strokeWidth={1.5} />
                            )}
                          </div>

                          <div className="flex flex-col flex-1 w-full justify-between py-1">
                            <div>
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                {product.category && (
                                  <span className="text-[12px] text-[#737373]">{product.category}</span>
                                )}
                                {product.condition && (
                                  <span className="text-[11px] px-2 py-0.5 bg-[#f4f4f5] text-[#525252] rounded">
                                    {product.condition}
                                  </span>
                                )}
                                {product.sku && (
                                  <span className="text-[11px] font-mono text-[#737373]">
                                    SKU: {product.sku}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-[15px] font-medium text-[#171717] group-hover:text-[#dc2626] transition-colors leading-snug">
                                {product.title}
                              </h3>
                              {product.description && (
                                <p className="text-[13px] text-[#525252] line-clamp-2 mt-1.5 leading-relaxed">
                                  {product.description}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#171717]/6 flex-wrap gap-2">
                              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                                <span className="text-[18px] font-semibold text-[#171717]">
                                  ₹{Number(product.price).toLocaleString('en-IN')}
                                </span>
                                {isDiscounted && (
                                  <span className="text-[12px] text-[#737373] line-through">
                                    ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                                  </span>
                                )}
                              </div>

                              {isProductInStock ? (
                                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#16a34a]">
                                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  <span>In stock ({product.stock})</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#dc2626]">
                                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  <span>Out of stock</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    }

                    const imgHeightClass =
                      viewMode === 'grid-2' ? 'h-56 sm:h-64' : viewMode === 'grid-3' ? 'h-52 sm:h-56' : 'h-48 sm:h-52';

                    return (
                      <Link
                        key={product.id}
                        to={`/products/${product.id}`}
                        className="group bg-white border border-[#171717]/8 hover:border-[#171717]/20 rounded-xl transition-colors flex flex-col relative p-4 h-full"
                      >
                        {isDiscounted && discountPercent > 0 && (
                          <div className="absolute top-3 left-3 z-10">
                            <span className="bg-[#dc2626] text-white text-[11px] font-mono font-medium px-2 py-0.5 rounded tabular-nums">
                              -{discountPercent}%
                            </span>
                          </div>
                        )}

                        <div className={`w-full ${imgHeightClass} flex items-center justify-center p-3 mb-3 bg-[#fafafa] rounded-lg overflow-hidden`}>
                          {product.imageUrls && product.imageUrls.length > 0 ? (
                            <img
                              src={product.imageUrls[0]}
                              alt={product.title}
                              loading="lazy"
                              className="max-h-full max-w-full w-auto h-auto object-contain"
                            />
                          ) : (
                            <Monitor className="h-10 w-10 text-[#171717]/20" strokeWidth={1.5} />
                          )}
                        </div>

                        <div className="flex flex-col flex-1">
                          <div className="text-[12px] text-[#737373] mb-1">
                            {product.brand || product.category}
                          </div>
                          <h3 className="h-10 text-[14px] font-medium text-[#171717] mb-2 line-clamp-2 leading-snug group-hover:text-[#dc2626] transition-colors">
                            {product.title}
                          </h3>

                          <div className="mt-auto pt-3 space-y-1.5 border-t border-[#171717]/6">
                            <div className="flex items-baseline gap-2 font-mono tabular-nums">
                              <span className="text-[16px] font-semibold text-[#171717]">
                                ₹{Number(product.price).toLocaleString('en-IN')}
                              </span>
                              {isDiscounted && (
                                <span className="text-[12px] text-[#737373] line-through">
                                  ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>

                            {isProductInStock ? (
                              <div className="flex items-center gap-1 text-[12px] font-medium text-[#16a34a]">
                                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>In stock</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 text-[12px] font-medium text-[#dc2626]">
                                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>Out of stock</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
              </div>
            )}

            {/* Pagination */}
            {Math.ceil(displayedProducts.length / itemsPerPage) > 1 && (
              <div className="flex items-center justify-end border border-[#171717]/8 bg-white rounded-xl p-3.5 mt-6 text-[13px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 160, behavior: 'smooth' });
                    }}
                    className="px-3 h-8 bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 disabled:opacity-40 disabled:cursor-not-allowed border border-[#171717]/8 rounded-lg text-[#171717] transition-colors cursor-pointer text-[12px] font-medium"
                  >
                    Previous
                  </button>

                  {Array.from({ length: Math.ceil(displayedProducts.length / itemsPerPage) }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => {
                        setCurrentPage(pageNum);
                        window.scrollTo({ top: 160, behavior: 'smooth' });
                      }}
                      className={`w-8 h-8 rounded-lg border transition-colors cursor-pointer text-[12px] font-mono tabular-nums ${
                        currentPage === pageNum
                          ? 'bg-[#171717] border-[#171717] text-white font-medium'
                          : 'bg-white border-[#171717]/10 text-[#525252] hover:bg-[#f4f4f5]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    disabled={currentPage === Math.ceil(displayedProducts.length / itemsPerPage)}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(Math.ceil(displayedProducts.length / itemsPerPage), p + 1));
                      window.scrollTo({ top: 160, behavior: 'smooth' });
                    }}
                    className="px-3 h-8 bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 disabled:opacity-40 disabled:cursor-not-allowed border border-[#171717]/8 rounded-lg text-[#171717] transition-colors cursor-pointer text-[12px] font-medium"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {displayedProducts.length === 0 && !loading && (
              <div className="text-center py-16 bg-white rounded-xl border border-[#171717]/8">
                <h3 className="text-[16px] font-medium text-[#171717] mb-1">No products found</h3>
                <p className="text-[14px] text-[#525252]">Try adjusting your filters or search query.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
