'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { StarDisplay } from '@/components/shared/StarDisplay';
import { LIMITS } from '@/lib/constants';
import { fetchApprovedReviews, submitReview } from '@/lib/firestore-service';
import {
  canSubmitReview,
  generateMathChallenge,
  getClientFingerprint,
  markReviewSubmitted,
} from '@/lib/spam-guard';
import type { Review } from '@/lib/types';

interface ItemReviewsSectionProps {
  itemId: string;
  initialAvg: number;
  initialCount: number;
}

export function ItemReviewsSection({
  itemId,
  initialAvg,
  initialCount,
}: ItemReviewsSectionProps) {
  const { t, locale } = useApp();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Invisible bot trap
  const [mathAnswer, setMathAnswer] = useState('');
  const [challenge, setChallenge] = useState<{ a: number; b: number; sum: number }>({
    a: 3,
    b: 4,
    sum: 7,
  });
  const [openedAt] = useState(() => Date.now());

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    queueMicrotask(() => setChallenge(generateMathChallenge()));
  }, []);

  useEffect(() => {
    let active = true;
    fetchApprovedReviews(itemId)
      .then((list) => {
        if (!active) return;
        setReviews(list);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setReviews([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [itemId]);

  const count = loading ? initialCount || 0 : reviews.length;
  const avg =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : loading
        ? initialAvg || 0
        : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    // 1. Honeypot check (bots silently succeed without writing)
    if (honeypot.trim().length > 0) {
      setFeedback({ type: 'ok', text: t.item.reviewSuccess });
      return;
    }

    // 2. Minimum human dwell time (3 seconds)
    if (Date.now() - openedAt < 3000) {
      setFeedback({ type: 'err', text: t.item.reviewErrorFast });
      return;
    }

    // 3. Cooldown check
    const eligibility = canSubmitReview(itemId);
    if (!eligibility.ok) {
      setFeedback({
        type: 'err',
        text: eligibility.reason === 'already' ? t.item.reviewErrorAlready : t.item.reviewErrorCooldown,
      });
      return;
    }

    // 4. Math challenge
    if (Number(mathAnswer.trim()) !== challenge.sum) {
      setFeedback({ type: 'err', text: t.item.reviewErrorMath });
      return;
    }

    // 5. Field validation matching blueprint & Firestore rules
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();
    if (
      cleanName.length < LIMITS.reviewAuthorMin ||
      cleanName.length > LIMITS.reviewAuthorMax ||
      cleanComment.length < LIMITS.reviewCommentMin ||
      cleanComment.length > LIMITS.reviewCommentMax ||
      rating < 1 ||
      rating > 5
    ) {
      setFeedback({ type: 'err', text: t.item.reviewErrorFields });
      return;
    }

    setSubmitting(true);
    try {
      const fingerprint = await getClientFingerprint(itemId);
      await submitReview({
        itemId,
        authorName: cleanName,
        rating,
        comment: cleanComment,
        clientFingerprint: fingerprint,
      });
      markReviewSubmitted(itemId);
      setAuthorName('');
      setComment('');
      setRating(5);
      setMathAnswer('');
      setChallenge(generateMathChallenge());
      setFeedback({ type: 'ok', text: t.item.reviewSuccess });
    } catch {
      setFeedback({ type: 'err', text: t.item.reviewErrorGeneral });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="pt-16 mt-16 hairline-t grid grid-cols-1 lg:grid-cols-12 gap-12">
      {/* Left: Approved reviews list & average */}
      <div className="lg:col-span-7 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-display text-3xl" style={{ color: 'var(--fg)' }}>
              {t.item.reviewsTitle}
            </h2>
            <p className="text-xs" style={{ color: 'var(--fg-soft)' }}>
              {t.item.reviewsCountLabel(count)}
            </p>
          </div>
          {count > 0 && (
            <div className="flex items-center gap-3">
              <span className="font-display text-3xl tabular-nums" style={{ color: 'var(--gold)' }}>
                {avg.toFixed(1)}
              </span>
              <StarDisplay rating={avg} size="md" />
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[0, 1].map((n) => (
              <div key={n} className="h-24 animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div
            className="py-10 px-6 text-sm"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--fg-muted)' }}
          >
            {t.item.reviewsEmpty}
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {reviews.map((rev) => {
              const dateStr = rev.createdAt
                ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  }).format(rev.createdAt.toDate())
                : '';
              return (
                <article key={rev.id} className="py-6 space-y-2.5" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
                        {rev.authorName}
                      </span>
                      {dateStr && (
                        <span className="text-xs tabular-nums" style={{ color: 'var(--fg-soft)' }}>
                          {dateStr}
                        </span>
                      )}
                    </div>
                    <StarDisplay rating={rev.rating} size="sm" />
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
                    {rev.comment}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Submit a review (moderated, spam-protected) */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="p-6 sm:p-8 space-y-5"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="space-y-1.5">
            <h3 className="font-display text-2xl" style={{ color: 'var(--fg)' }}>
              {t.item.addReviewTitle}
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--fg-soft)' }}>
              {t.item.addReviewHint}
            </p>
          </div>

          {/* Honeypot field hidden from human users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="vyq-website">Website</label>
            <input
              id="vyq-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.reviewRating}
            </span>
            <div className="flex items-center gap-1.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={t.item.starsLabel(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                  >
                    <Star
                      className="w-6 h-6"
                      strokeWidth={1.5}
                      style={{
                        color: active ? 'var(--gold)' : 'var(--border-strong)',
                        fill: active ? 'var(--gold)' : 'transparent',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-name" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.reviewName}
            </label>
            <input
              id="review-name"
              type="text"
              required
              minLength={LIMITS.reviewAuthorMin}
              maxLength={LIMITS.reviewAuthorMax}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={t.item.reviewNamePlaceholder}
              className="w-full h-11 px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-comment" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.reviewComment}
            </label>
            <textarea
              id="review-comment"
              required
              rows={3}
              minLength={LIMITS.reviewCommentMin}
              maxLength={LIMITS.reviewCommentMax}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.item.reviewCommentPlaceholder}
              className="w-full p-3.5 text-sm outline-none resize-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-math" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.item.humanCheckLabel(challenge.a, challenge.b)}
            </label>
            <input
              id="review-math"
              type="number"
              inputMode="numeric"
              required
              value={mathAnswer}
              onChange={(e) => setMathAnswer(e.target.value)}
              className="w-28 h-10 px-3 text-sm tabular-nums outline-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          {feedback && (
            <p
              role="status"
              className="text-xs leading-relaxed py-2.5 px-3"
              style={{
                border: `1px solid ${feedback.type === 'ok' ? 'var(--status-ok)' : 'var(--status-err)'}`,
                color: feedback.type === 'ok' ? 'var(--status-ok)' : 'var(--status-err)',
              }}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            {submitting ? t.item.submittingReview : t.item.submitReview}
          </button>
        </form>
      </div>
    </section>
  );
}
