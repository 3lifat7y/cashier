import { Injectable, signal, computed, effect } from '@angular/core';

export type AppTheme = 'dark' | 'light';

/**
 * Global Theme Management Service
 * Unified with cashier platform theme ('cashier_platform_theme').
 * Default palette: Canvas #FBFBF8 | Mist #DBE3E9 | Cornflower #6AA6DA | Pear #E1E5AC | Black #000000
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageKey = 'cashier_platform_theme';

  readonly currentTheme = signal<AppTheme>(this.getInitialTheme());
  readonly isDarkMode = computed(() => this.currentTheme() === 'dark');
  readonly isLightMode = computed(() => this.currentTheme() === 'light');

  constructor() {
    effect(() => {
      const theme = this.currentTheme();
      this.applyThemeToDom(theme);
    });
  }

  toggleTheme(): void {
    const nextTheme: AppTheme = this.isDarkMode() ? 'light' : 'dark';
    this.setTheme(nextTheme);
  }

  setTheme(theme: AppTheme): void {
    this.applyThemeToDom(theme);
    this.currentTheme.set(theme);
    this.persistTheme(theme);
  }

  private getInitialTheme(): AppTheme {
    if (typeof window === 'undefined') {
      return 'light';
    }

    try {
      const stored = localStorage.getItem(this.storageKey) || localStorage.getItem('younes_pos_theme');
      if (stored === 'light' || stored === 'dark') {
        return stored;
      }
    } catch {
      // Fallback to light
    }

    return 'light';
  }

  private applyThemeToDom(theme: AppTheme): void {
    if (typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.remove('dark', 'light');
    root.classList.add(theme);

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'dark' ? '#000000' : '#FBFBF8');
    }
  }

  private persistTheme(theme: AppTheme): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(this.storageKey, theme);
    } catch {
      // Ignore storage errors
    }
  }
}
