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
