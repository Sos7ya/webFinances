import { test } from "node:test";
import assert from "node:assert/strict";
import {
  themes,
  defaultTheme,
  themeChoice,
  resolveTheme,
} from "../src/shared/config/themes.ts";
import { readdirSync, readFileSync } from "node:fs";

test("Тема из настроек, системный режим и неизвестное значение", () => {
  for (const id of Object.keys(themes)) {
    assert.equal(themeChoice(id), id);
    assert.equal(resolveTheme(id, true), id);
    assert.equal(resolveTheme(id, false), id);
  }
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  for (const value of [null, "", "obsolete", "constructor"])
    assert.equal(themeChoice(value), defaultTheme);
});

test("Каждая тема задаёт все цвета, используемые в CSS и SVG", () => {
  const root = new URL("../src/", import.meta.url);
  const tokens = new Set();
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.(css|tsx?)$/.test(file)) continue;
    const source = readFileSync(new URL(file, root), "utf8");
    for (const [, name] of source.matchAll(/var\(--([\w-]+)/g))
      tokens.add(name);
  }
  assert.ok(tokens.size > 0);
  for (const [id, theme] of Object.entries(themes)) {
    for (const name of tokens) assert.ok(theme.colors[name], id + " / " + name);
  }
});

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((pair) => {
      const n = Number.parseInt(pair, 16) / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const id of ["grayPink", "whitePink"]) {
  test(id + " — контраст подписей, кнопок и финансовых показателей", () => {
    const { colors } = themes[id];
    const pairs = [
      ["on-primary", "primary"],
      ["on-brand", "brand-start"],
      ["on-brand", "brand-end"],
      ["accent", "accent-soft"],
      ["secondary", "accent-soft"],
      ["income", "income-soft"],
      ["expense", "expense-soft"],
      ["warning", "warning-soft"],
    ];
    for (const background of ["canvas", "surface", "inset"]) {
      for (const color of [
        "text",
        "secondary",
        "muted",
        "accent",
        "income",
        "expense",
        "warning",
      ]) {
        pairs.push([color, background]);
      }
    }
    for (const [color, background] of pairs) {
      const a = luminance(colors[color]);
      const b = luminance(colors[background]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(
        ratio >= 4.5,
        color + " / " + background + " = " + ratio.toFixed(2),
      );
    }
  });
}
