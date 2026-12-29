import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from "date-fns";
import { es } from "date-fns/locale";
import { TZDate } from "@date-fns/tz";
export const labels = {
  task: "Tarea",
  note: "Nota",
  event: "Evento",
  reminder: "Recordatorio",
  project: "Proyecto",
  habit: "Hábito",
  inbox: "Captura",
  cat: "Categoría",
};
export type Kind = keyof typeof labels;
export const flags = ["Sin prioridad", "Urgente", "Alta", "Media", "Baja"];
export const states = ["Pendiente", "En progreso", "Completada", "Cancelada"];
export const sections = [
  "Progreso del día",
  "Prioridades",
  "Tareas de hoy",
  "Próximamente",
  "Notas fijadas",
  "Captura rápida",
];
export const colors = [
  "#8b77e7",
  "#478eed",
  "#ecaa4c",
  "#39aa87",
  "#e37995",
  "#6366f1",
  "#d96655",
  "#77797e",
];
export const key = (date: Date) => format(date, "yyyy-MM-dd");
export const shift = (d: string, n: number) => key(addDays(parseISO(d), n));
export const month = (d: string, n: number) => key(addMonths(parseISO(d), n));
export const gap = (d: string, t: string) =>
  differenceInCalendarDays(parseISO(d), parseISO(t));
export const week = (d: string, sun = false) =>
  key(startOfWeek(parseISO(d), { weekStartsOn: sun ? 0 : 1 }));
export const days = (start: string, n = 7) =>
  Array.from({ length: n }, (_, i) => shift(start, i));
export const fmt = (d: string, f = "EEEE, d 'de' MMMM") =>
  d ? format(parseISO(d), f, { locale: es }) : "Sin fecha";
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function relative(d: string, t: string) {
  const n = gap(d, t);
  return n === 0
    ? "Hoy"
    : n === 1
      ? "Mañana"
      : n === -1
        ? "Ayer"
        : n > 1 && n < 7
          ? "En " + n + " días"
          : fmt(d, "d MMM");
}
export function clock(s: string, h12: boolean) {
  if (!s || !h12) return s;
  const [h, m] = s.split(":");
  return (+h % 12 || 12) + ":" + m + (+h < 12 ? " a. m." : " p. m.");
}
export const fresh = (
  kind: Kind,
  title = "",
  init: Partial<ItemBase> = {},
) => ({
  id: crypto.randomUUID() as string,
  kind,
  title,
  date: "",
  start: "",
  time: "",
  end: "",
  description: "",
  body: "",
  extra: "",
  tags: "",
  category: "",
  project: "",
  task: "",
  folder: "",
  icon: "Folder",
  color: colors[0],
  priority: 0,
  status: 0,
  star: false,
  pin: false,
  fav: false,
  trash: false,
  demo: false,
  repeat: "",
  interval: 1,
  unit: "días",
  alarm: "",
  days: [0, 1, 2, 3, 4, 5, 6],
  goal: 1,
  history: {} as Record<string, number>,
  modified: Date.now(),
  subs: [] as { title: string; done: boolean }[],
  skip: [] as string[],
  series: "",
  anchor: "",
  ...init,
});
type ItemBase = {
  date: string;
  start: string;
  time: string;
  priority: number;
  star: boolean;
  category: string;
  status: number;
  color: string;
  project: string;
  body: string;
  pin: boolean;
  goal: number;
  description: string;
  alarm: string;
  task: string;
  icon: string;
};
export type Item = ReturnType<typeof fresh>;
export const settings = {
  name: "Alex",
  photo: "",
  theme: "Claro",
  accent: "#6366f1",
  sun: false,
  h12: false,
  dateFormat: "d MMM",
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  compact: false,
  notify: false,
  order: sections,
  hidden: [] as string[],
  fold: [] as string[],
  rail: false,
  review: "",
};
export type Pref = typeof settings;
export type Data = { items: Item[]; pref: Pref };
export const isTask = (x: Item) => ["task", "reminder"].includes(x.kind);
export const pending = (x: Item) => x.status < 2;
export const scheduled = (x: Item) => x.kind === "event" || isTask(x);
export const chrono = (a: Item, b: Item) =>
  ((a.date || "z") + (a.time || "z")).localeCompare(
    (b.date || "z") + (b.time || "z"),
  );
