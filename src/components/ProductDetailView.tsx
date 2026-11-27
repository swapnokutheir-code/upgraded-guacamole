import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingDown,
  Truck,
  Zap,
  ZoomIn,
} from 'lucide-react';
import type { LookBundle, PriceHistoryPoint, PriceHistorySummary, Product, ProductReview } from '../types/commerce';
import type { Lang } from '../data/i18n';
import { resolveProductMedia } from '../data/media';
import { useFirebase } from '../contexts/FirebaseContext';
import { SizeGuideModal } from './SizeGuideModal';
import { OptimizedImage } from './OptimizedImage';

interface ProductDetailViewProps {
  slug: string;
  lang: Lang;
  onBack: () => void;
  onNavigateProduct: (slug: string) => void;
  onAddToBag: (product: Product, size: string, color: string) => void;
  onBuyNow: (product: Product, size: string, color: string) => void;
  onOpenTryOn: (product: Product) => void;
  onAddLookBundle: (look: LookBundle) => void;
  onProductInspected?: (product: Product) => void;
}

export function ProductDetailView({
  slug,
  lang,
  onBack,
  onNavigateProduct,
  onAddToBag,
  onBuyNow,
  onOpenTryOn,
  onAddLookBundle,
  onProductInspected,
}: ProductDetailViewProps) {
  const { wishlistIds, toggleWishlist } = useFirebase();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [looks, setLooks] = useState<LookBundle[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>([]);
  const [priceSummary, setPriceSummary] = useState<PriceHistorySummary | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [frequentlyBought, setFrequentlyBought] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [activeMediaKey, setActiveMediaKey] = useState('');
  const [zoomActive, setZoomActive] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'specs' | 'size' | 'price' | 'reviews'>('specs');

  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/v1/products/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        const p = data.product as Product;
        setProduct(p);
        setReviews(data.reviews || []);
        setLooks(data.matchingLooks || []);
        setPriceHistory(data.priceHistory || []);
        setPriceSummary(data.priceSummary || null);
        setRelatedProducts(data.relatedProducts || []);
        setFrequentlyBought(data.frequentlyBoughtTogether || []);
        const sizes = JSON.parse(p.sizes_json || '["M"]') as string[];
        const colors = JSON.parse(p.colors_json || '["Obsidian"]') as string[];
        const imgs = JSON.parse(p.images_json || '[]') as string[];
        setSelectedSize(sizes[0] || 'M');
        setSelectedColor(colors[0] || 'Obsidian');
        setActiveMediaKey(imgs[0] || p.media_key);
        setZoomActive(false);
        onProductInspected?.(p);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, onProductInspected]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevMsg('');
    const res = await fetch(`/api/v1/products/${product.id}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: revName, rating: revRating, comment: revComment }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRevMsg(data.error || 'Could not submit review.');
      return;
    }
    setReviews((prev) => [
      {
        id: data.id,
        user_name: revName,
        rating: revRating,
        comment: revComment,
        verified_purchase: data.verified ? 1 : 0,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
    setRevName('');
    setRevComment('');
    setRevMsg(lang === 'bn' ? 'আপনার রিভিউ যুক্ত হয়েছে।' : 'Review published.');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[520px] rounded-lg border border-white/10 bg-[#131418]" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#F5F0E7]">
          {lang === 'bn' ? 'পোশাকটি পাওয়া যায়নি' : 'Garment Not Found'}
        </h1>
        <button
          type="button"
          onClick={onBack}
          className="rounded-md bg-[#D6C19A] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#E4D2AF] cursor-pointer"
        >
          {lang === 'bn' ? 'ক্যাটালগে ফিরুন' : 'Back to Catalogue'}
        </button>
      </div>
    );
  }

  const sizes = JSON.parse(product.sizes_json || '["M"]') as string[];
  const colors = JSON.parse(product.colors_json || '["Obsidian"]') as string[];
  const galleryKeys = Array.from(
    new Set([product.media_key, ...(JSON.parse(product.images_json || '[]') as string[])].filter(Boolean))
  );
  const sizeChart = JSON.parse(product.size_chart_json || '{"unit":"inches","rows":[]}') as {
    unit: string;
    rows: Array<Record<string, string>>;
  };
  const wished = wishlistIds.has(product.id);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '4.9';

  return (
    <article className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[#C8B69E] hover:text-[#F5F0E7] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{lang === 'bn' ? 'ক্যাটালগে ফিরুন' : 'Back to Shop'}</span>
        </button>
        <div className="flex items-center gap-2 font-mono-tabular text-[#C8B69E]">
          <span>{product.category}</span>
          <span>/</span>
          <span className="text-[#D6C19A] font-semibold">{product.sku}</span>
        </div>
      </div>

      {/* Top PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Zoomable Main Frame & Thumbnails */}
        <div className="lg:col-span-6 space-y-3">
          <OptimizedImage
            src={resolveProductMedia(activeMediaKey || product.media_key)}
            alt={lang === 'bn' ? product.name_bn : product.name}
            aspectRatio="4/3"
            priority={true}
            onClick={() => setZoomActive((z) => !z)}
            containerClassName="cursor-zoom-in rounded-lg border border-white/10"
            className={`transition-transform duration-300 ${
              zoomActive ? 'scale-135' : 'scale-100 hover:scale-105'
            }`}
          >
            <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded border border-white/20 bg-[#0A0B0D]/85 px-2.5 py-1 text-[11px] text-[#F5F0E7] shadow-md">
              <ZoomIn className="h-3.5 w-3.5 text-[#D6C19A]" />
              {zoomActive ? (lang === 'bn' ? 'রিসেট জুম' : 'Reset Zoom') : lang === 'bn' ? 'জুম করুন' : 'Tap to Zoom'}
            </span>
            {product.discount_pct > 0 && (
              <span className="absolute top-3 left-3 z-10 rounded bg-[#0A0B0D]/90 border border-[#D6C19A]/40 px-2.5 py-1 text-xs font-semibold font-mono-tabular text-[#D6C19A] shadow-md">
                -{product.discount_pct}% OFF
              </span>
            )}
          </OptimizedImage>

          {galleryKeys.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5">
              {galleryKeys.slice(0, 4).map((mKey, i) => (
                <button
                  key={`${mKey}-${i}`}
                  type="button"
                  onClick={() => setActiveMediaKey(mKey)}
                  className={`aspect-[4/3] overflow-hidden rounded border transition-colors cursor-pointer bg-[#0B0C0F] ${
                    activeMediaKey === mKey
                      ? 'border-[#D6C19A] ring-1 ring-[#D6C19A]'
                      : 'border-white/10 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveProductMedia(mKey)}
                    alt={`${product.name} view ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Buying Decisions */}
        <div className="lg:col-span-6 space-y-5 rounded-lg border border-white/10 bg-[#131418] p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="uppercase tracking-[0.16em] text-[#D6C19A] font-medium">
                {product.brand_name || 'Swapno Kutheir Atelier'} · {product.category}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[#F5F0E7] font-medium">
                <Star className="h-3.5 w-3.5 fill-[#D6C19A] text-[#D6C19A]" />
                {avgRating} ({reviews.length} {lang === 'bn' ? 'রিভিউ' : 'reviews'})
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F0E7] leading-tight">
              {lang === 'bn' ? product.name_bn : product.name}
            </h1>
            <p className="text-sm text-[#C8B69E] leading-relaxed">
              {lang === 'bn' ? product.description_bn : product.description}
            </p>
          </div>

          {/* Price & Stock */}
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-white/10 py-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono-tabular text-3xl font-semibold text-[#F5F0E7]">
                BDT {product.price_bdt.toLocaleString()}
              </span>
              {product.compare_at_bdt && product.compare_at_bdt > product.price_bdt && (
                <span className="font-mono-tabular text-base text-[#8E867B] line-through">
                  BDT {product.compare_at_bdt.toLocaleString()}
                </span>
              )}
            </div>
            <span
              className={`rounded border px-2.5 py-1 text-xs font-mono-tabular font-medium ${
                product.stock_qty > 5
                  ? 'border-[#4CC38A]/35 bg-[#4CC38A]/10 text-[#4CC38A]'
                  : product.stock_qty > 0
                  ? 'border-[#E5A952]/45 bg-[#E5A952]/10 text-[#E5A952]'
                  : 'border-[#E0736D]/40 bg-[#E0736D]/10 text-[#E0736D]'
              }`}
            >
              {product.stock_qty > 0
                ? `${product.stock_qty} ${lang === 'bn' ? 'পিস স্টকে আছে' : 'units ready'}`
                : lang === 'bn'
                ? 'স্টক শেষ'
                : 'Sold Out'}
            </span>
          </div>

          {/* Color Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#C8B69E]">
              {lang === 'bn' ? 'রঙ নির্বাচন:' : 'Colorway:'}{' '}
              <strong className="text-[#F5F0E7]">{selectedColor}</strong>
            </span>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`rounded border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                    selectedColor === c
                      ? 'border-[#D6C19A] bg-[#D6C19A] text-[#0A0B0D] font-semibold'
                      : 'border-white/15 bg-[#0B0C0F] text-[#C8B69E] hover:border-[#D6C19A]/50 hover:text-[#F5F0E7]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#C8B69E]">
                {lang === 'bn' ? 'সাইজ:' : 'Size:'}{' '}
                <strong className="text-[#F5F0E7] font-mono-tabular">{selectedSize}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#D6C19A] hover:underline cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5 text-[#D6C19A]" />
                <span>{lang === 'bn' ? 'ইন্টারেক্টিভ সাইজ গাইড' : 'Interactive Size Guide'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`min-w-[44px] rounded border px-3 py-2 text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                    selectedSize === s
                      ? 'border-[#D6C19A] bg-[#D6C19A] text-[#0A0B0D]'
                      : 'border-white/15 bg-[#0B0C0F] text-[#F5F0E7] hover:border-[#D6C19A]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Actions: Add to Bag + Buy Now + Try-On + Wishlist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={product.stock_qty <= 0}
              onClick={() => onAddToBag(product, selectedSize, selectedColor)}
              className="rounded-md border border-[#D6C19A]/55 bg-[#1A1C22] px-5 py-3 text-sm font-semibold text-[#F5F0E7] hover:border-[#D6C19A] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'শপিং ব্যাগে যোগ করুন' : 'Add to Shopping Bag'}
            </button>
            <button
              type="button"
              disabled={product.stock_qty <= 0}
              onClick={() => onBuyNow(product, selectedSize, selectedColor)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D6C19A] px-5 py-3 text-sm font-semibold text-[#0A0B0D] hover:bg-[#E4D2AF] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Zap className="h-4 w-4" />
              <span>{lang === 'bn' ? 'এখনই অর্ডার করুন' : 'Buy Now'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onOpenTryOn(product)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#0B0C0F] px-4 py-2.5 text-xs font-medium text-[#F5F0E7] hover:border-[#D6C19A] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D6C19A]" />
              <span>{lang === 'bn' ? 'AI ভার্চুয়াল ট্রাই-অন' : 'Open AI Virtual Try-On'}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-4 py-2.5 text-xs font-medium cursor-pointer ${
                wished
                  ? 'border-[#D6C19A] bg-[#D6C19A] text-[#0A0B0D] font-semibold'
                  : 'border-white/15 bg-[#0B0C0F] text-[#F5F0E7] hover:border-[#D6C19A]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-current' : ''}`} />
              <span>{wished ? (lang === 'bn' ? 'সেভ করা হয়েছে' : 'Saved') : lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}</span>
            </button>
          </div>

          {/* Trust & Delivery Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs text-[#C8B69E]">
            <div className="flex items-start gap-2">
              <Truck className="h-4 w-4 text-[#D6C19A] shrink-0 mt-0.5" />
              <span>{product.delivery_info}</span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-[#4CC38A] shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'অরিজিনাল এক্সপোর্ট কোয়ালিটি ও ৭ দিনের সহজ রিটার্ন'
                  : 'Verified Export Quality · 7-Day Easy Returns'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Tabs */}
      <div className="rounded-lg border border-white/10 bg-[#131418] p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3 text-xs font-medium">
          {[
            { id: 'specs', label: lang === 'bn' ? 'ফেব্রিক ও যত্ন' : 'Fabric & Care' },
            { id: 'size', label: lang === 'bn' ? 'সাইজ চার্ট' : 'Size Chart' },
            { id: 'price', label: lang === 'bn' ? 'মূল্য ইতিহাস' : 'Price Transparency' },
            { id: 'reviews', label: `${lang === 'bn' ? 'রিভিউ' : 'Reviews'} (${reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`rounded px-3.5 py-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#D6C19A] text-[#0A0B0D] font-semibold'
                  : 'text-[#C8B69E] hover:text-[#F5F0E7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'specs' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2">
              <span className="block text-xs uppercase tracking-wider text-[#D6C19A] font-semibold">
                {lang === 'bn' ? 'ফেব্রিক ও ম্যাটেরিয়াল' : 'Textile Specification'}
              </span>
              <p className="text-[#F5F0E7]">{product.fabric}</p>
            </div>
            <div className="space-y-2">
              <span className="block text-xs uppercase tracking-wider text-[#D6C19A] font-semibold">
                {lang === 'bn' ? 'যত্ন ও ধোয়ার নির্দেশনা' : 'Care Instructions'}
              </span>
              <p className="text-[#C8B69E]">{product.care_instructions}</p>
            </div>
          </div>
        )}

        {activeTab === 'size' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-tabular">
              <thead>
                <tr className="border-b border-white/15 text-[#D6C19A] uppercase">
                  {sizeChart.rows[0] &&
                    Object.keys(sizeChart.rows[0]).map((col) => (
                      <th key={col} className="py-2 pr-4">
                        {col}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {sizeChart.rows.map((row, idx) => (
                  <tr key={idx} className="border-b border-white/10 text-[#F5F0E7]">
                    {Object.values(row).map((val, cIdx) => (
                      <td key={cIdx} className="py-2.5 pr-4">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'price' && priceSummary && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F5F0E7]">
                <TrendingDown className="h-4 w-4 text-[#D6C19A]" />
                {lang === 'bn' ? '৬ মাসের যাচাইকৃত মূল্য তালিকা' : 'Verified 6-Month Atelier Price Ledger'}
              </span>
              <span className="font-mono-tabular text-[#D6C19A] font-semibold">
                Low: ৳{priceSummary.lowestBdt.toLocaleString()} · High: ৳{priceSummary.highestBdt.toLocaleString()} · Avg: ৳{priceSummary.averageBdt.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {priceHistory.map((pt) => (
                <div key={pt.id} className="rounded border border-white/10 bg-[#0B0C0F] p-3 space-y-1">
                  <div className="font-mono-tabular text-[#D6C19A] font-semibold">
                    BDT {pt.price_bdt.toLocaleString()}
                  </div>
                  <div className="text-[#F5F0E7]">{lang === 'bn' ? pt.note_bn : pt.note}</div>
                  <div className="text-[10px] text-[#8E867B] font-mono-tabular">{pt.recorded_at.slice(0, 10)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {reviews.length === 0 ? (
                <p className="text-xs text-[#C8B69E]">
                  {lang === 'bn' ? 'এখনো কোনো রিভিউ নেই।' : 'No verified reviews yet. Be the first to review this lot.'}
                </p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="rounded border border-white/10 bg-[#0B0C0F] p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F5F0E7]">{r.user_name}</span>
                      <span className="font-mono-tabular text-[#D6C19A]">{'★'.repeat(r.rating)}</span>
                    </div>
                    <p className="text-[#C8B69E] leading-relaxed">{r.comment}</p>
                    {r.verified_purchase === 1 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#4CC38A]">
                        <Check className="h-3 w-3" /> Verified Buyer
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={submitReview} className="lg:col-span-5 rounded border border-white/10 bg-[#0B0C0F] p-4 space-y-3 text-xs">
              <h3 className="font-semibold text-[#F5F0E7]">
                {lang === 'bn' ? 'আপনার মতামত লিখুন' : 'Write a Customer Review'}
              </h3>
              <input
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
                className="w-full rounded border border-white/15 bg-[#1A1C22] px-3 py-2 text-[#F5F0E7] placeholder:text-[#8E867B] focus:border-[#D6C19A] focus:outline-none"
              />
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full rounded border border-white/15 bg-[#1A1C22] px-3 py-2 text-[#F5F0E7] focus:border-[#D6C19A] focus:outline-none"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder={lang === 'bn' ? 'কাপড়ের মান ও সাইজ সম্পর্কে লিখুন...' : 'Share thoughts on fabric GSM, fit & tailoring...'}
                className="w-full rounded border border-white/15 bg-[#1A1C22] px-3 py-2 text-[#F5F0E7] placeholder:text-[#8E867B] focus:border-[#D6C19A] focus:outline-none"
              />
              {revMsg && <p className="text-[#4CC38A] font-medium">{revMsg}</p>}
              <button
                type="submit"
                className="w-full rounded bg-[#D6C19A] py-2 font-semibold text-[#0A0B0D] hover:bg-[#E4D2AF] cursor-pointer"
              >
                {lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Matching Looks / Bundle */}
      {looks.length > 0 && (
        <div className="rounded-lg border border-[#D6C19A]/45 bg-[#131418] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#D6C19A] font-semibold">
              {lang === 'bn' ? 'কমপ্লিট লুক বান্ডেল' : 'Complete Look Bundle'}
            </span>
            <h3 className="font-display text-xl text-[#F5F0E7]">
              {lang === 'bn' ? looks[0].title_bn : looks[0].title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onAddLookBundle(looks[0])}
            className="rounded-md bg-[#D6C19A] px-4 py-2 text-xs font-semibold text-[#0A0B0D] hover:bg-[#E4D2AF] cursor-pointer"
          >
            {lang === 'bn'
              ? `সম্পূর্ণ লুক যোগ করুন (${looks[0].bundle_discount_pct}% সাশ্রয়)`
              : `Add Full Bundle (Save ${looks[0].bundle_discount_pct}%)`}
          </button>
        </div>
      )}

      {/* Frequently Bought Together */}
      {frequentlyBought.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-[#F5F0E7]">
            {lang === 'bn' ? 'একসাথে মানানসই আইটেম' : 'Frequently Bought Together'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {frequentlyBought.map((item) => {
              const sz = (JSON.parse(item.sizes_json || '["M"]') as string[])[0] || 'M';
              const cl = (JSON.parse(item.colors_json || '["Black"]') as string[])[0] || 'Black';
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#131418] p-3"
                >
                  <img
                    src={resolveProductMedia(item.media_key)}
                    alt={item.name}
                    onClick={() => onNavigateProduct(item.slug)}
                    className="h-20 w-16 rounded object-cover shrink-0 cursor-pointer"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => onNavigateProduct(item.slug)}
                      className="text-left text-xs font-semibold text-[#F5F0E7] hover:text-[#D6C19A] line-clamp-1 cursor-pointer"
                    >
                      {lang === 'bn' ? item.name_bn : item.name}
                    </button>
                    <div className="text-xs font-mono-tabular text-[#D6C19A] font-medium">
                      ৳{item.price_bdt.toLocaleString()}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToBag(item, sz, cl)}
                      className="rounded border border-white/15 bg-[#1A1C22] px-2.5 py-1 text-[11px] font-medium text-[#F5F0E7] hover:border-[#D6C19A] cursor-pointer"
                    >
                      + {lang === 'bn' ? 'যোগ করুন' : 'Add Pair'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-[#F5F0E7]">
            {lang === 'bn' ? 'সম্পর্কিত কালেকশন' : 'Related Export Pieces'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {relatedProducts.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onNavigateProduct(rel.slug)}
                className="group overflow-hidden rounded-lg border border-white/10 bg-[#131418] text-left hover:border-[#D6C19A]/60 cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#0B0C0F]">
                  <img
                    src={resolveProductMedia(rel.media_key)}
                    alt={lang === 'bn' ? rel.name_bn : rel.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-xs font-medium text-[#F5F0E7] line-clamp-1">
                    {lang === 'bn' ? rel.name_bn : rel.name}
                  </div>
                  <div className="text-xs font-mono-tabular text-[#D6C19A] font-medium">
                    ৳{rel.price_bdt.toLocaleString()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <SizeGuideModal
          open={sizeGuideOpen}
          lang={lang}
          initialCategory={product.category}
          department={product.department}
          productName={lang === 'bn' ? product.name_bn : product.name}
          availableSizes={sizes}
          selectedSize={selectedSize}
          productSizeChart={sizeChart}
          onSelectSize={(s) => {
            setSelectedSize(s);
            setSizeGuideOpen(false);
          }}
          onClose={() => setSizeGuideOpen(false)}
        />
      )}
    </article>
  );
}
