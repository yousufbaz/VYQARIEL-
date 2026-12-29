import type { Metadata } from 'next';
import { ContactClient } from '@/components/contact/ContactClient';

export const metadata: Metadata = {
  title: 'التواصل',
  description: 'تواصل مباشرة مع VYQARIEL عبر واتساب أو أرسل رسالة خاصة للاستفسار عن أي قطعة.',
};

export default function ContactPage() {
  return <ContactClient />;
}
