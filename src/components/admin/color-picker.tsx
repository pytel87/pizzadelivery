"use client";

import { useState } from "react";
import { CategoryBar, MENU_COLORS } from "@/components/menu-ui";

// Relative luminance (WCAG); above ~0.5 white text becomes hard to read.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ColorPicker({ name, defaultValue, previewTitle }: { name: string; defaultValue: string; previewTitle: string }) {
  const [color, setColor] = useState(defaultValue.toLowerCase());
  const isPreset = MENU_COLORS.some((c) => c.value === color);
  const tooLight = luminance(color) > 0.5;

  return (
    <div className="space-y-2">
      <span className="label">Barva pruhu</span>
      <input type="hidden" name={name} value={color} />
      <div className="flex flex-wrap items-center gap-2">
        {MENU_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={c.label}
            aria-pressed={color === c.value}
            onClick={() => setColor(c.value)}
            className={`h-8 w-9 rounded ring-offset-2 ${color === c.value ? "ring-2 ring-fg" : "hover:ring-1 hover:ring-muted"}`}
            style={{ backgroundColor: c.value }}
          />
        ))}
        <label
          title="Vlastní barva"
          className={`relative flex h-8 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-2 text-xs font-semibold ring-offset-2 ${
            isPreset ? "hover:border-muted" : "ring-2 ring-fg"
          }`}
        >
          <span
            className="size-5 rounded-sm"
            style={{
              background: isPreset
                ? "conic-gradient(#e30514, #f8b133, #00963f, #0087c9, #6a3d9a, #e30514)"
                : color,
            }}
          />
          Vlastní
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value.toLowerCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label="Vlastní barva"
          />
        </label>
      </div>
      <div className="max-w-md pt-1">
        <CategoryBar title={previewTitle || "Náhled"} color={color} as="h3" />
      </div>
      {tooLight && <p className="text-xs text-warn">Na takhle světlé barvě bude bílý nápis špatně čitelný.</p>}
    </div>
  );
}
