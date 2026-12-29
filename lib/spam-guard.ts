'use client';

const LAST_REVIEW_GLOBAL_KEY = 'vyqariel_last_review_ts';
const ITEM_REVIEW_PREFIX = 'vyqariel_reviewed_item_';
const CLIENT_TOKEN_KEY = 'vyqariel_client_token';

const GLOBAL_COOLDOWN_MS = 60_000; // 1 minute between any reviews
const ITEM_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours per item

export function canSubmitReview(itemId: string): { ok: boolean; reason?: 'cooldown' | 'already' } {
  if (typeof window === 'undefined') return { ok: true };
  const now = Date.now();
  try {
    const lastGlobal = Number(window.localStorage.getItem(LAST_REVIEW_GLOBAL_KEY) || '0');
    if (lastGlobal && now - lastGlobal < GLOBAL_COOLDOWN_MS) {
      return { ok: false, reason: 'cooldown' };
    }
    const lastItem = Number(window.localStorage.getItem(`${ITEM_REVIEW_PREFIX}${itemId}`) || '0');
    if (lastItem && now - lastItem < ITEM_COOLDOWN_MS) {
      return { ok: false, reason: 'already' };
    }
  } catch {
    return { ok: true };
  }
  return { ok: true };
}

export function markReviewSubmitted(itemId: string) {
  if (typeof window === 'undefined') return;
  const now = String(Date.now());
  try {
    window.localStorage.setItem(LAST_REVIEW_GLOBAL_KEY, now);
    window.localStorage.setItem(`${ITEM_REVIEW_PREFIX}${itemId}`, now);
  } catch {
    // Ignore storage quota errors
  }
}

export async function getClientFingerprint(itemId: string): Promise<string> {
  if (typeof window === 'undefined') return 'server0000';
  let token = '';
  try {
    token = window.localStorage.getItem(CLIENT_TOKEN_KEY) || '';
    if (!token) {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      token = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      window.localStorage.setItem(CLIENT_TOKEN_KEY, token);
    }
  } catch {
    token = 'anon-session-fallback';
  }

  const raw = `${token}:${itemId}:${navigator.language || 'ar'}`;
  try {
    const enc = new TextEncoder().encode(raw);
    const hashBuf = await window.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(hashBuf))
      .slice(0, 16)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return token.slice(0, 24).padEnd(8, '0');
  }
}

export function generateMathChallenge(): { a: number; b: number; sum: number } {
  const a = Math.floor(Math.random() * 6) + 2;
  const b = Math.floor(Math.random() * 6) + 2;
  return { a, b, sum: a + b };
}
