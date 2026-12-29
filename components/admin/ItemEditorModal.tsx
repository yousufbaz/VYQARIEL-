'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import {
  CONDITIONS,
  CURRENCIES,
  ITEM_STATUSES,
  LIMITS,
  MAX_PHOTOS_PER_ITEM,
  type Currency,
  type ItemCondition,
  type ItemStatus,
} from '@/lib/constants';
import {
  createItem,
  deletePhotoDoc,
  fetchPhotosByIds,
  updateItem,
  uploadPhotoDoc,
} from '@/lib/firestore-service';
import { compressImageInBrowser } from '@/lib/image-compress';
import type { Category, Item, ItemSpec, PhotoDoc } from '@/lib/types';

interface ItemEditorModalProps {
  item: Item | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

export function ItemEditorModal({ item, categories, onClose, onSaved }: ItemEditorModalProps) {
  const { t, locale } = useApp();
  const isEditing = Boolean(item);

  const [titleAr, setTitleAr] = useState(item?.titleAr || '');
  const [titleEn, setTitleEn] = useState(item?.titleEn || '');
  const [categoryId, setCategoryId] = useState(item?.categoryId || categories[0]?.id || '');
  const [descriptionAr, setDescriptionAr] = useState(item?.descriptionAr || '');
  const [descriptionEn, setDescriptionEn] = useState(item?.descriptionEn || '');
  const [price, setPrice] = useState(String(item?.price ?? ''));
  const [currency, setCurrency] = useState<Currency>(item?.currency || 'EGP');
  const [condition, setCondition] = useState<ItemCondition>(item?.condition || 'excellent');
  const [status, setStatus] = useState<ItemStatus>(item?.status || 'available');
  const [featured, setFeatured] = useState<boolean>(item?.featured ?? false);
  const [visible, setVisible] = useState<boolean>(item?.visible ?? true);
  const [specs, setSpecs] = useState<ItemSpec[]>(item?.specs || []);

  const [photos, setPhotos] = useState<PhotoDoc[]>([]);
  const [pendingNewIds, setPendingNewIds] = useState<string[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!item?.photoIds?.length) return;
    let active = true;
    fetchPhotosByIds(item.photoIds).then((loaded) => {
      if (active) setPhotos(loaded);
    });
    return () => {
      active = false;
    };
  }, [item]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const remaining = MAX_PHOTOS_PER_ITEM - photos.length;
    if (remaining <= 0) {
      setError(locale === 'ar' ? `الحد الأقصى ${MAX_PHOTOS_PER_ITEM} صورة للقطعة.` : `Maximum ${MAX_PHOTOS_PER_ITEM} photos per piece.`);
      return;
    }

    setError('');
    setUploading(true);
    try {
      const targetItemId = item?.id || 'draft-upload';
      const batchToUpload = files.slice(0, remaining);
      const uploaded: PhotoDoc[] = [];

      for (let i = 0; i < batchToUpload.length; i++) {
        const compressed = await compressImageInBrowser(batchToUpload[i]);
        const doc = await uploadPhotoDoc({
          itemId: targetItemId,
          targetType: 'item',
          compressed,
          order: photos.length + i,
          altAr: titleAr,
          altEn: titleEn,
        });
        uploaded.push(doc);
      }

      setPhotos((prev) => [...prev, ...uploaded]);
      setPendingNewIds((prev) => [...prev, ...uploaded.map((u) => u.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error.generic);
    } finally {
      setUploading(false);
    }
  };

  const movePhoto = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const removePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    setRemovedPhotoIds((prev) => [...prev, photoId]);
  };

  const addSpecRow = () => {
    if (specs.length >= LIMITS.itemSpecsMax) return;
    setSpecs((prev) => [...prev, { labelAr: '', labelEn: '', valueAr: '', valueEn: '' }]);
  };

