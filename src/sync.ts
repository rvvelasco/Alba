import type { Data, Item, Pref } from "./model.ts";

// PostgreSQL jsonb can change key order. Compare structured values, not their serialized strings.
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const right = b as Record<string, unknown>;
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(
      ([k, v]) => Object.hasOwn(right, k) && equal(v, right[k]),
    )
  );
}
function mapItems(rows: Item[]) {
  return new Map(rows.map((x) => [x.id, x]));
}
export function mergeVersions(
  base: Data,
  local: Data,
  cloud: Data,
  preferLocal?: boolean,
) {
  let conflicts = 0;
  function choose<T>(original: T, mine: T, theirs: T): T {
    if (equal(mine, original)) return theirs;
    if (equal(theirs, original) || equal(mine, theirs)) return mine;
    conflicts++;
    return preferLocal ? mine : theirs;
  }
  const pref = { ...cloud.pref };
  for (const k of Object.keys(pref) as (keyof Pref)[]) {
    Object.assign(pref, {
      [k]: choose(base.pref[k], local.pref[k], cloud.pref[k]),
    });
  }
  const original = mapItems(base.items),
    left = mapItems(local.items),
    right = mapItems(cloud.items);
  const surviving = (rows: Item[]) =>
    rows
      .filter((x) => original.has(x.id) && left.has(x.id) && right.has(x.id))
      .map((x) => x.id);
  const ordered = choose(
    surviving(base.items),
    surviving(local.items),
    surviving(cloud.items),
  );
  const ids = new Set([...ordered, ...right.keys(), ...left.keys()]);
  const items: Item[] = [];
  for (const id of ids) {
    const selected = choose(original.get(id), left.get(id), right.get(id));
    if (selected) items.push(selected);
  }
  return { data: { items, pref }, conflicts };
}

// Legacy local workspaces have independent UUIDs for the default categories.
export function importLocal(cloud: Data | undefined, local: Data) {
  const personal = local.items.filter((x) => !x.demo);
  if (!cloud) return { items: personal, pref: local.pref };
  const existing = mapItems(cloud.items);
  const aliases = new Map<string, string>();
  for (const cat of personal.filter((x) => x.kind === "cat" && !x.trash)) {
    const twin = cloud.items.find(
      (c) => c.kind === "cat" && !c.trash && c.title === cat.title,
    );
    if (twin) aliases.set(cat.id, twin.id);
  }
  const extra = personal
    .filter((x) => !aliases.has(x.id) && !existing.has(x.id))
    .map((x) => ({ ...x, category: aliases.get(x.category) || x.category }));
  return { ...cloud, items: [...cloud.items, ...extra] };
}
