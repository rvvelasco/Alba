import { useState, type FormEvent } from "react";
import {
  CalendarDays,
  Clock3,
  Flag,
  Tag,
  Bell,
  Repeat2,
  Star,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  Check,
  Folder,
  Layers,
  Book,
  Heart,
  Briefcase,
  Target,
} from "lucide-react";
import {
  labels,
  states,
  flags,
  isTask,
  scheduled,
  type Item,
  type Kind,
  colors,
  detect,
  fmt,
  shift,
} from "./model";
import { useApp, Head, Icon, kinds, useTime, type Panel } from "./ui";
import { lazy, Suspense } from "react";
const NoteEditor = lazy(() =>
  import("./notes").then((m) => ({ default: m.NoteEditor })),
);
export const projectIcons: Record<string, typeof Folder> = {
  Folder,
  Layers,
  Book,
  Heart,
  Briefcase,
  Target,
};
export function Fields({
  v,
  patch,
}: {
  v: Item;
  patch: (d: Partial<Item>) => void;
}) {
  const { items } = useApp();
  function link(field: "task" | "project", name: string) {
    return (
      <label>
        {name}
        <select
          value={v[field]}
          onChange={(e) => patch({ [field]: e.target.value })}
        >
          <option value="">Sin vincular</option>
          {items
            .filter((x) => x.kind === field)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
        </select>
      </label>
    );
  }
  return (
    <>
      {v.kind === "note" && (
        <>
          <label>
            Carpeta
            <input
              list="folders"
              value={v.folder}
              onChange={(e) => patch({ folder: e.target.value })}
              placeholder="Nombre de carpeta"
            />
          </label>
          <datalist id="folders">
            {Array.from(new Set(items.map((x) => x.folder))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </datalist>
          {link("task", "Tarea")}
        </>
      )}
      {link("project", "Proyecto")}
      <label>
        Etiquetas
        <input
          placeholder="Separadas por comas"
          value={v.tags}
          onChange={(e) => patch({ tags: e.target.value })}
        />
      </label>
    </>
  );
}
export function Editor({ panel }: { panel: Panel }) {
  const { save, close, open, items, cats, today, edit, toast, p } = useApp(),
    { date, time } = useTime();
  const [v, set] = useState(panel.item!),
    [advanced, show] = useState(!panel.quick),
    [field, select] = useState(""),
    [over, override] = useState<string[]>([]),
    [err, error] = useState(""),
    [sub, subSet] = useState("");
  const patch = (d: Partial<Item>) => {
    set((x) => ({ ...x, ...d }));
    error("");
  };
  const existing = panel.type === "Editar",
    quick = panel.quick && !advanced,
    task = isTask(v),
    plan = scheduled(v),
    event = v.kind === "event",
    habit = v.kind === "habit",
    project = v.kind === "project";
  const parsed =
    !existing && plan
      ? detect(v.title, today)
      : { clean: v.title, date: "", time: "" };
  const autoDate = !!parsed.date && !over.includes("date"),
    autoTime = !!parsed.time && !over.includes("time");
  const val = {
    ...v,
    date: autoDate ? parsed.date : v.date,
    time: autoTime ? parsed.time : v.time,
  };
  const update = (k: keyof Item, value: string | number) => {
    patch({ [k]: value });
    override([...over, k, ...(autoDate || autoTime ? ["parsed"] : [])]);
  };
  const title =
    parsed.clean && (autoDate || autoTime || over.includes("parsed"))
      ? parsed.clean
      : v.title;
  function addSub() {
    if (!sub.trim()) return;
    patch({ subs: [...v.subs, { title: sub.trim(), done: false }] });
    subSet("");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (
      [val.date, val.start].some(
        (d) => d && (d < "1900-01-01" || d > "9998-12-31"),
      )
    )
      return error("Elige una fecha entre 1900 y 9998.");
    if (!title.trim()) return error("Escribe un título.");
    if (
      plan &&
      !val.date &&
      (val.time || val.alarm || val.repeat || event || v.kind === "reminder")
    )
      return error("Elige una fecha.");
    if (v.start && val.date && v.start > val.date)
      return error("El inicio debe ser anterior o igual a la fecha final.");
    if (event && v.end && (!val.time || v.end <= val.time))
      return error("Revisa el horario del evento.");
    if (habit && !v.days.length) return error("Elige al menos un día.");
    if (
      task &&
      v.star &&
      v.status < 2 &&
      items.filter(
        (x) =>
          x.id !== v.id &&
          isTask(x) &&
          x.date === val.date &&
          x.star &&
          x.status < 2,
      ).length >= 3
    )
      return error("Ya tienes tres prioridades para ese día.");
    const out = {
      ...val,
      interval: Math.max(1, val.interval),
      title: title.trim(),
      anchor: panel.item?.date === val.date ? v.anchor : "",
      subs: sub.trim()
        ? [...v.subs, { title: sub.trim(), done: false }]
        : v.subs,
    };
    save(out, existing ? "Cambios guardados" : labels[v.kind] + " · Guardado");
    close();
  }
  function input(
    k: "start" | "date" | "time" | "end" | "description" | "extra",
    name: string,
    type = "text",
  ) {
    const common = {
      value: val[k],
      onChange: (e: any) => update(k, e.target.value),
    };
    return (
      <label>
        {name}
        {type === "area" ? (
          <textarea rows={3} {...common} />
        ) : (
          <input type={type} {...common} />
        )}
      </label>
    );
  }
  function options(
    k: keyof Item,
    name: string,
    opts: string[],
    index = false,
    values?: string[],
  ) {
    return (
      <label>
        {name}
        <select
          aria-label={name}
          value={String(val[k])}
          onChange={(e) => update(k, index ? +e.target.value : e.target.value)}
        >
          {opts.map((s, i) => (
            <option key={i} value={index ? i : values ? values[i] : s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const choices: Record<string, React.ReactNode> = {
    date: (
      <>
        {input("date", event ? "Fecha" : "Vencimiento", "date")}
        <div className="flex">
          <button
            type="button"
            className="link"
            onClick={() => update("date", today)}
          >
            Hoy
          </button>
          <button
            type="button"
            className="link"
            onClick={() => update("date", shift(today, 1))}
          >
            Mañana
          </button>
          {!event && (
            <button type="button" onClick={() => update("date", "")}>
              Sin fecha
            </button>
          )}
        </div>
      </>
    ),
    time: input("time", "Hora", "time"),
    priority: options("priority", "Prioridad", flags, true),
    category: options(
      "category",
      "Categoría",
      ["Sin categoría", ...cats.map((c) => c.title)],
      false,
      ["", ...cats.map((c) => c.id)],
    ),
    alarm: (
      <>
        {options(
          "alarm",
          "Recordatorio",
          [
            "Ninguno",
            "A la hora indicada",
            "5 min antes",
            "15 min antes",
            "30 min antes",
            "1 hora antes",
            "1 día antes",
          ],
          false,
          ["", "0", "5", "15", "30", "60", "1440"],
        )}
        {val.alarm && (
          <small>
            {!val.time && "Sin hora se usa 09:00. "}
            {!p.notify &&
              "Avisos dentro de alba. Activa las notificaciones en Configuración."}
          </small>
        )}
      </>
    ),
    repeat: (
      <>
        {options(
          "repeat",
          "Repetir",
          ["Nunca", "Diaria", "Semanal", "Mensual", "Personalizada"],
          false,
          ["", "Diaria", "Semanal", "Mensual", "Personalizada"],
        )}
        {v.repeat === "Personalizada" && (
          <div className="flex">
            <label>
              Cada
              <input
                type="number"
                min={1}
                max={365}
                value={v.interval || ""}
                required
                onChange={(e) =>
                  patch({
                    interval: Math.max(
                      1,
                      Math.min(365, Math.floor(+e.target.value)),
                    ),
                  })
                }
              />
            </label>
            {options("unit", "Unidad", ["días", "semanas", "meses"])}
          </div>
        )}
      </>
    ),
  };
  const chips: [string, typeof Star, string][] = [
    ["date", CalendarDays, val.date ? date(val.date) : "Fecha"],
    ["time", Clock3, time(val.time) || "Hora"],
    ["priority", Flag, val.priority ? flags[val.priority] : "Prioridad"],
    [
      "category",
      Tag,
      cats.find((c) => c.id === v.category)?.title || "Categoría",
    ],
    ["alarm", Bell, v.alarm ? "Aviso activo" : "Aviso"],
    ["repeat", Repeat2, v.repeat || "Repetir"],
  ];
  if (v.kind === "note" && !quick)
    return (
      <Suspense fallback={<p>Abriendo nota…</p>}>
        <NoteEditor item={v} />
      </Suspense>
    );
  return (
    <form onSubmit={submit} className="editform">
      <Head
        title={
          (existing
            ? "Editar "
            : quick
              ? event || v.kind === "reminder"
                ? "Nuevo "
                : "Nueva "
              : "Añadir ") + labels[v.kind].toLowerCase()
        }
      >
        {existing && (
          <Icon
            label="Eliminar"
            I={Trash2}
            onClick={() => {
              save({ ...panel.item!, trash: true }, "En la papelera");
              close();
            }}
          />
        )}
      </Head>
      <div className="scrollbody">
        {panel.quick && (
          <div className="types">
            {(["task", "note", "event", "reminder"] as Kind[]).map((k) => {
              const I = kinds[k];
              return (
                <button
                  key={k}
                  className={v.kind === k ? "active" : ""}
                  type="button"
                  onClick={() => {
                    select("");
                    patch({
                      kind: k,
                      alarm: k === "reminder" ? "0" : "",
                      date: k === "note" ? "" : v.date || today,
                      star: k === "task" && v.star,
                    });
                    if (k === "note") show(true);
                  }}
                >
                  <I size={18} />
                  {labels[k]}
                </button>
              );
            })}
          </div>
        )}
        <textarea
          rows={1}
          data-focus=""
          className="titleinput"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          aria-label="Título"
          placeholder={
            v.kind === "inbox"
              ? "Idea, enlace o pendiente…"
              : task
                ? "¿Qué quieres hacer?"
                : "Título"
          }
          value={v.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
        {(autoDate || autoTime) && (
          <div className="parsed">
            <button
              type="button"
              onClick={() => select(autoDate ? "date" : "time")}
            >
              <CalendarDays size={15} />
              {fmt(val.date, "d MMM")} {time(val.time)}
            </button>
            <button type="button" onClick={() => override(["date", "time"])}>
              Ignorar
            </button>
          </div>
        )}
        {quick ? (
          <>
            <div className="chips">
              {chips
                .filter(([k]) => !event || k !== "priority")
                .map(([k, I, s]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => select(field === k ? "" : k)}
                    className={field === k ? "active" : ""}
                  >
                    <I size={16} />
                    {s}
                  </button>
                ))}
            </div>
            {field && <div className="quickfield">{choices[field]}</div>}
            <button className="muted" type="button" onClick={() => show(true)}>
              <ChevronDown size={16} />
              Más opciones
            </button>
          </>
        ) : (
          <>
            {v.kind !== "cat" && input("description", "Descripción", "area")}
            {v.series && v.id.includes("@") && (
              <div className="hint">
                Los cambios afectan solo a esta fecha.{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() => edit(items.find((x) => x.id === v.series)!)}
                >
                  Editar serie
                </button>
              </div>
            )}
            {plan && (
              <>
                <div className="fields">
                  {choices.date}
                  {choices.time}
                  {event ? input("end", "Hasta", "time") : choices.priority}
                  {choices.category}
                  {choices.alarm}
                  {!v.id.includes("@") && choices.repeat}
                  {task && (
                    <>
                      {options("status", "Estado", states, true)}
                      {input("start", "Inicio", "date")}
                    </>
                  )}
                </div>
                {task && (
                  <>
                    <button
                      className={v.star ? "active" : ""}
                      type="button"
                      onClick={() => patch({ star: !v.star })}
                    >
                      <Star size={18} fill={v.star ? "currentColor" : "none"} />
                      Prioridad del día
                    </button>
                    <div className="fields">
                      <Fields v={v} patch={patch} />
                    </div>
                    <h3>Subtareas</h3>
                    {v.subs.map((s, i) => (
                      <div key={i} className="flex">
                        <input
                          aria-label="Completar subtarea"
                          type="checkbox"
                          checked={s.done}
                          onChange={() =>
                            patch({
                              subs: v.subs.map((a) =>
                                a === s ? { ...s, done: !s.done } : a,
                              ),
                            })
                          }
                        />
                        <input
                          value={s.title}
                          aria-label="Subtarea"
                          onChange={(e) =>
                            patch({
                              subs: v.subs.map((a) =>
                                a === s ? { ...s, title: e.target.value } : a,
                              ),
                            })
                          }
                        />
                        <Icon
                          I={Trash2}
                          label="Quitar"
                          onClick={() =>
                            patch({ subs: v.subs.filter((a) => a !== s) })
                          }
                        />
                      </div>
                    ))}
                    <div className="flex">
                      <input
                        value={sub}
                        onChange={(e) => subSet(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSub();
                          }
                        }}
                        placeholder="Añadir subtarea"
                      />
                      <Icon label="Añadir subtarea" I={Plus} onClick={addSub} />
                    </div>
                    {input("extra", "Notas adicionales", "area")}
                    {items
                      .filter((x) => x.kind === "note" && x.task === v.id)
                      .map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          className="link"
                          onClick={() => edit(x)}
                        >
                          {x.title}
                        </button>
                      ))}
                  </>
                )}
              </>
            )}
            {habit && (
              <>
                {input("start", "Inicio", "date")}
                <label>
                  Objetivo diario
                  <input
                    type="number"
                    min={1}
                    max={999}
                    required
                    value={v.goal || ""}
                    onChange={(e) => patch({ goal: +e.target.value })}
                  />
                </label>
                <h3>Repetir cada semana</h3>
                <div className="daybuttons">
                  {["L", "M", "X", "J", "V", "S", "D"].map((s, i) => {
                    const n = (i + 1) % 7;
                    return (
                      <button
                        type="button"
                        key={s}
                        className={v.days.includes(n) ? "primary" : ""}
                        onClick={() =>
                          patch({
                            days: v.days.includes(n)
                              ? v.days.filter((a) => a !== n)
                              : [...v.days, n],
                          })
                        }
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {project && (
              <>
                <div className="fields">
                  {input("start", "Inicio", "date")}
                  {input("date", "Objetivo", "date")}
                </div>
                <div className="chips">
                  {Object.entries(projectIcons).map(([s, I], i) => (
                    <Icon
                      key={s}
                      I={I}
                      label={"Icono " + (i + 1)}
                      onClick={() => patch({ icon: s })}
                      className={v.icon === s ? "active" : ""}
                    />
                  ))}
                </div>
              </>
            )}
            {(project || v.kind === "cat") && (
              <label>
                Color
                <input
                  type="color"
                  value={v.color}
                  onChange={(e) => patch({ color: e.target.value })}
                />
              </label>
            )}
            {v.kind === "inbox" && (
              <>
                <h3>Convertir en</h3>
                <div className="chips">
                  {(["task", "event", "note", "project"] as Kind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        patch({
                          kind: k,
                          date: k === "event" ? today : "",
                          body: v.description,
                        })
                      }
                    >
                      {labels[k]}
                    </button>
                  ))}
                </div>
                {/^https?:\/\//i.test(v.title) && (
                  <a href={v.title} target="_blank" rel="noreferrer">
                    Abrir enlace
                  </a>
                )}
              </>
            )}
          </>
        )}
      </div>
      <div className="submit">
        {err && (
          <small className="danger" role="alert">
            {err}
          </small>
        )}
        <button className="primary">
          <Check size={18} />
          {existing ? "Guardar cambios" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
