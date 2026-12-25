/**
 * themeManager.js
 * ------------------------------------------------------------
 * Açık (Sıcak Bilim Atlası) ve Koyu (Sinematik Müze) temaları
 * arasında pürüzsüz geçişi yönetir ve 3D sahneye bildirir.
 */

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

  _applyTheme(theme, notify) {
    document.documentElement.setAttribute('data-theme', theme);

    if (this.toggleButton) {
      const isDark = theme === 'dark';
      this.toggleButton.setAttribute(
        'aria-label',
        isDark ? 'Açık atlas temasına geç' : 'Koyu müze temasına geç'
      );
      const labelEl = this.toggleButton.querySelector('.theme-label');
      if (labelEl) {
        labelEl.textContent = isDark ? 'Açık Tema' : 'Koyu Tema';
      }
      this.toggleButton.dataset.mode = theme;
    }

    if (notify && typeof this.onThemeChange === 'function') {
      this.onThemeChange(theme);
    }
  }

  getTheme() {
    return this.theme;
  }
}
