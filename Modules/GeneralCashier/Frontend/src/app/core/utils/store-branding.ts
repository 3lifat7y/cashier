const PLATFORM_SESSION_KEY = 'cashier_platform_session_v1';

export function getActiveStoreName(fallback = 'cashier'): string {
  try {
    const raw = localStorage.getItem(PLATFORM_SESSION_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { tenant?: { storeName?: string } };
    const name = parsed?.tenant?.storeName?.trim();
    return name || fallback;
  } catch {
    return fallback;
  }
}
