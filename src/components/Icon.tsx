import { ICONS } from '@/lib/icon-data';

export function Icon({ name, className = 'ic' }: { name: string; className?: string }) {
  const i = ICONS[name];
  if (!i) return null;
  return (
    <svg className={className} viewBox={i.vb} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={i.d} />
    </svg>
  );
}
