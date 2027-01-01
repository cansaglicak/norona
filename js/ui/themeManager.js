/**
 * themeManager.js
 * ------------------------------------------------------------
 * Açık (Sıcak Bilim Atlası) ve Koyu (Sinematik Müze) temaları
 * arasında pürüzsüz geçişi yönetir ve 3D sahneye bildirir.
 */

import { i18n } from '../i18n/i18n.js?v=v39';

const STORAGE_KEY = 'norona_theme_v1';

export class ThemeManager {
  constructor(toggleButton, onThemeChange) {
    this.toggleButton = toggleButton;
    this.onThemeChange = onThemeChange;
    this.theme = this._loadInitialTheme();

    this._applyTheme(this.theme, false);

    if (this.toggleButton) {
      this.toggleButton.addEventListener('click', () => {
        const next = this.theme === 'dark' ? 'light' : 'dark';
        this.setTheme(next);
      });
    }

    i18n.onChange(() => {
      this._syncButtonLabels();
    });
  }

  _loadInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // gizli mod / depolama kısıtlı olabilir
    }
    return 'dark';
  }

  setTheme(theme) {
    this.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // yoksay
    }
    this._applyTheme(theme, true);
  }

  _syncButtonLabels() {
    if (!this.toggleButton) return;
    const isDark = this.theme === 'dark';
    this.toggleButton.setAttribute(
      'aria-label',
      i18n.t(isDark ? 'themeToLightAria' : 'themeToDarkAria')
    );
    const labelEl = this.toggleButton.querySelector('.theme-label');
    if (labelEl) {
      labelEl.textContent = i18n.t(isDark ? 'themeLightLabel' : 'themeDarkLabel');
    }
  }

  _applyTheme(theme, notify) {
    document.documentElement.setAttribute('data-theme', theme);

    if (this.toggleButton) {
      this.toggleButton.dataset.mode = theme;
      this._syncButtonLabels();
    }

    if (notify && typeof this.onThemeChange === 'function') {
      this.onThemeChange(theme);
    }
  }

  getTheme() {
    return this.theme;
  }
}