  const updateSpec = (idx: number, field: keyof ItemSpec, val: string) => {
    setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: val } : s)));
  };

  const removeSpec = (idx: number) => {
    setSpecs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!titleAr.trim() && !titleEn.trim()) {
      setError(locale === 'ar' ? 'أدخل اسم القطعة بالعربية أو الإنجليزية.' : 'Please enter a piece title.');
      return;
    }

    if (!categoryId) {
      setError(locale === 'ar' ? 'اختر قسماً للقطعة (أنشئ الأقسام الأساسية أولاً).' : 'Select a category first.');
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError(locale === 'ar' ? 'يرجى إدخال سعر صحيح.' : 'Please enter a valid price.');
      return;
    }

    setSaving(true);
    try {
      const orderedPhotoIds = photos.map((p) => p.id);
      const payload = {
        titleAr: titleAr.trim() || titleEn.trim(),
        titleEn: titleEn.trim() || titleAr.trim(),
        categoryId,
        descriptionAr: descriptionAr.trim(),
        descriptionEn: descriptionEn.trim(),
        price: numericPrice,
        currency,
        condition,
        status,
        featured,
        visible,
        specs,
        photoIds: orderedPhotoIds,
        coverPhotoId: orderedPhotoIds[0] || '',
      };

      if (isEditing && item) {
        await updateItem(item.id, payload);
      } else {
        await createItem(payload);
      }

      // Clean up removed photo documents
      for (const pid of removedPhotoIds) {
        await deletePhotoDoc(pid).catch(() => {});
      }

      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error.generic);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    // Clean up newly uploaded orphan photos if user cancels without saving
    for (const pid of pendingNewIds) {
      await deletePhotoDoc(pid).catch(() => {});
    }
    onClose();
  };

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    border: '1px solid var(--border)',
    color: 'var(--fg)',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: 'rgba(8,8,7,0.78)' }}
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6"
        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-strong)' }}
      >
        <div className="flex items-center justify-between gap-4 pb-4 hairline-b">
          <h2 className="font-display text-2xl sm:text-3xl" style={{ color: 'var(--fg)' }}>
            {isEditing ? t.admin.editItem : t.admin.addItem}
          </h2>
          <button
            type="button"
            onClick={handleCancel}
            aria-label={t.admin.cancel}
            className="h-9 w-9 flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--fg-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Titles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'الاسم (عربي)' : 'Title (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={LIMITS.itemTitleMax}
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              className="w-full h-11 px-3.5 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'الاسم (إنجليزي)' : 'Title (English)'}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={LIMITS.itemTitleMax}
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="w-full h-11 px-3.5 text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Category / Price / Currency */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'القسم' : 'Category'}
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-11 px-3 text-sm outline-none"
              style={inputStyle}
            >
              {categories.length === 0 && (
                <option value="">
                  {locale === 'ar' ? 'أنشئ قسماً أولاً' : 'Create a category first'}
                </option>
              )}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.priceLabel}
            </label>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full h-11 px-3.5 text-sm tabular-nums outline-none"
              style={inputStyle}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'العملة' : 'Currency'}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full h-11 px-3 text-sm outline-none"
              style={inputStyle}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Condition / Status / Flags */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.conditionLabel}
            </label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ItemCondition)}
              className="w-full h-11 px-3 text-sm outline-none"
              style={inputStyle}
            >
              {CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {t.conditions[cond]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.statusLabel}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ItemStatus)}
              className="w-full h-11 px-3 text-sm outline-none"
              style={inputStyle}
            >
              {ITEM_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t.statuses[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer" style={{ color: 'var(--fg)' }}>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[#c9ae72]"
            />
            <span>{locale === 'ar' ? 'عرض كقطعة مميزة في الرئيسية' : 'Featured on Home'}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer" style={{ color: 'var(--fg)' }}>
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="w-4 h-4 accent-[#c9ae72]"
            />
            <span>{locale === 'ar' ? 'مرئي للزوار' : 'Visible to visitors'}</span>
          </label>
        </div>

        {/* Descriptions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'الوصف (عربي)' : 'Description (Arabic)'}
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.itemDescMax}
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              className="w-full p-3 text-sm outline-none resize-none"
              style={inputStyle}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {locale === 'ar' ? 'الوصف (إنجليزي)' : 'Description (English)'}
            </label>
            <textarea
              rows={3}
              dir="ltr"
              maxLength={LIMITS.itemDescMax}
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full p-3 text-sm outline-none resize-none"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Photo Manager (compressed < 500 KB, stored as individual Firestore docs) */}
        <div className="space-y-3 pt-4 hairline-t">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
              {locale === 'ar' ? `الصور (${photos.length}/${MAX_PHOTOS_PER_ITEM})` : `Photos (${photos.length}/${MAX_PHOTOS_PER_ITEM})`}
            </span>
            <label
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium cursor-pointer transition-opacity hover:opacity-85"
              style={{ border: '1px solid var(--gold)', color: 'var(--gold)' }}
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{uploading ? t.admin.compressing : t.admin.uploadPhotos}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleUploadFiles}
                className="sr-only"
              />
            </label>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="p-2 space-y-2"
                  style={{ backgroundColor: 'var(--bg-elevated)', border: idx === 0 ? '1px solid var(--gold)' : '1px solid var(--border)' }}
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={photo.dataUrl}
                      alt={`photo ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums" style={{ color: 'var(--fg-soft)' }}>
                    <span>{idx === 0 ? (locale === 'ar' ? 'غلاف' : 'Cover') : `#${idx + 1}`}</span>
                    <span>{Math.round(photo.sizeBytes / 1024)} KB</span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="p-1.5 cursor-pointer disabled:opacity-30"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, 1)}
                      disabled={idx === photos.length - 1}
                      aria-label="Move down"
                      className="p-1.5 cursor-pointer disabled:opacity-30"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      aria-label="Delete photo"
                      className="p-1.5 cursor-pointer"
                      style={{ color: 'var(--status-err)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Specifications */}
        <div className="space-y-3 pt-4 hairline-t">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
              {t.item.specsTitle}
            </span>
            <button
              type="button"
              onClick={addSpecRow}
              disabled={specs.length >= LIMITS.itemSpecsMax}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
              style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{locale === 'ar' ? 'إضافة صف' : 'Add Spec'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {specs.map((spec, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder={locale === 'ar' ? 'المواصفة (عربي)' : 'Label (AR)'}
                  value={spec.labelAr}
                  onChange={(e) => updateSpec(idx, 'labelAr', e.target.value)}
                  className="col-span-3 h-9 px-2.5 text-xs outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder={locale === 'ar' ? 'القيمة (عربي)' : 'Value (AR)'}
                  value={spec.valueAr}
                  onChange={(e) => updateSpec(idx, 'valueAr', e.target.value)}
                  className="col-span-3 h-9 px-2.5 text-xs outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="Label (EN)"
                  value={spec.labelEn}
                  onChange={(e) => updateSpec(idx, 'labelEn', e.target.value)}
                  className="col-span-2 h-9 px-2.5 text-xs outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="Value (EN)"
                  value={spec.valueEn}
                  onChange={(e) => updateSpec(idx, 'valueEn', e.target.value)}
                  className="col-span-3 h-9 px-2.5 text-xs outline-none"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => removeSpec(idx)}
                  aria-label="Remove spec"
                  className="col-span-1 h-9 flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--status-err)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-xs py-2.5 px-3" style={{ border: '1px solid var(--status-err)', color: 'var(--status-err)' }}>
            {error}
          </p>
        )}

        <div className="pt-4 hairline-t flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="h-11 px-6 text-sm cursor-pointer"
            style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
          >
            {t.admin.cancel}
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="h-11 px-8 text-sm font-medium cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            {saving ? '...' : t.admin.save}
          </button>
        </div>
      </form>
    </div>
  );
}
