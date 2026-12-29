import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CollectionsClient } from '@/components/collections/CollectionsClient';

export const metadata: Metadata = {
  title: 'المجموعات',
  description: 'تصفّح جميع المقتنيات المتاحة في VYQARIEL من ساعات وهواتف وسيارات مع البحث والترتيب.',
};

export default function CollectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-36 pb-24">
          <div className="h-64 animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
        </div>
      }
    >
      <CollectionsClient />
    </Suspense>
  );
}
