/**
 * Theme persistence.
 *
 * The class is applied before paint by the inline bootstrap script in the root
 * layout, so there is no flash of the wrong theme. This module only handles
 * reads and writes after hydration.
 */

export type Theme = "light" | "dark" | "system";

const KEY = "blueprint-theme";

export function readTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(KEY);
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export function effectiveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  const effective = effectiveTheme(theme);
  root.classList.toggle("dark", effective === "dark");
  root.style.colorScheme = effective;
}

export function writeTheme(theme: Theme): void {
  window.localStorage.setItem(KEY, theme);
  applyTheme(theme);
}

/** Inline script body: runs before first paint to avoid theme flash. */
export const themeBootstrapScript = `(function(){try{var k='blueprint-theme';var t=localStorage.getItem(k);var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.classList.add('dark');r.style.colorScheme='dark';}else{r.style.colorScheme='light';}}catch(e){}})();`;
