'use client';

import React from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { deleteMessage, markMessageStatus } from '@/lib/firestore-service';
import type { ContactMessage } from '@/lib/types';

interface MessagesManagerProps {
  messages: ContactMessage[];
  onRefresh: () => void;
}

export function MessagesManager({ messages, onRefresh }: MessagesManagerProps) {
  const { t, locale } = useApp();

  const toggleRead = async (msg: ContactMessage) => {
    await markMessageStatus(msg.id, msg.status === 'read' ? 'unread' : 'read');
    onRefresh();
  };

  const remove = async (id: string) => {
    await deleteMessage(id);
    onRefresh();
  };

  if (messages.length === 0) {
    return (
      <p className="py-12 text-center text-sm" style={{ color: 'var(--fg-soft)' }}>
        {t.admin.noData}
      </p>
    );
  }

  return (
    <div className="divide-y hairline-t hairline-b" style={{ borderColor: 'var(--border)' }}>
      {messages.map((msg) => (
        <div
          key={msg.id}
          className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--fg-soft)' }}>
              <span className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
                {msg.subject}
              </span>
              <span>· {msg.name}</span>
              {msg.phone && (
                <span dir="ltr" className="tabular-nums">
                  · {msg.phone}
                </span>
              )}
              {msg.status === 'unread' && (
                <span style={{ color: 'var(--gold)' }}>
                  · {locale === 'ar' ? 'جديدة' : 'Unread'}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--fg-muted)' }}>
              {msg.body}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleRead(msg)}
              aria-label="Toggle read status"
              className="p-2 cursor-pointer"
              style={{ color: msg.status === 'read' ? 'var(--status-ok)' : 'var(--gold)' }}
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => remove(msg.id)}
              aria-label={t.admin.delete}
              className="p-2 cursor-pointer"
              style={{ color: 'var(--status-err)' }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
