// Theme and text size: kept on this device only and applied before the first paint (see DISPLAY_SCRIPT in the layout).
export type Theme = "light" | "dark" | "auto";
export type TextSize = "normal" | "large" | "xl";

export const DISPLAY_SCRIPT = `(function(){try{var r=document.documentElement,t=localStorage.getItem("healthy.theme"),s=localStorage.getItem("healthy.text");if(t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches))r.dataset.theme="dark";if(s==="large"||s==="xl")r.dataset.text=s}catch(e){}})()`;

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };
export const getTheme = (): Theme => { const v = read("healthy.theme"); return v === "dark" || v === "auto" ? v : "light"; };
export const getTextSize = (): TextSize => { const v = read("healthy.text"); return v === "large" || v === "xl" ? v : "normal"; };

export function setTheme(t: Theme) {
  write("healthy.theme", t);
  const dark = t === "dark" || (t === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
}
export function setTextSize(s: TextSize) {
  write("healthy.text", s);
  if (s === "normal") delete document.documentElement.dataset.text; else document.documentElement.dataset.text = s;
}
