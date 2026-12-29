'use client';

import React, { useState } from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { PageShell, useScrollReveal } from '@/components/shared/MotionPrimitives';
import { buildWhatsAppUrl, LIMITS, WHATSAPP_NUMBER_DISPLAY } from '@/lib/constants';
import { submitContactMessage } from '@/lib/firestore-service';

export function ContactClient() {
  const { t } = useApp();
  const gridRef = useScrollReveal<HTMLDivElement>();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [openedAt] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (honeypot.trim().length > 0) {
      setFeedback({ type: 'ok', text: t.contact.success });
      return;
    }

    if (Date.now() - openedAt < 2000) {
      setFeedback({ type: 'err', text: t.contact.error });
      return;
    }

    if (
      name.trim().length < LIMITS.messageNameMin ||
      subject.trim().length < LIMITS.messageSubjectMin ||
      body.trim().length < LIMITS.messageBodyMin
    ) {
      setFeedback({ type: 'err', text: t.contact.error });
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        body: body.trim(),
      });
      setName('');
      setPhone('');
      setSubject('');
      setBody('');
      setFeedback({ type: 'ok', text: t.contact.success });
    } catch {
      setFeedback({ type: 'err', text: t.contact.error });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-28 sm:pt-36 pb-20">
      <div className="space-y-4 pb-12 hairline-b max-w-2xl">
        <p className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
          {t.contact.eyebrow}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl leading-tight" style={{ color: 'var(--fg)' }}>
          {t.contact.title}
        </h1>
        <p className="text-base leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
          {t.contact.lead}
        </p>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-12 items-start">
        {/* Direct WhatsApp Card */}
        <div
          className="reveal-up lg:col-span-5 p-8 sm:p-10 space-y-6 transition-all duration-500 ease-out hover:-translate-y-1 hover:border-[var(--gold)]"
          style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <MessageCircle className="w-6 h-6" strokeWidth={1.5} style={{ color: 'var(--gold)' }} />
          <div className="space-y-2">
            <h2 className="font-display text-3xl" style={{ color: 'var(--fg)' }}>
              {t.contact.whatsappTitle}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              {t.contact.whatsappDesc}
            </p>
          </div>
          <p className="font-display text-2xl tabular-nums" dir="ltr" style={{ color: 'var(--gold)' }}>
            {WHATSAPP_NUMBER_DISPLAY}
          </p>
          <a
            href={buildWhatsAppUrl({})}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            <span>{t.contact.whatsappAction}</span>
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
          </a>
        </div>

        {/* Private Inquiry Form */}
        <form
          onSubmit={handleSubmit}
          className="reveal-up lg:col-span-7 p-8 sm:p-10 space-y-5"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <h2 className="font-display text-3xl" style={{ color: 'var(--fg)' }}>
            {t.contact.formTitle}
          </h2>

          <div className="hidden" aria-hidden="true">
            <label htmlFor="c-website">Website</label>
            <input
              id="c-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="c-name" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
                {t.contact.nameLabel}
              </label>
              <input
                id="c-name"
                type="text"
                required
                minLength={LIMITS.messageNameMin}
                maxLength={LIMITS.messageNameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="c-phone" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
                {t.contact.phoneLabel}
              </label>
              <input
                id="c-phone"
                type="tel"
                dir="ltr"
                maxLength={LIMITS.messagePhoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3.5 text-sm outline-none tabular-nums"
                style={{
                  backgroundColor: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-subject" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.contact.subjectLabel}
            </label>
            <input
              id="c-subject"
              type="text"
              required
              minLength={LIMITS.messageSubjectMin}
              maxLength={LIMITS.messageSubjectMax}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-11 px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-body" className="text-xs block" style={{ color: 'var(--fg-muted)' }}>
              {t.contact.bodyLabel}
            </label>
            <textarea
              id="c-body"
              rows={5}
              required
              minLength={LIMITS.messageBodyMin}
              maxLength={LIMITS.messageBodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full p-3.5 text-sm outline-none resize-none"
              style={{
                backgroundColor: 'var(--bg)',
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
            className="h-12 px-8 text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--gold-ink)' }}
          >
            {submitting ? t.contact.sending : t.contact.send}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
