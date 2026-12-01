import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Cpu, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { db } from '../../lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';

export default function PrebuiltPCs() {
  const [prebuilts, setPrebuilts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchPrebuilts();
  }, []);

  const fetchPrebuilts = async () => {
    try {
      setLoading(true);
      const uniqueMap = new Map<string, any>();

      try {
        const settingsSnap = await getDoc(doc(db, 'settings', 'prebuilts'));
        if (settingsSnap.exists() && settingsSnap.data().items) {
          const items = settingsSnap.data().items;
          Object.keys(items).forEach((key) => {
            const item = items[key];
            if (item && item.status !== 'Offline') {
              uniqueMap.set(key, { id: key, ...item });
            }
          });
        }
      } catch (e) {
        console.warn('Settings prebuilts read error:', e);
      }

      try {
        const snap = await getDocs(collection(db, 'prebuilts'));
        snap.docs.forEach((d) => {
          const item: any = d.data();
          if (item && item.status !== 'Offline') {
            const existing = uniqueMap.get(d.id) || {};
            uniqueMap.set(d.id, { ...existing, id: d.id, ...item });
          } else if (item && item.status === 'Offline') {
            uniqueMap.delete(d.id);
          }
        });
      } catch (e) {
        console.warn('Prebuilt collection read error:', e);
      }

      try {
        const prodSnap = await getDocs(collection(db, 'products'));
        prodSnap.docs.forEach((d) => {
          const data: any = d.data();
          const isPrebuilt =
            data.isPrebuilt ||
            data.category === 'Pre-built PC' ||
            data.category === 'Prebuilt PC' ||
            (typeof data.category === 'string' && data.category.toLowerCase().includes('prebuilt'));
          if (isPrebuilt) {
            if (data.status !== 'Offline') {
              const existing = uniqueMap.get(d.id) || {};
              uniqueMap.set(d.id, { ...existing, id: d.id, ...data });
            } else {
              uniqueMap.delete(d.id);
            }
          }
        });
      } catch (e) {
        console.warn('Products read error for prebuilts:', e);
      }

      try {
        const pcsSnap = await getDocs(collection(db, 'prebuilt-pcs'));
        pcsSnap.docs.forEach((d) => {
          const item: any = d.data();
          if (item && item.status !== 'Offline') {
            const existing = uniqueMap.get(d.id) || {};
            uniqueMap.set(d.id, { ...existing, id: d.id, ...item });
          } else if (item && item.status === 'Offline') {
            uniqueMap.delete(d.id);
          }
        });
      } catch (e) {}

      const finalList = Array.from(uniqueMap.values()).filter((p) => p && p.status !== 'Offline');
      setPrebuilts(finalList);
    } catch (err) {
      console.error('Error fetching prebuilts for store:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStockBadge = (status: string) => {
    switch (status) {
      case 'Out of Stock':
        return {
          bg: 'bg-[#dc2626] text-white',
          icon: <AlertCircle className="w-3 h-3" strokeWidth={1.5} />,
          label: 'Out of stock',
        };
      case 'Pre-Order':
        return {
          bg: 'bg-[#171717] text-white',
          icon: <Clock className="w-3 h-3" strokeWidth={1.5} />,
          label: 'Pre-order',
        };
      case 'In Stock':
      default:
        return {
          bg: 'bg-[#16a34a] text-white',
          icon: <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />,
          label: 'In stock',
        };
    }
  };

  return (
    <div className="bg-[#fafafa] text-[#171717] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Header */}
        <div className="bg-[#141415] text-[#ededed] rounded-2xl p-8 sm:p-10 border border-[#ededed]/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[13px] text-[#a1a1a6]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
              <span>Ready-to-ship desktops</span>
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-medium tracking-tight text-white">
              Prebuilt gaming & workstation PCs
            </h1>
            <p className="text-[15px] text-[#a1a1a6] leading-relaxed">
              Assembled and stress-tested by Tech Beast Hubli. Each system includes store-backed warranty and optional RAM, storage, and cooler upgrades.
            </p>
          </div>
          <Link
            to="/custom-pc"
            className="bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] border border-[#ededed]/12 px-4 h-10 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <span>Build custom instead</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="p-16 text-center text-[#737373] text-[14px]">
            Loading prebuilt systems...
          </div>
        ) : prebuilts.length === 0 ? (
          <div className="bg-white border border-[#171717]/8 rounded-2xl p-10 text-center space-y-4 max-w-lg mx-auto">
            <Cpu className="w-10 h-10 text-[#dc2626] mx-auto" strokeWidth={1.5} />
            <h3 className="text-[18px] font-medium text-[#171717]">No prebuilt desktops listed right now</h3>
            <p className="text-[14px] text-[#525252] leading-relaxed">
              We are updating our prebuilt lineup. You can configure a custom build in the meantime.
            </p>
            <Link
              to="/custom-pc"
              className="inline-flex items-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[13px] font-medium px-5 h-10 rounded-lg transition-colors"
            >
              <span>Open Custom PC Builder</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prebuilts.map((rig) => {
              const currentStatus = rig.status || 'In Stock';
              const isOutOfStock = currentStatus === 'Out of Stock';
              const badge = getStockBadge(currentStatus);

              return (
                <div
                  key={rig.id}
                  className="bg-white border border-[#171717]/8 hover:border-[#171717]/20 rounded-xl p-5 flex flex-col justify-between transition-colors"
                >
                  <div className="space-y-4">
                    <div className="relative aspect-[4/3] bg-[#fafafa] rounded-lg overflow-hidden p-4 flex items-center justify-center border border-[#171717]/6">
                      <img
                        src={
                          rig.imageUrl ||
                          (rig.imageUrls && rig.imageUrls[0]) ||
                          'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80'
                        }
                        alt={rig.title}
                        loading="lazy"
                        className={`max-h-full max-w-full w-auto h-auto object-contain ${
                          isOutOfStock ? 'opacity-60' : ''
                        }`}
                      />

                      <div
                        className={`absolute top-3 right-3 text-[11px] font-medium px-2 py-0.5 rounded flex items-center gap-1 ${badge.bg}`}
                      >
                        {badge.icon}
                        <span>{badge.label}</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[16px] font-medium text-[#171717] leading-snug line-clamp-1">
                        {rig.title}
                      </h3>
                      <div className="flex items-baseline gap-2 mt-1.5 font-mono tabular-nums">
                        <span className="text-[22px] font-semibold text-[#171717]">
                          ₹{Number(rig.price || 0).toLocaleString('en-IN')}
                        </span>
                        {rig.oldPrice && Number(rig.oldPrice) > Number(rig.price || 0) && (
                          <span className="text-[13px] text-[#737373] line-through">
                            ₹{Number(rig.oldPrice).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bg-[#fafafa] border border-[#171717]/6 rounded-lg p-3.5 space-y-1.5 text-[13px] text-[#525252]">
                      {rig.processor && (
                        <div className="line-clamp-1">
                          <span className="text-[#737373]">CPU:</span> {rig.processor}
                        </div>
                      )}
                      {rig.gpu && (
                        <div className="line-clamp-1">
                          <span className="text-[#737373]">GPU:</span> {rig.gpu}
                        </div>
                      )}
                      {rig.ram && (
                        <div className="line-clamp-1">
                          <span className="text-[#737373]">RAM:</span> {rig.ram}
                        </div>
                      )}
                      {rig.primarySsd && (
                        <div className="line-clamp-1">
                          <span className="text-[#737373]">Storage:</span> {rig.primarySsd}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[12px] text-[#525252]">
                      <ShieldCheck className="w-4 h-4 text-[#16a34a] shrink-0" strokeWidth={1.5} />
                      <span className="line-clamp-1">
                        {rig.freeGiftTitle || '3-year store warranty included'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 mt-5 border-t border-[#171717]/8">
                    <Link
                      to={`/prebuilt-pc/${rig.id}`}
                      className={`w-full font-medium text-[13px] h-10 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                        isOutOfStock
                          ? 'bg-[#f4f4f5] hover:bg-[#e4e4e7]/70 text-[#171717] border border-[#171717]/10'
                          : 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                      }`}
                    >
                      <span>{isOutOfStock ? 'View specifications' : 'Configure & upgrade'}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
