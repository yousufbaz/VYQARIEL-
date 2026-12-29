'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { COVER_KEYS, LIMITS, sanitizeSlug, type CoverKey } from '@/lib/constants';
import {
  createCategory,
  deleteCategory,
  deletePhotoDoc,
  seedInitialCategories,
  updateCategory,
  uploadPhotoDoc,
} from '@/lib/firestore-service';
import { compressImageInBrowser } from '@/lib/image-compress';
import type { Category } from '@/lib/types';

interface CategoriesManagerProps {
  categories: Category[];
  onRefresh: () => void;
}

export function CategoriesManager({ categories, onRefresh }: CategoriesManagerProps) {
  const { t, locale } = useApp();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);

  const [slug, setSlug] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [coverKey, setCoverKey] = useState<CoverKey>('default');
  const [coverPhotoId, setCoverPhotoId] = useState('');
  const [order, setOrder] = useState('1');
  const [visible, setVisible] = useState(true);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setSlug('');
    setNameAr('');
    setNameEn('');
    setDescAr('');
    setDescEn('');
    setCoverKey('default');
    setCoverPhotoId('');
    setOrder(String(categories.length + 1));
    setVisible(true);
    setStatusMsg('');
  };

  const openEdit = (cat: Category) => {
    setCreating(false);
    setEditing(cat);
    setSlug(cat.slug);
    setNameAr(cat.nameAr);
    setNameEn(cat.nameEn);
    setDescAr(cat.descriptionAr);
    setDescEn(cat.descriptionEn);
    setCoverKey(cat.coverKey);
    setCoverPhotoId(cat.coverPhotoId || '');
    setOrder(String(cat.order));
    setVisible(cat.visible);
    setStatusMsg('');
  };

  const closeForm = () => {
    setEditing(null);
    setCreating(false);
  };

  const handleSeed = async () => {
    setBusy(true);
    try {
      await seedInitialCategories();
      setStatusMsg(t.admin.seedSuccess);
      onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : t.error.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const compressed = await compressImageInBrowser(file);
      const doc = await uploadPhotoDoc({
        itemId: editing?.id || 'category-cover',
        targetType: 'category',
        compressed,
        order: 0,
        altAr: nameAr,
        altEn: nameEn,
      });
      setCoverPhotoId(doc.id);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : t.error.generic);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg('');
    try {
      const payload = {
        slug: sanitizeSlug(slug || nameEn || 'category'),
        nameAr: nameAr.trim() || nameEn.trim(),
        nameEn: nameEn.trim() || nameAr.trim(),
        descriptionAr: descAr.trim(),
        descriptionEn: descEn.trim(),
        coverKey,
        coverPhotoId,
        order: Number(order) || 0,
        visible,
      };
      if (editing) {
        await updateCategory(editing.id, payload);
      } else {
        await createCategory(payload);
      }
      closeForm();
      onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : t.error.generic);
    } finally {
      setBusy(false);
    }
  };

  const toggleVisible = async (cat: Category) => {
    await updateCategory(cat.id, { visible: !cat.visible });
    onRefresh();
  };

  const handleDelete = async (cat: Category) => {
    if (cat.coverPhotoId) {
      await deletePhotoDoc(cat.coverPhotoId).catch(() => {});
    }
    await deleteCategory(cat.id);
    setConfirmDeleteId(null);
    onRefresh();
  };

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    border: '1px solid var(--border)',
    color: 'var(--fg)',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreate}
            className="h-10 px-5 inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            <Plus className="w-4 h-4" />
            <span>{t.admin.addCategory}</span>
          </button>

          {categories.length === 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="h-10 px-5 text-xs cursor-pointer"
              style={{ border: '1px solid var(--gold)', color: 'var(--gold)' }}
            >
              {t.admin.seedCategoriesBtn}
            </button>
          )}
        </div>
        {statusMsg && (
          <p className="text-xs" style={{ color: 'var(--gold)' }}>
            {statusMsg}
          </p>
        )}
      </div>

      {(creating || editing) && (
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-strong)' }}
        >
          <h3 className="font-display text-2xl" style={{ color: 'var(--fg)' }}>
            {editing ? t.admin.editCategory : t.admin.addCategory}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              maxLength={LIMITS.categoryNameMax}
              placeholder={locale === 'ar' ? 'اسم القسم (عربي)' : 'Name (AR)'}
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              className="h-10 px-3 text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="text"
              dir="ltr"
              required
              maxLength={LIMITS.categoryNameMax}
              placeholder="Name (EN)"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="h-10 px-3 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              dir="ltr"
              disabled={Boolean(editing)}
              placeholder="slug (e.g. pens)"
              value={slug}
              onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
              className="h-10 px-3 text-sm outline-none disabled:opacity-60"
              style={inputStyle}
            />
            <select
              value={coverKey}
              onChange={(e) => setCoverKey(e.target.value as CoverKey)}
              className="h-10 px-3 text-sm outline-none"
              style={inputStyle}
            >
              {COVER_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              max="999"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              placeholder="Order"
              className="h-10 px-3 text-sm tabular-nums outline-none"
              style={inputStyle}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              maxLength={LIMITS.categoryDescMax}
              placeholder={locale === 'ar' ? 'وصف قصير (عربي)' : 'Description (AR)'}
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              className="h-10 px-3 text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="text"
              dir="ltr"
              maxLength={LIMITS.categoryDescMax}
              placeholder="Short description (EN)"
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              className="h-10 px-3 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label
              className="inline-flex items-center gap-2 px-3 py-2 text-xs cursor-pointer"
              style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{coverPhotoId ? (locale === 'ar' ? 'تغيير صورة الغلاف' : 'Replace cover') : (locale === 'ar' ? 'رفع غلاف مخصص' : 'Upload custom cover')}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadCover} className="sr-only" />
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--fg)' }}>
              <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="accent-[#c9ae72]" />
              <span>{locale === 'ar' ? 'مرئي' : 'Visible'}</span>
            </label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="h-10 px-6 text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
            >
              {t.admin.save}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="h-10 px-5 text-xs cursor-pointer"
              style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
            >
              {t.admin.cancel}
            </button>
          </div>
        </form>
      )}

      {categories.length === 0 ? (
        <p className="py-12 text-center text-sm" style={{ color: 'var(--fg-soft)' }}>
          {t.admin.noData}
        </p>
      ) : (
        <div className="divide-y hairline-t hairline-b" style={{ borderColor: 'var(--border)' }}>
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="py-4 flex flex-wrap items-center justify-between gap-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="space-y-1">
                <p className="text-base font-medium" style={{ color: 'var(--fg)' }}>
                  {locale === 'ar' ? cat.nameAr : cat.nameEn}
                  <span className="text-xs mx-2" style={{ color: 'var(--fg-soft)' }}>
                    {cat.slug}
                  </span>
                  {!cat.visible && (
                    <span className="text-xs" style={{ color: 'var(--status-warn)' }}>
                      · {locale === 'ar' ? 'مخفي' : 'Hidden'}
                    </span>
                  )}
                </p>
                <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                  {locale === 'ar' ? cat.descriptionAr : cat.descriptionEn}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleVisible(cat)}
                  aria-label={cat.visible ? t.admin.hide : t.admin.show}
                  className="p-2 cursor-pointer"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {cat.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  aria-label={t.admin.editCategory}
                  className="p-2 cursor-pointer"
                  style={{ color: 'var(--gold)' }}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {confirmDeleteId === cat.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="px-2.5 py-1 text-xs cursor-pointer"
                      style={{ backgroundColor: 'var(--status-err)', color: '#fff' }}
                    >
                      {t.admin.yesDelete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 text-xs cursor-pointer"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {t.admin.keepIt}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(cat.id)}
                    aria-label={t.admin.delete}
                    className="p-2 cursor-pointer"
                    style={{ color: 'var(--status-err)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
