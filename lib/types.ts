import type { Timestamp } from 'firebase/firestore';
import type { CoverKey, Currency, ItemCondition, ItemStatus } from './constants';

export type Locale = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface Category {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  coverKey: CoverKey;
  coverPhotoId: string;
  order: number;
  visible: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ItemSpec {
  labelAr: string;
  labelEn: string;
  valueAr: string;
  valueEn: string;
}

export interface Item {
  id: string;
  titleAr: string;
  titleEn: string;
  categoryId: string;
  descriptionAr: string;
  descriptionEn: string;
  price: number;
  currency: Currency;
  condition: ItemCondition;
  featured: boolean;
  visible: boolean;
  status: ItemStatus;
  specs: ItemSpec[];
  photoIds: string[];
  coverPhotoId: string;
  ratingAvg: number;
  ratingCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PhotoDoc {
  id: string;
  itemId: string;
  targetType: 'item' | 'category';
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  width: number;
  height: number;
  order: number;
  altAr: string;
  altEn: string;
  ownerUid: string;
  createdAt?: Timestamp | null;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  id: string;
  itemId: string;
  authorName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  clientFingerprint: string;
  createdAt?: Timestamp | null;
  moderatedAt?: Timestamp | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  subject: string;
  body: string;
  itemId: string;
  status: 'unread' | 'read';
  createdAt?: Timestamp | null;
}