export const plain = (s: string) =>
  new DOMParser()
    .parseFromString(s.replaceAll("</li>", " · </li>"), "text/html")
    .body.textContent?.replace(/ · $/, "") || "";
export function seed(d: string, demo = true): Data {
  const cats = ["Personal", "Trabajo", "Estudios", "Salud", "Finanzas"].map(
    (s, i) => fresh("cat", s, { color: colors[i] }),
  );
  if (!demo) return { items: cats, pref: settings };
  const category = (i: number) => cats[i].id;
  const pr = fresh("project", "Rediseño web", {
    date: shift(d, 18),
    start: d,
    icon: "Layers",
    description: "Preparar el lanzamiento de la nueva web.",
  });
  const task = (
    title: string,
    time: string,
    c: number,
    priority: number,
    status = 0,
  ) =>
    fresh("task", title, {
      time,
      date: d,
      category: category(c),
      priority,
      star: priority > 0,
      status,
    });
  const items = [
    task("Terminar presentación", "10:30", 1, 1),
    task("Revisar presupuesto", "13:00", 0, 2),
    task("Ir al gimnasio", "18:30", 3, 3),
    task("Responder correos", "15:00", 1, 0),
    task("Leer 20 páginas", "21:00", 2, 0),
    task("Planificar la semana", "08:00", 0, 0, 2),
    task("Revisar el correo del equipo", "09:00", 1, 0, 2),
    ...[
      "Cita médica",
      "Entrega de proyecto",
      "Comida con amigos",
      "Reunión de equipo",
    ].map((title, i) =>
      fresh("event", title, {
        date: shift(d, [1, 3, 4, 6][i]),
        time: ["10:00", "16:00", "14:30", "09:00"][i],
        category: category([3, 1, 0, 1][i]),
      }),
    ),
    fresh("note", "Ideas para el proyecto", {
      pin: true,
      project: pr.id,
      body: "<p>Revisar la paleta de color y preparar referencias para la nueva web.</p>",
    }),
    fresh("note", "Lista de la compra", {
      pin: true,
      body: "<ul><li>Fruta de temporada</li><li>Café</li><li>Pan integral</li></ul>",
    }),
    pr,
    fresh("habit", "Leer cada día", { start: shift(d, -7) }),
    fresh("habit", "Beber agua", { goal: 8, start: d }),
    fresh("inbox", "Buscar rutas de senderismo para el fin de semana"),
  ];
  items[0].project = pr.id;
  items[6].project = pr.id;
  items[0].subs = [
    { title: "Preparar diapositivas", done: true },
    { title: "Revisar cifras", done: false },
    { title: "Enviar al equipo", done: false },
  ];
  return {
    items: [...cats, ...items.map((x) => ({ ...x, demo: true }))],
    pref: settings,
  };
}
const weekdays = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];
export function detect(title: string, today: string) {
  let date = "",
    time = "";
  const clean = title
    .replace(
      /\b(?:el\s+)?(pasado mañana|mañana|hoy|domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|en \d+ días?|\d{1,2}\/\d{1,2}(?:\/\d{4})?)\b/i,
      (m, raw: string) => {
        const day = raw
          .toLowerCase()
          .replace("mier", "miér")
          .replace("sab", "sáb");
        if (day.includes("/")) {
          const [dd, mm, y] = day.split("/");
          date = [
            y || today.slice(0, 4),
            mm.padStart(2, "0"),
            dd.padStart(2, "0"),
          ].join("-");
          if (!y && today > date) date = +date.slice(0, 4) + 1 + date.slice(4);
          if (
            isNaN(+parseISO(date)) ||
            date < "1900-01-01" ||
            date > "9998-12-31"
          ) {
            date = "";
            return m;
          }
        } else
          date = shift(
            today,
            day === "hoy"
              ? 0
              : day === "mañana"
                ? 1
                : day === "pasado mañana"
                  ? 2
                  : day.startsWith("en ")
                    ? Math.min(3650, +day.split(" ")[1])
                    : (weekdays.indexOf(day) - parseISO(today).getDay() + 7) %
                        7 || 7,
          );
        return "";
      },
    )
    .replace(/\b(?:a las?\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i, (_, h, m) => {
      time = h.padStart(2, "0") + ":" + m;
      return "";
    })
    .replace(/\s+/g, " ")
    .trim();
  return { date, time, clean };
}
export function occurrence(x: Item, n: number) {
  const k =
    x.repeat === "Personalizada" ? Math.max(1, Math.floor(x.interval)) : 1;
  const unit = x.repeat === "Personalizada" ? x.unit : x.repeat;
  const monthly = ["Mensual", "meses"].includes(unit);
  const step = k * n * (["Semanal", "semanas"].includes(unit) ? 7 : 1);
  const result = monthly
    ? addMonths(parseISO(x.date), step)
    : addDays(parseISO(x.date), step);
  return !Number.isFinite(+result) || result.getFullYear() > 9998
    ? ""
    : key(result);
}
function firstOccurrence(x: Item, from: string) {
  let low = 1,
    high = Math.max(1, gap(from, x.date) + 1);
  while (low < high) {
    const mid = Math.floor((low + high) / 2),
      candidate = occurrence(x, mid);
    if (candidate && candidate < from) low = mid + 1;
    else high = mid;
  }
  return low;
}
export function expand(items: Item[], from: string, to: string) {
  const out: Item[] = [];
  for (const x of items) {
    if (!x.date || !scheduled(x) || x.date > to || x.status === 3) continue;
    if (x.date >= from) out.push(x);
    if (x.kind === "event" && x.repeat) {
      let n = firstOccurrence(x, from);
      for (let d = occurrence(x, n); d && d <= to; d = occurrence(x, ++n))
        if (!x.skip.includes(d))
          out.push({ ...x, id: x.id + "@" + d, date: d, series: x.id });
    }
  }
  return out.sort(chrono);
}
export function saveItem(items: Item[], item: Item) {
  let x = { ...item, modified: Date.now() };
  if (x.series && x.id.includes("@")) {
    const date = x.id.split("@")[1];
    items = items.map((a) =>
      a.id === x.series ? { ...a, skip: [...a.skip, date] } : a,
    );
    x = { ...x, id: crypto.randomUUID(), series: "", repeat: "" };
  }
  const old = items.find((a) => a.id === x.id);
  let next = old ? items.map((a) => (a.id === x.id ? x : a)) : [...items, x];
  if (
    isTask(x) &&
    x.repeat &&
    x.date &&
    x.status === 2 &&
    old?.status !== 2 &&
    !x.trash
  ) {
    const series = x.series || x.id;
    const anchor = x.anchor || x.date;
    const source = { ...x, date: anchor };
    const due = occurrence(source, firstOccurrence(source, shift(x.date, 1)));
    if (due && !items.some((a) => a.series === series && a.date === due))
      next.push({
        ...x,
        id: crypto.randomUUID(),
        status: 0,
        series,
        anchor,
        date: due,
        subs: x.subs.map((s) => ({ ...s, done: false })),
      });
  }
  return next;
}
export const nowIn = (zone: string) => new TZDate(Date.now(), zone);
export function alarmTime(x: Item, zone: string) {
  const [y, m, d] = x.date.split("-").map(Number),
    [h, min] = (x.time || "09:00").split(":").map(Number);
  return +new TZDate(y, m - 1, d, h, min, zone) - Number(x.alarm) * 60000;
}
