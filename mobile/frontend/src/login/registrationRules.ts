import type { User } from '@supabase/supabase-js';

export type Kind = 'member' | 'business';
export const maxBytes = 5 * 1024 * 1024;
export const rules = [
  { label: 'En az 8 karakter', check: (s: string) => Array.from(s).length >= 8 },
  { label: 'Büyük ve küçük harf', check: (s: string) => /[A-ZÇĞİÖŞÜ]/.test(s) && /[a-zçğıöşü]/.test(s) },
  { label: 'En az bir rakam', check: (s: string) => /[0-9]/.test(s) },
];

export function needsRegistration(user: User) {
  if (user.is_anonymous || user.user_metadata.onboarding_complete === true) return false;
  return !!user.user_metadata.registration_kind || user.app_metadata.provider === 'google';
}

export function documentType(bytes: Uint8Array) {
  if (bytes.length > maxBytes) return null;
  const starts = (...signature: number[]) => signature.every((b, i) => bytes[i] === b);
  if (starts(37, 80, 68, 70, 45)) return { ext: 'pdf', mime: 'application/pdf' };
  if (starts(255, 216, 255)) return { ext: 'jpg', mime: 'image/jpeg' };
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return { ext: 'png', mime: 'image/png' };
  return null;
}
