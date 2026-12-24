"use client";
import { useEffect, useState } from "react";
import { getTextSize, getTheme, setTextSize, setTheme, type TextSize, type Theme } from "@/lib/display";
import { useApp } from "./AppProvider";

/** Look of the app on this device: light or dark, and the size of the text. Applied at once, no save button. */
export function DisplaySettings() {
  const { tr } = useApp();
  const [theme, setT] = useState<Theme>("light");
  const [size, setS] = useState<TextSize>("normal");
  useEffect(() => { setT(getTheme()); setS(getTextSize()); }, []);
  const themes: [Theme, string][] = [["light", tr("فاتح", "Light")], ["dark", tr("داكن", "Dark")], ["auto", tr("حسب الجهاز", "Same as device")]];
  const sizes: [TextSize, string][] = [["normal", tr("عادي", "Normal")], ["large", tr("كبير", "Large")], ["xl", tr("أكبر", "Larger")]];
  return (
    <section className="card space-y-4">
      <h2 className="h2">{tr("المظهر", "Display")}</h2>
      <div><span className="label">{tr("الألوان", "Theme")}</span><div className="flex flex-wrap gap-2">{themes.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={theme === k} onClick={() => { setTheme(k); setT(k); }}>{l}</button>)}</div></div>
      <div><span className="label">{tr("حجم الخط", "Text size")}</span><div className="flex flex-wrap items-center gap-2">{sizes.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={size === k} onClick={() => { setTextSize(k); setS(k); }}>{l}</button>)}</div></div>
    </section>
  );
}
