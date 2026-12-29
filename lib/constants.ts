export const BRAND_NAME = 'VYQARIEL';

// Keep in sync with firestore.rules.
export const ADMIN_EMAIL = 'xblack160@gmail.com';

export const WHATSAPP_NUMBER_RAW = '201035042017';
export const WHATSAPP_NUMBER_DISPLAY = '+20 103 504 2017';

export function getSiteUrl(): string {
  const configured = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export const MAX_PHOTO_BINARY_BYTES = 480 * 1024; // Strictly under 500 KB
export const MAX_PHOTO_DIMENSION = 1600;
export const MAX_PHOTOS_PER_ITEM = 12;

export const CURRENCIES = ['EGP', 'USD', 'AED', 'SAR', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CONDITIONS = ['new', 'like_new', 'excellent', 'good', 'collectible'] as const;
export type ItemCondition = (typeof CONDITIONS)[number];

export const ITEM_STATUSES = ['available', 'reserved', 'sold'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const COVER_KEYS = ['watches', 'phones', 'cars', 'default'] as const;
export type CoverKey = (typeof COVER_KEYS)[number];

export const DEFAULT_COVER_IMAGES: Record<CoverKey, string> = {
  watches: '/images/cat-watches.jpg',
  phones: '/images/cat-phones.jpg',
  cars: '/images/cat-cars.jpg',
  default: '/images/atelier-craft.jpg',
};

export const INITIAL_CATEGORIES = [
  {
    id: 'watches',
    slug: 'watches',
    nameAr: 'الساعات',
    nameEn: 'Timepieces',
    descriptionAr: 'ساعات ميكانيكية وكلاسيكية منتقاة بعناية من أرقى الدور العالمية.',
    descriptionEn: 'Mechanical and dress timepieces curated with quiet precision.',
    coverKey: 'watches' as CoverKey,
    order: 1,
    visible: true,
  },
  {
    id: 'phones',
    slug: 'phones',
    nameAr: 'الهواتف',
    nameEn: 'Devices',
    descriptionAr: 'إصدارات رائدة وتجهيزات فاخرة بحالة استثنائية وتفاصيل موثّقة.',
    descriptionEn: 'Flagship editions and refined devices in documented condition.',
    coverKey: 'phones' as CoverKey,
    order: 2,
    visible: true,
  },
  {
    id: 'cars',
    slug: 'cars',
    nameAr: 'السيارات',
    nameEn: 'Automobiles',
    descriptionAr: 'سيارات مختارة ذات طابع خاص وحضور هندسي متزن.',
    descriptionEn: 'Selected automobiles defined by engineering poise and lineage.',
    coverKey: 'cars' as CoverKey,
    order: 3,
    visible: true,
  },
];

// Validation bounds — keep in sync with firestore.rules
export const LIMITS = {
  categorySlugMax: 64,
  categoryNameMax: 80,
  categoryDescMax: 300,
  itemTitleMax: 120,
  itemDescMax: 2000,
  itemSpecsMax: 20,
  specLabelMax: 60,
  specValueMax: 160,
  photoAltMax: 200,
  photoDataUrlMax: 700000,
  reviewAuthorMin: 2,
  reviewAuthorMax: 60,
  reviewCommentMin: 5,
  reviewCommentMax: 600,
  messageNameMin: 2,
  messageNameMax: 80,
  messagePhoneMax: 30,
  messageSubjectMin: 2,
  messageSubjectMax: 120,
  messageBodyMin: 5,
  messageBodyMax: 1200,
} as const;

export function buildWhatsAppUrl(params: {
  itemName?: string;
  itemUrl?: string;
  customMessage?: string;
}): string {
  let message = params.customMessage ?? '';
  if (!message) {
    if (params.itemName) {
      const linkPart = params.itemUrl ? `\nالرابط: ${params.itemUrl}` : '';
      message = `السلام عليكم، أستفسر عن "${params.itemName}" المعروض في VYQARIEL.${linkPart}`;
    } else {
      message = 'السلام عليكم، أود التواصل بخصوص مقتنيات VYQARIEL.';
    }
  }
  return `https://wa.me/${WHATSAPP_NUMBER_RAW}?text=${encodeURIComponent(message)}`;
}

export function formatPrice(amount: number, currency: Currency, lang: 'ar' | 'en'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toLocaleString()} ${currency}`;
  }
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s\-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, LIMITS.categorySlugMax);
}

export function isSafeImageSrc(src: string | undefined | null): boolean {
  if (!src) return false;
  if (src.startsWith('/images/')) return true;
  if (/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) return true;
  return false;
}
