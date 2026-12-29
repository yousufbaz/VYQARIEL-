'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, LogOut, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { ItemEditorModal } from '@/components/admin/ItemEditorModal';
import { MessagesManager } from '@/components/admin/MessagesManager';
import { ReviewsManager } from '@/components/admin/ReviewsManager';
import { PageShell } from '@/components/shared/MotionPrimitives';
import { formatPrice } from '@/lib/constants';
import {
  deleteItemAndPhotos,
  fetchAllCategoriesAdmin,
  fetchAllItemsAdmin,
  fetchAllMessagesAdmin,
  fetchAllReviewsAdmin,
  updateItem,
} from '@/lib/firestore-service';
import type { Category, ContactMessage, Item, Review } from '@/lib/types';

type AdminTab = 'items' | 'categories' | 'reviews' | 'messages';

export function AdminDashboardClient() {
  const { t, locale, user, authReady, isAdmin, signInWithGoogle, signOutUser } = useApp();
  const [tab, setTab] = useState<AdminTab>('items');
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [dataError, setDataError] = useState('');

  const refreshAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setDataError('');
    try {
      const [cats, allItems, allReviews, allMessages] = await Promise.all([
        fetchAllCategoriesAdmin(),
        fetchAllItemsAdmin(),
        fetchAllReviewsAdmin(),
        fetchAllMessagesAdmin(),
      ]);
      setCategories(cats);
      setItems(allItems);
      setReviews(allReviews);
      setMessages(allMessages);
    } catch {
      setDataError(t.error.generic);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, t.error.generic]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    Promise.all([
      fetchAllCategoriesAdmin(),
      fetchAllItemsAdmin(),
      fetchAllReviewsAdmin(),
      fetchAllMessagesAdmin(),
    ])
      .then(([cats, allItems, allReviews, allMessages]) => {
        if (!active) return;
        setCategories(cats);
        setItems(allItems);
        setReviews(allReviews);
        setMessages(allMessages);
      })
      .catch(() => {
        if (active) setDataError(t.error.generic);
      });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin, t.error.generic]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t.error.generic);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-36 pb-24 text-center">
        <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
          ...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <PageShell className="max-w-lg mx-auto px-5 sm:px-8 pt-36 pb-24">
        <div
          className="p-8 sm:p-10 text-center space-y-6"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <ShieldCheck className="w-8 h-8 mx-auto" strokeWidth={1.3} style={{ color: 'var(--gold)' }} />
          <div className="space-y-2">
            <h1 className="font-display text-3xl" style={{ color: 'var(--fg)' }}>
              {t.admin.signInTitle}
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              {t.admin.signInBody}
            </p>
          </div>
          {authError && (
            <p className="text-xs" style={{ color: 'var(--status-err)' }}>
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={handleSignIn}
            className="w-full h-12 text-sm font-medium cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            {t.admin.signInBtn}
          </button>
        </div>
      </PageShell>
    );
  }

  if (!isAdmin) {
    return (
      <PageShell className="max-w-lg mx-auto px-5 sm:px-8 pt-36 pb-24">
        <div
          className="p-8 sm:p-10 text-center space-y-6"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h1 className="font-display text-3xl" style={{ color: 'var(--fg)' }}>
            {t.admin.unauthorizedTitle}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
            {t.admin.unauthorizedBody}
          </p>
          <p className="text-xs tabular-nums" dir="ltr" style={{ color: 'var(--fg-soft)' }}>
            {user.email}
          </p>
          <button
            type="button"
            onClick={signOutUser}
            className="h-11 px-6 text-sm cursor-pointer"
            style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
          >
            {t.admin.signOutBtn}
          </button>
        </div>
      </PageShell>
    );
  }

  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const unreadMessagesCount = messages.filter((m) => m.status === 'unread').length;

  const toggleItemVisible = async (item: Item) => {
    await updateItem(item.id, { visible: !item.visible });
    void refreshAll();
  };

  const handleDeleteItem = async (item: Item) => {
    await deleteItemAndPhotos(item);
    setConfirmDeleteId(null);
    void refreshAll();
  };

  return (
    <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-20 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 hairline-b">
        <div className="space-y-2">
          <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
            VYQARIEL
          </p>
          <h1 className="font-display text-3xl sm:text-4xl" style={{ color: 'var(--fg)' }}>
            {t.admin.title}
          </h1>
          <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
            {t.admin.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={signOutUser}
          className="h-10 px-4 inline-flex items-center gap-2 text-xs self-start sm:self-auto cursor-pointer"
          style={{ border: '1px solid var(--border-strong)', color: 'var(--fg)' }}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.admin.signOutBtn}</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.admin.tabs.items, value: items.length },
          { label: t.admin.tabs.categories, value: categories.length },
          { label: t.admin.pendingBadge, value: pendingReviewsCount },
          { label: t.admin.tabs.messages, value: unreadMessagesCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 space-y-1"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--fg-soft)' }}>
              {kpi.label}
            </p>
            <p className="font-display text-3xl tabular-nums" style={{ color: 'var(--gold)' }}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 hairline-b">
        {(['items', 'categories', 'reviews', 'messages'] as AdminTab[]).map((key) => {
          const active = tab === key;
          const badge =
            key === 'reviews' && pendingReviewsCount > 0
              ? ` (${pendingReviewsCount})`
              : key === 'messages' && unreadMessagesCount > 0
                ? ` (${unreadMessagesCount})`
                : '';
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className="px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--gold)' : 'transparent',
                color: active ? 'var(--gold-ink)' : 'var(--fg-muted)',
              }}
            >
              {t.admin.tabs[key]}
              <span className="tabular-nums">{badge}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {dataError && (
        <p
          role="alert"
          className="text-xs py-3 px-4"
          style={{ border: '1px solid var(--status-err)', color: 'var(--status-err)' }}
        >
          {dataError}
        </p>
      )}
      {loading && items.length === 0 && categories.length === 0 ? (
        <div className="h-48 animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
      ) : tab === 'items' ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              className="h-10 px-5 inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
            >
              <Plus className="w-4 h-4" />
              <span>{t.admin.addItem}</span>
            </button>
          </div>

          {items.length === 0 ? (
            <p className="py-12 text-center text-sm" style={{ color: 'var(--fg-soft)' }}>
              {t.admin.noData}
            </p>
          ) : (
            <div className="divide-y hairline-t hairline-b" style={{ borderColor: 'var(--border)' }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="space-y-1">
                    <p className="text-base font-medium" style={{ color: 'var(--fg)' }}>
                      {locale === 'ar' ? item.titleAr : item.titleEn}
                      {!item.visible && (
                        <span className="text-xs mx-2" style={{ color: 'var(--status-warn)' }}>
                          · {locale === 'ar' ? 'مخفي' : 'Hidden'}
                        </span>
                      )}
                      {item.featured && (
                        <span className="text-xs mx-2" style={{ color: 'var(--gold)' }}>
                          · {locale === 'ar' ? 'مميز' : 'Featured'}
                        </span>
                      )}
                    </p>
                    <p className="text-xs tabular-nums" style={{ color: 'var(--fg-muted)' }}>
                      {formatPrice(item.price, item.currency, locale)} · {t.conditions[item.condition]} · {item.photoIds?.length || 0}{' '}
                      {locale === 'ar' ? 'صور' : 'photos'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleItemVisible(item)}
                      aria-label={item.visible ? t.admin.hide : t.admin.show}
                      className="p-2 cursor-pointer"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {item.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setEditorOpen(true);
                      }}
                      aria-label={t.admin.editItem}
                      className="p-2 cursor-pointer"
                      style={{ color: 'var(--gold)' }}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={t.admin.deleteItem}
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
      ) : tab === 'categories' ? (
        <CategoriesManager categories={categories} onRefresh={refreshAll} />
      ) : tab === 'reviews' ? (
        <ReviewsManager reviews={reviews} items={items} onRefresh={refreshAll} />
      ) : (
        <MessagesManager messages={messages} onRefresh={refreshAll} />
      )}

      {editorOpen && (
        <ItemEditorModal
          item={editingItem}
          categories={categories}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            setEditorOpen(false);
            void refreshAll();
          }}
        />
      )}
    </PageShell>
  );
}
