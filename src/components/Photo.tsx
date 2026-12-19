import { safeUrl, uploadName, IMG_WIDTHS } from '@/lib/safe';

type Props = { src: string; alt: string; sizes: string; priority?: boolean; w?: number; className?: string };

// Uploaded photos are served as small resized copies (/img/<width>/<file>) with srcset
export function Photo({ src, alt, sizes, priority, w = 480, className }: Props) {
  const name = uploadName(src);
  const common = { alt, className, decoding: 'async' as const, ...(priority ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const }) };
  if (!name) return <img src={safeUrl(src)} {...common} />;
  return <img src={`/img/${w}/${name}`} srcSet={IMG_WIDTHS.map((x) => `/img/${x}/${name} ${x}w`).join(', ')} sizes={sizes} {...common} />;
}
export const smallUrl = (src: string) => { const n = uploadName(src); return n ? `/img/240/${n}` : safeUrl(src); };
