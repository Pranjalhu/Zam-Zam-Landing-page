import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/settings';

// Lets phones "Add to Home screen" with the studio logo
export default function manifest(): MetadataRoute.Manifest {
  const s = getSettings();
  return {
    name: s.brand.name,
    short_name: 'Zamzam',
    description: s.brand.metaDescription,
    start_url: '/',
    display: 'standalone',
    background_color: '#070707',
    theme_color: '#070707',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
