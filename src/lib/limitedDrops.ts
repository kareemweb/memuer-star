import { LimitedDropsConfig, UserProfile } from '../types';

export const HEAD_OWNER_EMAIL = 'koke.kozkoz@gmail.com';
export const WINTER_CABIN_VIDEO_PATH = '/assets/aistudio/200194480_1796982629400283_447ef60e.mp4';
export const WINTER_THEME_MAX_USERS = 5;

export function isHeadOwnerProfile(user?: UserProfile | null, authEmail?: string | null): boolean {
  const email = (authEmail || user?.email || '').toLowerCase();
  const role = (user?.role || '').toLowerCase();
  return email === HEAD_OWNER_EMAIL || role === 'headowner';
}

export function isAdminOrOwnerProfile(user?: UserProfile | null, authEmail?: string | null): boolean {
  if (!user && !authEmail) return false;
  const email = (authEmail || user?.email || '').toLowerCase();
  const role = (user?.role || '').toLowerCase();
  return (
    Boolean(user?.isAdmin) ||
    email === HEAD_OWNER_EMAIL ||
    role === 'admin' ||
    role === 'owner' ||
    role === 'headowner'
  );
}

export function isUserWinterThemeEligible(
  user?: UserProfile | null,
  limitedDrops?: LimitedDropsConfig | null,
  authEmail?: string | null
): boolean {
  if (!user) return false;
  if (isAdminOrOwnerProfile(user, authEmail)) return true;
  const list = limitedDrops?.winterThemeUserIds || [];
  return list.includes(user.uid);
}

export function isUserEarlyBannerEligible(
  user?: UserProfile | null,
  limitedDrops?: LimitedDropsConfig | null
): boolean {
  if (!user) return false;
  if (limitedDrops?.bannerDropPublic) return true;
  const list = limitedDrops?.earlyBannerUserIds || [];
  return list.includes(user.uid);
}

export function isUserDropBannerActive(
  user?: UserProfile | null,
  limitedDrops?: LimitedDropsConfig | null
): boolean {
  if (!isUserEarlyBannerEligible(user, limitedDrops)) return false;
  return user?.preferences?.equipDropBanner !== false;
}
