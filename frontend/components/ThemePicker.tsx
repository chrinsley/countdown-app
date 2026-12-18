"use client";

import { THEMES } from "@/lib/themes";

export default function ThemePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="themes">
      <legend>Theme</legend>
      <div className="themes__grid">
        {THEMES.map((t) => (
          <label key={t.id} className="themeOpt">
            <input
              type="radio"
              name="theme"
              value={t.id}
              checked={value === t.id}
              onChange={() => onChange(t.id)}
            />
            <span className="themeOpt__card" style={{ background: t.background, color: t.text }}>
              <span className="themeOpt__icon" aria-hidden="true">
                {t.icon}
              </span>
              <span className="themeOpt__name">{t.name}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
