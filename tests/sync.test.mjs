import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, fresh } from "../src/model.ts";
import { mergeVersions, importLocal } from "../src/sync.ts";
const base = seed("2026-10-01", false);
test("Combina cambios independientes entre dispositivos", () => {
  const pc = structuredClone(base),
    phone = structuredClone(base);
  pc.items.push(fresh("task", "Planificar"));
  phone.items.push(fresh("note", "Idea"));
  pc.pref.name = "Ana";
  phone.pref.theme = "Oscuro";
  const result = mergeVersions(base, pc, phone);
  assert.equal(result.conflicts, 0);
  assert.equal(result.data.items.length, base.items.length + 2);
  assert.equal(result.data.pref.name, "Ana");
  assert.equal(result.data.pref.theme, "Oscuro");
});
test("Los conflictos solo afectan al mismo elemento", () => {
  const pc = structuredClone(base),
    phone = structuredClone(base);
  pc.items[0].title = "Casa";
  phone.items[0].title = "Hogar";
  pc.items[1].title = "Oficina";
  phone.items.pop();
  const result = mergeVersions(base, pc, phone, true);
  assert.equal(result.conflicts, 1);
  assert.equal(result.data.items[0].title, "Casa");
  assert.equal(result.data.items[1].title, "Oficina");
  assert.equal(result.data.items.length, 4);
});
test("Importar el dispositivo conserva la nube y descarta ejemplos sin duplicar categorías", () => {
  const local = seed("2026-10-01");
  local.items.push(
    fresh("task", "Tarea personal", { category: local.items[0].id }),
  );
  const combined = importLocal(base, local);
  assert.equal(combined.items.length, 6);
  assert.equal(combined.items.at(-1).category, base.items[0].id);
  assert.deepEqual(importLocal(combined, local), combined);
  assert.equal(importLocal(undefined, local).items.length, 6);
});
