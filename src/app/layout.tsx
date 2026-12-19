import localFont from 'next/font/local';
import './globals.css';

const poppins = localFont({ variable: '--f-sans', display: 'swap', src: [
  { path: '../fonts/poppins-latin-400-normal.woff2', weight: '400' },
  { path: '../fonts/poppins-latin-500-normal.woff2', weight: '500' },
  { path: '../fonts/poppins-latin-600-normal.woff2', weight: '600' },
] });
const playfair = localFont({ variable: '--f-serif', display: 'swap', src: [{ path: '../fonts/playfair-display-latin-600-normal.woff2', weight: '600' }] });
const vibes = localFont({ variable: '--f-script', display: 'swap', src: [{ path: '../fonts/great-vibes-latin-400-normal.woff2', weight: '400' }] });
const cinzel = localFont({ variable: '--f-royal', display: 'swap', src: [
  { path: '../fonts/cinzel-latin-500-normal.woff2', weight: '500' },
  { path: '../fonts/cinzel-latin-700-normal.woff2', weight: '700' },
] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${playfair.variable} ${vibes.variable} ${cinzel.variable}`}>
      <body>{children}</body>
    </html>
  );
}
