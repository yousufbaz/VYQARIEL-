import type { Metadata } from 'next';
import { AboutClient } from '@/components/about/AboutClient';

export const metadata: Metadata = {
  title: 'عن الدار',
  description: 'فلسفة VYQARIEL في انتقاء وتوثيق الساعات والهواتف والسيارات بمعيار هادئ وشفاف.',
};

export default function AboutPage() {
  return <AboutClient />;
}
