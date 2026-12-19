export type ButtonStyle = 'gold' | 'glass';
export interface Btn { id: string; enabled: boolean; label: string; url: string; icon: string; style: ButtonStyle }
export interface Album { id: string; title: string; badge: string; text: string; url: string; images: string[] }
export interface Service { icon: string; title: string; text: string }
export interface Settings {
  theme: { gold: string; goldLight: string; goldDark: string; background: string; card: string; text: string; muted: string };
  brand: { name: string; headline: string; tagline: string; logo: string; chips: string[]; pageTitle: string; metaDescription: string };
  top: { enabled: boolean; background: boolean; photos: string[] };
  buttons: Btn[];
  collages: { enabled: boolean; badge: string; title: string; linkLabel: string; items: Album[] };
  hero: { enabled: boolean; badge: string; title: string; highlight: string; text: string };
  services: { enabled: boolean; title: string; subtitle: string; items: Service[] };
  bottomCta: { enabled: boolean; title: string; text: string };
  footer: { address: string; phone: string; privacy: string; terms: string; supportUrl: string; disclaimer: string };
}
export interface DayStats { views: number; unique: number; clicks: Record<string, number> }
export interface Bucket { t: number; v: number; c: Record<string, number>; p: number }
export interface LiveSnapshot { now: number; live: number; active5: number; buckets: Bucket[]; recent: { id: string; t: number }[] }
