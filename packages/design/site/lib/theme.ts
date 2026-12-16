export const THEME_KEY = "cpc.theme";

export const DARK_CLASS = "dark";

export type Theme = "light" | "dark";

export function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

export const BOOT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="light"){document.documentElement.classList.remove(${JSON.stringify(DARK_CLASS)})}}catch(e){}`;

export type BrandSets = readonly Theme[];

export function paintOf(): { rootClass: string; bootScript: string; themeButton: boolean } {
  return { rootClass: DARK_CLASS, bootScript: BOOT_SCRIPT, themeButton: true };
}
