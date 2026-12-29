'use client';

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  INITIAL_CATEGORIES,
  LIMITS,
  MAX_PHOTOS_PER_ITEM,
  sanitizeSlug,
  type CoverKey,
  type Currency,
  type ItemCondition,
  type ItemStatus,
} from './constants';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import type { CompressedPhoto } from './image-compress';
import type { Category, ContactMessage, Item, ItemSpec, PhotoDoc, Review, ReviewStatus } from './types';

// Session-level photo cache to keep Firestore free-tier read usage minimal.
const photoCache = new Map<string, PhotoDoc>();

export function clearPhotoCache(photoId?: string) {
  if (photoId) {
    photoCache.delete(photoId);
  } else {
    photoCache.clear();
  }
}

export function isCurrentUserAdmin(): boolean {
  const user = auth.currentUser;
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );
}

// =====================================================================
// Categories
// =====================================================================

export async function fetchVisibleCategories(): Promise<Category[]> {
  try {
    const q = query(
      collection(db, 'categories'),
      where('visible', '==', true),
      orderBy('order', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function seedInitialCategories(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of INITIAL_CATEGORIES) {
    const ref = doc(db, 'categories', cat.id);
    batch.set(
      ref,
      {
        slug: cat.slug,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        coverKey: cat.coverKey,
        coverPhotoId: '',
        order: cat.order,
        visible: cat.visible,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'categories');
  }
}

export interface CategoryPayload {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  coverKey: CoverKey;
  coverPhotoId?: string;
  order: number;
  visible: boolean;
}

export async function createCategory(payload: CategoryPayload): Promise<string> {
  const cleanSlug = sanitizeSlug(payload.slug || payload.nameEn || 'category') || `cat-${Date.now()}`;
  const docId = cleanSlug;
  try {
    await setDoc(doc(db, 'categories', docId), {
      slug: cleanSlug,
      nameAr: payload.nameAr.trim().slice(0, LIMITS.categoryNameMax),
      nameEn: payload.nameEn.trim().slice(0, LIMITS.categoryNameMax),
      descriptionAr: payload.descriptionAr.trim().slice(0, LIMITS.categoryDescMax),
      descriptionEn: payload.descriptionEn.trim().slice(0, LIMITS.categoryDescMax),
      coverKey: payload.coverKey,
      coverPhotoId: (payload.coverPhotoId || '').slice(0, 128),
      order: Math.max(0, Math.min(999, Math.round(Number(payload.order) || 0))),
      visible: Boolean(payload.visible),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `categories/${docId}`);
  }
}

export async function updateCategory(categoryId: string, payload: Partial<CategoryPayload>): Promise<void> {
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (payload.slug !== undefined) updateData.slug = sanitizeSlug(payload.slug) || categoryId;
  if (payload.nameAr !== undefined) updateData.nameAr = payload.nameAr.trim().slice(0, LIMITS.categoryNameMax);
  if (payload.nameEn !== undefined) updateData.nameEn = payload.nameEn.trim().slice(0, LIMITS.categoryNameMax);
  if (payload.descriptionAr !== undefined) updateData.descriptionAr = payload.descriptionAr.trim().slice(0, LIMITS.categoryDescMax);
  if (payload.descriptionEn !== undefined) updateData.descriptionEn = payload.descriptionEn.trim().slice(0, LIMITS.categoryDescMax);
  if (payload.coverKey !== undefined) updateData.coverKey = payload.coverKey;
  if (payload.coverPhotoId !== undefined) updateData.coverPhotoId = payload.coverPhotoId.slice(0, 128);
  if (payload.order !== undefined) updateData.order = Math.max(0, Math.min(999, Math.round(Number(payload.order) || 0)));
  if (payload.visible !== undefined) updateData.visible = Boolean(payload.visible);

  try {
    await updateDoc(doc(db, 'categories', categoryId), updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `categories/${categoryId}`);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// =====================================================================
// Items
// =====================================================================

function sanitizeSpecs(specs: ItemSpec[]): ItemSpec[] {
  return specs
    .slice(0, LIMITS.itemSpecsMax)
    .map((s) => ({
      labelAr: (s.labelAr || '').trim().slice(0, LIMITS.specLabelMax),
      labelEn: (s.labelEn || '').trim().slice(0, LIMITS.specLabelMax),
      valueAr: (s.valueAr || '').trim().slice(0, LIMITS.specValueMax),
      valueEn: (s.valueEn || '').trim().slice(0, LIMITS.specValueMax),
    }))
    .filter((s) => s.labelAr || s.labelEn || s.valueAr || s.valueEn);
}

export async function fetchVisibleItems(maxCount = 80): Promise<Item[]> {
  try {
    const q = query(
      collection(db, 'items'),
      where('visible', '==', true),
      orderBy('createdAt', 'desc'),
      limit(Math.min(maxCount, 120)),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'items');
  }
}

export async function fetchFeaturedItems(maxCount = 6): Promise<Item[]> {
  try {
    const q = query(
      collection(db, 'items'),
      where('visible', '==', true),
      where('featured', '==', true),
      orderBy('createdAt', 'desc'),
      limit(Math.min(maxCount, 24)),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'items');
  }
}

export async function fetchItemById(itemId: string): Promise<Item | null> {
  if (!itemId || !/^[a-zA-Z0-9_\-]+$/.test(itemId)) return null;
  try {
    const snap = await getDoc(doc(db, 'items', itemId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Item, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `items/${itemId}`);
  }
}

export async function fetchAllItemsAdmin(): Promise<Item[]> {
  try {
    const q = query(collection(db, 'items'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'items');
  }
}

export interface ItemPayload {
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
  photoIds?: string[];
  coverPhotoId?: string;
}

export async function createItem(payload: ItemPayload): Promise<string> {
  const cleanPhotoIds = (payload.photoIds || []).slice(0, MAX_PHOTOS_PER_ITEM);
  try {
    const ref = await addDoc(collection(db, 'items'), {
      titleAr: payload.titleAr.trim().slice(0, LIMITS.itemTitleMax),
      titleEn: payload.titleEn.trim().slice(0, LIMITS.itemTitleMax),
      categoryId: payload.categoryId,
      descriptionAr: payload.descriptionAr.trim().slice(0, LIMITS.itemDescMax),
      descriptionEn: payload.descriptionEn.trim().slice(0, LIMITS.itemDescMax),
      price: Math.max(0, Math.min(1_000_000_000, Number(payload.price) || 0)),
      currency: payload.currency,
      condition: payload.condition,
      featured: Boolean(payload.featured),
      visible: Boolean(payload.visible),
      status: payload.status,
      specs: sanitizeSpecs(payload.specs),
      photoIds: cleanPhotoIds,
      coverPhotoId: payload.coverPhotoId || cleanPhotoIds[0] || '',
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'items');
  }
}

export async function updateItem(itemId: string, payload: Partial<ItemPayload>): Promise<void> {
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (payload.titleAr !== undefined) updateData.titleAr = payload.titleAr.trim().slice(0, LIMITS.itemTitleMax);
  if (payload.titleEn !== undefined) updateData.titleEn = payload.titleEn.trim().slice(0, LIMITS.itemTitleMax);
  if (payload.categoryId !== undefined) updateData.categoryId = payload.categoryId;
  if (payload.descriptionAr !== undefined) updateData.descriptionAr = payload.descriptionAr.trim().slice(0, LIMITS.itemDescMax);
  if (payload.descriptionEn !== undefined) updateData.descriptionEn = payload.descriptionEn.trim().slice(0, LIMITS.itemDescMax);
  if (payload.price !== undefined) updateData.price = Math.max(0, Math.min(1_000_000_000, Number(payload.price) || 0));
  if (payload.currency !== undefined) updateData.currency = payload.currency;
  if (payload.condition !== undefined) updateData.condition = payload.condition;
  if (payload.featured !== undefined) updateData.featured = Boolean(payload.featured);
  if (payload.visible !== undefined) updateData.visible = Boolean(payload.visible);
  if (payload.status !== undefined) updateData.status = payload.status;
  if (payload.specs !== undefined) updateData.specs = sanitizeSpecs(payload.specs);
  if (payload.photoIds !== undefined) {
    const cleanIds = payload.photoIds.slice(0, MAX_PHOTOS_PER_ITEM);
    updateData.photoIds = cleanIds;
    updateData.coverPhotoId = payload.coverPhotoId ?? cleanIds[0] ?? '';
  } else if (payload.coverPhotoId !== undefined) {
    updateData.coverPhotoId = payload.coverPhotoId;
  }

  try {
    await updateDoc(doc(db, 'items', itemId), updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `items/${itemId}`);
  }
}

export async function deleteItemAndPhotos(item: Item): Promise<void> {
  const batch = writeBatch(db);
  for (const photoId of item.photoIds || []) {
    batch.delete(doc(db, 'photos', photoId));
    clearPhotoCache(photoId);
  }
  batch.delete(doc(db, 'items', item.id));
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `items/${item.id}`);
  }
}

// =====================================================================
// Photos (Stored individually as compressed < 500 KB Firestore docs)
// =====================================================================

export async function fetchPhotoById(photoId: string): Promise<PhotoDoc | null> {
  if (!photoId || !/^[a-zA-Z0-9_\-]+$/.test(photoId)) return null;
  const cached = photoCache.get(photoId);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'photos', photoId));
    if (!snap.exists()) return null;
    const photo = { id: snap.id, ...(snap.data() as Omit<PhotoDoc, 'id'>) };
    photoCache.set(photoId, photo);
    return photo;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `photos/${photoId}`);
  }
}

export async function fetchPhotosByIds(photoIds: string[]): Promise<PhotoDoc[]> {
  const uniqueIds = Array.from(new Set(photoIds.filter(Boolean))).slice(0, MAX_PHOTOS_PER_ITEM);
  if (!uniqueIds.length) return [];
  const results = await Promise.all(uniqueIds.map((id) => fetchPhotoById(id).catch(() => null)));
  const map = new Map<string, PhotoDoc>();
  for (const photo of results) {
    if (photo) map.set(photo.id, photo);
  }
  return photoIds.map((id) => map.get(id)).filter((p): p is PhotoDoc => Boolean(p));
}

export async function uploadPhotoDoc(params: {
  itemId: string;
  targetType: 'item' | 'category';
  compressed: CompressedPhoto;
  order: number;
  altAr?: string;
  altEn?: string;
}): Promise<PhotoDoc> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول أولاً.');

  try {
    const payload = {
      itemId: params.itemId.slice(0, 128),
      targetType: params.targetType,
      dataUrl: params.compressed.dataUrl,
      mimeType: params.compressed.mimeType,
      sizeBytes: params.compressed.sizeBytes,
      width: params.compressed.width,
      height: params.compressed.height,
      order: Math.max(0, Math.min(100, Math.round(params.order))),
      altAr: (params.altAr || '').trim().slice(0, LIMITS.photoAltMax),
      altEn: (params.altEn || '').trim().slice(0, LIMITS.photoAltMax),
      ownerUid: uid,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'photos'), payload);
    const created: PhotoDoc = {
      id: ref.id,
      ...payload,
      createdAt: null,
    };
    photoCache.set(ref.id, created);
    return created;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'photos');
  }
}

export async function deletePhotoDoc(photoId: string): Promise<void> {
  clearPhotoCache(photoId);
  try {
    await deleteDoc(doc(db, 'photos', photoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `photos/${photoId}`);
  }
}

export async function updatePhotoOrder(photoId: string, order: number): Promise<void> {
  try {
    await updateDoc(doc(db, 'photos', photoId), {
      order: Math.max(0, Math.min(100, Math.round(order))),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `photos/${photoId}`);
  }
}

// =====================================================================
// Reviews (Public sees only approved; new submissions start as pending)
// =====================================================================

export async function fetchApprovedReviews(itemId: string): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('itemId', '==', itemId),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(params: {
  itemId: string;
  authorName: string;
  rating: number;
  comment: string;
  clientFingerprint: string;
}): Promise<void> {
  const cleanRating = Math.max(1, Math.min(5, Math.round(params.rating)));
  try {
    await addDoc(collection(db, 'reviews'), {
      itemId: params.itemId.slice(0, 128),
      authorName: params.authorName.trim().slice(0, LIMITS.reviewAuthorMax),
      rating: cleanRating,
      comment: params.comment.trim().slice(0, LIMITS.reviewCommentMax),
      status: 'pending',
      clientFingerprint: params.clientFingerprint.slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'reviews');
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

async function recalculateItemRating(itemId: string): Promise<void> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('itemId', '==', itemId),
      where('status', '==', 'approved'),
      limit(200),
    );
    const snap = await getDocs(q);
    const ratings = snap.docs.map((d) => Number(d.data().rating) || 0).filter((r) => r >= 1 && r <= 5);
    const count = ratings.length;
    const avg = count > 0 ? Math.round((ratings.reduce((a, b) => a + b, 0) / count) * 10) / 10 : 0;
    await updateDoc(doc(db, 'items', itemId), {
      ratingAvg: avg,
      ratingCount: count,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `items/${itemId}`);
  }
}

export async function moderateReview(
  reviewId: string,
  itemId: string,
  status: ReviewStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      moderatedAt: serverTimestamp(),
    });
    await recalculateItemRating(itemId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReview(reviewId: string, itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await recalculateItemRating(itemId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// =====================================================================
// Contact Messages (Write-only public, Admin read/manage)
// =====================================================================

export async function submitContactMessage(params: {
  name: string;
  phone: string;
  subject: string;
  body: string;
  itemId?: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'messages'), {
      name: params.name.trim().slice(0, LIMITS.messageNameMax),
      phone: params.phone.trim().slice(0, LIMITS.messagePhoneMax),
      subject: params.subject.trim().slice(0, LIMITS.messageSubjectMax),
      body: params.body.trim().slice(0, LIMITS.messageBodyMax),
      itemId: (params.itemId || '').slice(0, 128),
      status: 'unread',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'messages');
  }
}

export async function fetchAllMessagesAdmin(): Promise<ContactMessage[]> {
  try {
    const q = query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'messages');
  }
}

export async function markMessageStatus(messageId: string, status: 'read' | 'unread'): Promise<void> {
  try {
    await updateDoc(doc(db, 'messages', messageId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `messages/${messageId}`);
  }
}

export async function deleteMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'messages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `messages/${messageId}`);
  }
}
