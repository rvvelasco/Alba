import { useState, useEffect } from "react";
import {
  Timer,
  Pause,
  Play,
  RotateCcw,
  Search,
  Star,
  CalendarDays,
  Check,
  Focus,
  Copy,
  Trash2,
  SquarePen,
  Plus,
  ArrowUp,
  ArrowDown,
  Inbox,
  Flag,
  Sunrise,
  MoonStar,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import {
  type Item,
  type Kind,
  labels,
  scheduled,
  isTask,
  pending,
  plain,
  shift,
  expand,
  flags,
  fmt,
  sections,
  cap,
} from "./model";
import {
  Head,
  useApp,
  Icon,
  Empty,
  views,
  kinds,
  type Panel,
  useTime,
} from "./ui";
import { Rows, flagColors } from "./tasks";
import { Editor } from "./editor";
function Finder() {
  const { items, go, create, edit, open, p } = useApp(),
    [q, set] = useState(""),
    [i, index] = useState(0);
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const entries = [
    ...items.map((x) => ({
      s: x.title,
      match: [
        x.tags,
        x.description,
        x.extra,
        x.folder,
        plain(x.body),
        ...x.subs.map((a) => a.title),
      ].join(" "),
      label: labels[x.kind],
      I: kinds[x.kind],
      fn: () => edit(x),
    })),
    ...(
      ["task", "note", "event", "reminder", "project", "habit"] as Kind[]
    ).map((k) => ({
      s: "Crear " + labels[k].toLowerCase(),
      I: Plus,
      fn: () => create(k),
      label: "Acción",
      match: "",
    })),
    ...["Modo mañana", "Modo enfoque", "Cierre del día"].map((s, i) => ({
      s,
      I: [Sunrise, Focus, MoonStar][i],
      fn: () => open(s),
      label: "Modo",
      match: "",
    })),
    ...Object.entries(views).map(([s, I]) => ({
      s,
      I,
      fn: () => go(s),
      label: "Ir a",
      match: "",
    })),
  ];
  const matches = entries
    .filter((x) => norm(x.s + " " + x.match).includes(norm(q)))
    .slice(0, 50);
  return (
    <>
      <Head title="Buscar" />
      <label className="search">
        <Search size={19} />
        <input
          data-focus=""
          placeholder="Busca o escribe un comando…"
          value={q}
          onChange={(e) => {
            index(0);
            set(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              matches[i]?.fn();
            }
            if (e.key.startsWith("Arrow") && matches.length) {
              e.preventDefault();
              const n =
                (i + (e.key === "ArrowUp" ? -1 : 1) + matches.length) %
                matches.length;
              index(n);
              document
                .getElementById("match-" + n)
                ?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
      </label>
      <div className="scrollbody menu">
        {matches.map(({ s, fn, I, label }, j) => (
          <button
            id={"match-" + j}
            className={i === j ? "selected" : ""}
            key={j}
            onClick={fn}
          >
            <I />
            <span>{s}</span>
            <small>{label}</small>
          </button>
        ))}
        {!matches.length && <Empty>Sin resultados.</Empty>}
      </div>
    </>
  );
}
function FocusMode({ x }: { x?: Item }) {
  const { items, open, close, toggle, today, create } = useApp();
  const [duration, set] = useState(25),
    [until, start] = useState(0),
    [left, remaining] = useState(1500);
  useEffect(() => {
    if (!until) return;
    const tick = () => {
      const n = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      remaining(n);
      if (n === 0) {
        start(0);
        navigator.vibrate?.([100, 100, 100]);
      }
    };
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [until]);
  const tasks = items
    .filter((a) => isTask(a) && pending(a))
    .sort((a, b) => Number(b.date === today) - Number(a.date === today));
  function reset(n: number) {
    start(0);
    set(n);
    remaining(n * 60);
  }
  return (
    <>
      <Head title="Modo enfoque" />
      {!x ? (
        <div className="scrollbody menu">
          <p>Elige una tarea para empezar.</p>
          {tasks.map((a) => (
            <button key={a.id} onClick={() => open("Modo enfoque", a)}>
              <Focus />
              {a.title}
              <ChevronRight />
            </button>
          ))}
          <button onClick={() => create()}>
            <Plus />
            Crear tarea
          </button>
        </div>
      ) : (
        <div className="focus">
          <Focus size={30} />
          <h1>{x.title}</h1>
          <select
            aria-label="Temporizador"
            value={duration}
            onChange={(e) => reset(+e.target.value)}
          >
            {[0, 5, 15, 25, 45, 60].map((n) => (
              <option key={n} value={n}>
                {n ? n + " minutos" : "Sin temporizador"}
              </option>
            ))}
          </select>
          {duration > 0 && (
            <>
              <strong>
                {String(Math.floor(left / 60)).padStart(2, "0")}:
                {String(left % 60).padStart(2, "0")}
              </strong>
              <div className="flex">
                <Icon
                  I={RotateCcw}
                  label="Reiniciar"
                  onClick={() => reset(duration)}
                />
                <button
                  className="secondary"
                  onClick={() => {
                    if (!left) remaining(duration * 60);
                    start(
                      until ? 0 : Date.now() + (left || duration * 60) * 1000,
                    );
                  }}
                >
                  {until ? <Pause size={18} /> : <Play size={18} />}
                  {until ? "Pausar" : !left ? "Repetir" : "Iniciar"}
                </button>
              </div>
            </>
          )}
          <button
            className="primary"
            onClick={() => {
              toggle(x);
              close();
            }}
          >
            <Check size={18} />
            Completar tarea
          </button>
        </div>
      )}
    </>
  );
}
function Review({ evening }: { evening: boolean }) {
  const { items, today, prefs, close, open, create, update, data, save } =
    useApp();
  const tasks = items.filter(
    (x) => isTask(x) && x.date && x.date <= today && pending(x),
  );
  const done = items.filter(
    (x) => isTask(x) && x.date === today && x.status === 2,
  );
  const target = evening ? shift(today, 1) : today;
  const meetings = expand(items, target, target).filter(
    (x) => x.kind === "event",
  );
  const chosen = tasks.filter((x) => x.star && x.date === today);
  return (
    <>
      <Head title={evening ? "Cierre del día" : "Modo mañana"} />
      <div className="scrollbody reviewbody">
        <h2>{cap(fmt(today))}</h2>
        <p>
          {done.length} completadas hoy · {tasks.length} pendientes
        </p>
        {evening && <Rows list={done} />}
        <h3>Pendientes</h3>
        {tasks.map((x) => (
          <div key={x.id} className="row">
            <button onClick={() => open("Editar", x)}>{x.title}</button>
            {evening || x.date < today ? (
              <button
                className="link"
                onClick={() => save({ ...x, date: target })}
              >
                {evening ? "Mañana" : "Hoy"}
                <ChevronRight size={15} />
              </button>
            ) : (
              <Icon
                I={Star}
                label="Destacar"
                className={x.star ? "active" : ""}
                onClick={() => {
                  if (x.star || chosen.length < 3)
                    save({ ...x, star: !x.star });
                }}
              />
            )}
          </div>
        ))}
        {evening && !!tasks.length && (
          <button
            className="link"
            onClick={() =>
              update(
                data.items.map((x) =>
                  tasks.includes(x) ? { ...x, date: target } : x,
                ),
              )
            }
          >
            Pasar todas a mañana
          </button>
        )}
        {!tasks.length && <p>No quedan pendientes.</p>}
        <h3>{evening ? "Mañana" : "Hoy"} · Compromisos</h3>
        {meetings.length ? (
          <Rows list={meetings} drag={false} />
        ) : (
          <p>No hay eventos programados.</p>
        )}
        {evening && (
          <Rows
            list={items.filter(
              (x) => x.date === target && isTask(x) && pending(x),
            )}
          />
        )}
        <button
          className="link"
          onClick={() => create("task", { date: target })}
        >
          <Plus size={18} />
          Añadir tarea para {evening ? "mañana" : "hoy"}
        </button>
      </div>
      <div className="submit">
        <button
          className="primary"
          onClick={() => {
            prefs({ review: today });
            close();
          }}
        >
          {evening ? "Terminar el día" : "Empezar el día"}
        </button>
      </div>
    </>
  );
}
export function Panels({ panel }: { panel: Panel }) {
  const { type, list } = panel,
    x = panel.item!;
  const {
    p,
    open,
    close,
    save,
    day,
    setDay,
    create,
    data,
    items,
    update,
    prefs,
    edit,
    today,
    toast,
  } = useApp();
  const [d, set] = useState(shift(today, 1));
  if (["Crear", "Editar"].includes(type)) return <Editor panel={panel} />;
  if (type === "Buscar") return <Finder />;
  if (type === "Modo enfoque") return <FocusMode x={x} />;
  if (type === "Modo mañana" || type === "Cierre del día")
    return <Review evening={type === "Cierre del día"} />;
  const tasks = items.filter((a) => a.date === day && isTask(a) && pending(a));
  const highlighted = tasks.filter((a) => a.star);
  const prioritize = (a: Item) => {
    if (
      !a.star &&
      items.filter(
        (b) => b.star && b.date === a.date && isTask(b) && pending(b),
      ).length >= 3
    ) {
      open("Prioridades");
      return;
    }
    save({ ...a, star: !a.star });
  };
  function move(dir: number) {
    const a = data.items.slice(),
      i = a.indexOf(x),
      other = a.filter(
        (y) =>
          y.kind === x.kind &&
          y.date === x.date &&
          y.star === x.star &&
          !y.trash &&
          pending(y),
      ),
      j = a.indexOf(other[other.indexOf(x) + dir]);
    if (i >= 0 && j >= 0) {
      [a[i], a[j]] = [a[j], a[i]];
      update(a, "Orden guardado");
    }
    close();
  }
  return (
    <>
      <Head title={type} />
      <div className="scrollbody menu">
        {type === "Ir a una fecha" && (
          <>
            <label>
              Selecciona el día
              <input
                type="date"
                min="1900-01-01"
                max="9998-12-31"
                value={day}
                onChange={(e) => {
                  if (e.target.value && e.target.validity.valid)
                    setDay(e.target.value);
                }}
              />
            </label>
            {[
              ["Semana anterior", -7],
              ["Hoy", 0],
              ["Semana siguiente", 7],
            ].map(([name, n]) => (
              <button
                key={name}
                onClick={() => {
                  setDay(n ? shift(day, Number(n)) : "");
                  close();
                }}
              >
                <CalendarDays />
                {name}
              </button>
            ))}
            <button className="primary" onClick={close}>
              Listo
            </button>
          </>
        )}
        {type === "Acciones" && (
          <>
            <button onClick={() => edit(x)}>
              <SquarePen />
              Editar
            </button>
            {isTask(x) && (
              <>
                <button onClick={() => open("Modo enfoque", x)}>
                  <Focus />
                  Modo enfoque
                </button>
                <button
                  onClick={() => {
                    close();
                    prioritize(x);
                  }}
                >
                  <Star />
                  {x.star ? "Quitar de prioridades" : "Destacar en prioridades"}
                </button>
                <button onClick={() => open("Prioridad", x)}>
                  <Flag />
                  Prioridad
                </button>
                <button onClick={() => move(-1)}>
                  <ArrowUp />
                  Subir
                </button>
                <button onClick={() => move(1)}>
                  <ArrowDown />
                  Bajar
                </button>
              </>
            )}
            {scheduled(x) && (
              <button onClick={() => open("Reprogramar", x, [x])}>
                <CalendarDays />
                Reprogramar
              </button>
            )}
            <button
              onClick={() => {
                save(
                  {
                    ...x,
                    id: crypto.randomUUID(),
                    series: "",
                    skip: [],
                    star: false,
                    demo: false,
                    title: x.title + " (copia)",
                  },
                  "Copia creada",
                );
                close();
              }}
            >
              <Copy />
              Duplicar
            </button>
            <button
              className="danger"
              onClick={() => {
                save({ ...x, trash: true }, "En la papelera");
                close();
              }}
            >
              <Trash2 />
              Eliminar
            </button>
          </>
        )}
        {type === "Reprogramar" && (
          <>
            <label>
              Fecha
              <input
                type="date"
                value={d}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <button
              disabled={!d || d < "1900-01-01" || d > "9998-12-31"}
              className="primary"
              onClick={() => {
                if (list!.length === 1)
                  save(
                    { ...list![0], date: d, anchor: "" },
                    "Fecha actualizada",
                  );
                else
                  update(
                    data.items.map((a) =>
                      list!.some((b) => b.id === a.id)
                        ? { ...a, date: d, anchor: "" }
                        : a,
                    ),
                    "Fechas actualizadas",
                  );
                close();
              }}
            >
              Reprogramar ({list!.length})
            </button>
          </>
        )}
        {type === "Prioridad" &&
          flags.map((s, i) => (
            <button
              key={s}
              onClick={() => {
                save({ ...x, priority: i }, "Prioridad modificada");
                close();
              }}
            >
              <Flag style={{ color: flagColors[i] }} />
              {s}
              {x.priority === i && <Check />}
            </button>
          ))}
        {type === "Prioridades" && (
          <>
            <p>Elige hasta tres tareas para el día.</p>
            {tasks.map((a) => (
              <button
                key={a.id}
                disabled={!a.star && highlighted.length >= 3}
                onClick={() => prioritize(a)}
              >
                <Star fill={a.star ? "currentColor" : "none"} />
                {a.title}
              </button>
            ))}
            {highlighted.length < 3 && (
              <button onClick={() => create("task", { date: day, star: true })}>
                <Plus />
                Nueva prioridad
              </button>
            )}
          </>
        )}
        {type === "Atajos de teclado" &&
          [
            ["Buscar y ejecutar comandos", "⌘ / Ctrl + K"],
            ["Nueva tarea", "N"],
            ["Editar título de una tarea enfocada", "F2"],
            ["Deshacer", "⌘ / Ctrl + Z"],
            ["Cerrar", "Esc"],
            ["Atajos", "?"],
          ].map(([s, k]) => (
            <div key={s} className="row">
              <span>{s}</span>
              <kbd>{k}</kbd>
            </div>
          ))}
        {type === "Personalizar Inicio" && (
          <>
            <p>
              Cambia la visibilidad y el orden en móvil. En escritorio se
              conserva el orden dentro de cada columna.
            </p>
            {p.order.map((s, i) => {
              const swap = (j: number) => {
                const order = p.order.slice();
                if (j < 0 || j >= order.length) return;
                [order[i], order[j]] = [order[j], order[i]];
                prefs({ order });
              };
              return (
                <div className="row" key={s}>
                  <label className="flex">
                    <input
                      type="checkbox"
                      checked={!p.hidden.includes(s)}
                      onChange={() =>
                        prefs({
                          hidden: p.hidden.includes(s)
                            ? p.hidden.filter((n) => n !== s)
                            : [...p.hidden, s],
                        })
                      }
                    />
                    {s}
                  </label>
                  <div className="flex">
                    <Icon
                      I={ArrowUp}
                      label="Subir"
                      onClick={() => swap(i - 1)}
                    />
                    <Icon
                      I={ArrowDown}
                      label="Bajar"
                      onClick={() => swap(i + 1)}
                    />
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </>
  );
}
