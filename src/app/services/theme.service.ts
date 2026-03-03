import { Injectable, Renderer2, RendererFactory2 } from '@angular/core';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'expense-splitter-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private renderer: Renderer2;

  private _currentTheme: ThemeMode = 'dark';

  get currentTheme(): ThemeMode {
    return this._currentTheme;
  }

  get isDark(): boolean {
    return this._currentTheme === 'dark';
  }

  constructor(rendererFactory: RendererFactory2) {
    this.renderer = rendererFactory.createRenderer(null, null);
    this._currentTheme = this.loadStoredTheme();
    this.applyTheme(this._currentTheme);
  }

  private loadStoredTheme(): ThemeMode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') {
        return stored;
      }
    } catch {
      /* ignore */
    }
    return 'dark';
  }

  setTheme(theme: ThemeMode): void {
    if (this._currentTheme === theme) return;
    this._currentTheme = theme;
    this.applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }

  toggleTheme(): void {
    this.setTheme(this._currentTheme === 'dark' ? 'light' : 'dark');
  }

  private applyTheme(theme: ThemeMode): void {
    const themeClass = `${theme}-theme`;
    const otherClass =
      theme === 'dark' ? 'light-theme' : 'dark-theme';
    this.renderer.removeClass(document.body, otherClass);
    this.renderer.addClass(document.body, themeClass);
  }
}
