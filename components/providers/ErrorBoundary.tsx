'use client';

import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center px-6 text-center"
          style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
        >
          <div className="max-w-md space-y-5">
            <p className="font-wordmark text-sm tracking-[0.25em]" style={{ color: 'var(--gold)' }}>
              VYQARIEL
            </p>
            <h1 className="text-3xl font-display">تعذّر عرض هذه الصفحة مؤقتاً</h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-6 py-2.5 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--gold)',
                color: 'var(--gold-ink)',
              }}
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
