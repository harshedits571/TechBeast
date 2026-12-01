import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Monitor, ChevronRight, ArrowUpRight } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const popularTags = [
    { label: 'Custom PC Builder', path: '/custom-pc' },
    { label: 'Prebuilt PCs', path: '/prebuilt-pc' },
    { label: 'New Laptops', path: '/products?category=Laptops&condition=New' },
    { label: 'Used Laptops', path: '/products?category=Laptops&condition=Used' },
    { label: 'Desktops', path: '/products?category=Desktops' },
    { label: 'Accessories', path: '/products?category=Accessories' },
    { label: 'Repair Services', path: '/services' },
  ];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = 'hidden';
      if (!hasFetched) {
        fetchProducts();
      }
    } else {
      document.body.style.overflow = '';
      setSearchTerm('');
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      const items = snap.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((p: any) => p.status !== 'Offline');
      setProducts(items);
      setHasFetched(true);
    } catch (err) {
      console.error('Error fetching products for search modal:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const filteredProducts = searchTerm.trim()
    ? products
        .filter((product) => {
          const queryStr = searchTerm.toLowerCase();
          const titleMatch = (product.title || '').toLowerCase().includes(queryStr);
          const brandMatch = (product.brand || '').toLowerCase().includes(queryStr);
          const categoryMatch = (product.category || '').toLowerCase().includes(queryStr);
          const specsMatch = typeof product.specs === 'string'
            ? product.specs.toLowerCase().includes(queryStr)
            : false;
          return titleMatch || brandMatch || categoryMatch || specsMatch;
        })
        .slice(0, 8)
    : [];

  const handleSelectProduct = (productId: string) => {
    onClose();
    navigate(`/products/${productId}`);
  };

  const handleSelectTag = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-[#171717]/10 overflow-hidden flex flex-col z-10">
        {/* Search Header */}
        <div className="px-4 sm:px-5 h-14 border-b border-[#171717]/8 flex items-center gap-3 bg-[#fafafa]">
          <Search className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-[#171717] placeholder-[#737373] text-[15px] focus:outline-none"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-[12px] font-medium bg-[#f4f4f5] text-[#525252] hover:text-[#171717] px-2 py-1 rounded-md transition-colors"
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#f4f4f5] rounded-lg transition-colors"
            aria-label="Close search"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Quick Links */}
        <div className="px-5 py-3 border-b border-[#171717]/8 flex items-center gap-2 overflow-x-auto hide-scrollbar">
          <span className="text-[12px] text-[#737373] shrink-0">Quick links:</span>
          <div className="flex items-center gap-1.5">
            {popularTags.map((tag, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectTag(tag.path)}
                className="px-2.5 py-1 bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 border border-[#171717]/8 text-[#171717] rounded-md text-[12px] font-medium whitespace-nowrap transition-colors"
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Results */}
        <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-5 space-y-2">
          {loading && (
            <div className="py-12 text-center text-[#737373] text-[13px] flex flex-col items-center gap-3">
              <div className="w-5 h-5 border-2 border-[#dc2626] border-t-transparent rounded-full animate-spin" />
              <span>Searching inventory</span>
            </div>
          )}

          {!loading && searchTerm.trim() === '' && (
            <div className="py-8 text-center text-[#525252] space-y-2">
              <p className="text-[14px]">Search by product name, brand, or category</p>
              <p className="text-[12px] text-[#737373]">
                Press <kbd className="px-1.5 py-0.5 bg-[#f4f4f5] border border-[#171717]/10 rounded text-[#525252] font-mono text-[11px]">ESC</kbd> to close
              </p>
            </div>
          )}

          {!loading && searchTerm.trim() !== '' && filteredProducts.length === 0 && (
            <div className="py-10 text-center text-[#525252] space-y-3">
              <div className="w-10 h-10 bg-[#f4f4f5] rounded-lg flex items-center justify-center mx-auto text-[#737373]">
                <Search className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[15px] font-medium text-[#171717]">No products matching "{searchTerm}"</p>
                <p className="text-[13px] text-[#737373] mt-1">Try another keyword or browse by category</p>
              </div>
              <button
                onClick={() => handleSelectTag('/products')}
                className="text-[13px] font-medium text-[#dc2626] hover:text-[#b91c1c]"
              >
                Browse all products
              </button>
            </div>
          )}

          {!loading && filteredProducts.length > 0 && (
            <div>
              <div className="text-[12px] text-[#737373] mb-2.5 px-1 flex justify-between items-center">
                <span>Matching products ({filteredProducts.length})</span>
              </div>
              <div className="space-y-2">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => handleSelectProduct(product.id)}
                    className="p-3 bg-white hover:bg-[#fafafa] border border-[#171717]/8 hover:border-[#171717]/15 rounded-xl transition-colors cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 bg-[#fafafa] rounded-lg border border-[#171717]/8 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        {product.imageUrls && product.imageUrls[0] ? (
                          <img
                            src={product.imageUrls[0]}
                            alt={product.title}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Monitor className="w-5 h-5 text-[#737373]" strokeWidth={1.5} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono text-[#737373]">
                            {product.brand || product.category || 'Hardware'}
                          </span>
                          {product.condition && (
                            <span className="text-[11px] px-1.5 py-0.5 bg-[#f4f4f5] text-[#525252] rounded">
                              {product.condition}
                            </span>
                          )}
                          {(product.status === 'Out of Stock' || Number(product.stock) <= 0) && (
                            <span className="text-[11px] text-[#dc2626] bg-[#dc2626]/8 px-1.5 py-0.5 rounded">
                              Out of stock
                            </span>
                          )}
                        </div>
                        <h4 className="text-[14px] font-medium text-[#171717] truncate mt-0.5 group-hover:text-[#dc2626] transition-colors">
                          {product.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pl-3">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-[14px] font-medium text-[#171717]">
                          ₹{Number(product.price || 0).toLocaleString('en-IN')}
                        </div>
                        {product.oldPrice && product.oldPrice > product.price && (
                          <div className="text-[12px] text-[#737373] line-through">
                            ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#737373] group-hover:text-[#171717] transition-colors" strokeWidth={1.5} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#fafafa] border-t border-[#171717]/8 flex items-center justify-between">
          <span className="text-[12px] text-[#737373]">Need repair or diagnostic help?</span>
          <button
            onClick={() => handleSelectTag('/services')}
            className="text-[12px] font-medium text-[#dc2626] hover:text-[#b91c1c] flex items-center gap-1"
          >
            Repair services <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
