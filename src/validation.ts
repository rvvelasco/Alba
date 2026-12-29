import { z } from "zod";
import { labels, sections, type Data } from "./model.ts";
const time = z.union([z.literal(""), z.iso.time({ precision: -1 })]);
const date = z.union([
  z.literal(""),
  z.iso.date().refine((v) => v >= "1900-01-01" && v <= "9998-12-31"),
]);
const text = z.string(),
  bool = z.boolean(),
  color = text.regex(/^#[\da-f]{6}$/i),
  positive = z.number().int().min(1).max(999);
const item = z.object({
  id: z.uuid(),
  title: text,
  kind: z.enum(Object.keys(labels)),
  date,
  time,
  start: date,
  end: time,
  description: text,
  body: text,
  extra: text,
  tags: text,
  category: text,
  project: text,
  task: text,
  folder: text,
  icon: z.enum(["Folder", "Layers", "Book", "Heart", "Briefcase", "Target"]),
  color,
  priority: z.number().int().min(0).max(4),
  status: z.number().int().min(0).max(3),
  star: bool,
  pin: bool,
  fav: bool,
  trash: bool,
  demo: bool,
  repeat: z.enum(["", "Diaria", "Semanal", "Mensual", "Personalizada"]),
  interval: positive,
  unit: z.enum(["días", "semanas", "meses"]),
  alarm: z.enum(["", "0", "5", "15", "30", "60", "1440"]),
  days: z.array(z.number().int().min(0).max(6)),
  goal: positive,
  history: z.record(z.iso.date(), z.number()),
  modified: z.number(),
  subs: z.array(z.object({ title: text, done: bool })),
  skip: z.array(date),
  series: text,
  anchor: date,
});
const pref = z.object({
  name: text,
  photo: text.regex(/^$|^data:image\/(png|jpeg|webp);base64,/),
  theme: z.enum(["Claro", "Oscuro", "Automático"]),
  accent: color,
  sun: bool,
  h12: bool,
  dateFormat: z.enum(["d MMM", "dd/MM/yyyy", "yyyy-MM-dd"]),
  zone: text.refine((v) => {
    try {
      new Intl.DateTimeFormat("es", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }),
  compact: bool,
  notify: bool,
  order: z
    .array(z.enum(sections))
    .length(sections.length)
    .refine((v) => new Set(v).size === sections.length),
  hidden: z.array(text),
  fold: z.array(text),
  rail: bool,
  review: text,
});
export function validate(raw: unknown) {
  const data = z.object({ items: z.array(item), pref }).parse(raw);
  if (new Set(data.items.map((x) => x.id)).size !== data.items.length)
    throw Error();
  return data as Data;
}
