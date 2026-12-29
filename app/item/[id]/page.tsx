import type { Metadata } from 'next';
import { ItemDetailClient } from '@/components/item/ItemDetailClient';

export const metadata: Metadata = {
  title: 'تفاصيل القطعة',
  description: 'عرض تفصيلي للصور والمواصفات والسعر والحالة والتقييمات مع زر تواصل مباشر عبر واتساب.',
};

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ItemDetailClient itemId={id} />;
}
