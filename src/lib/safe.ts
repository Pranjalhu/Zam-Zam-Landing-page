// Validation helpers shared by the page, redirects and the admin API.
const SAFE_URL = /^(https?:\/\/|tel:|mailto:|sms:|whatsapp:|tg:|\/(?!\/))/i;
export const safeUrl = (u: unknown): string => {
  const s = String(u ?? '').trim();
  return SAFE_URL.test(s) && !/[\u0000-\u001f]/.test(s) ? s : '#';
};
export const isGoodLink = (u: unknown) => safeUrl(u) !== '#';
export const safeColor = (c: unknown, d: string) => (/^#[0-9a-f]{3,8}$/i.test(String(c ?? '')) ? String(c) : d);
const UP = /^\/uploads\/([a-z0-9]+\.(?:webp|jpg|png))$/;
export const uploadName = (u: string) => (safeUrl(u).match(UP) || [])[1] || '';
export const IMG_WIDTHS = [240, 360, 480, 720] as const;
