import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = { title: 'Admin Panel', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#0b0b0b] text-[#eee] font-sans">{children}</div>;
}
