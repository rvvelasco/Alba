import { useEffect, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Ellipsis,
  Star,
  ListChecks,
  Pin,
  StickyNote,
  Plus,
  Focus,
  Sunrise,
  MoonStar,
  ArrowRight,
  Check,
  CalendarClock,
  AlarmClock,
  SlidersHorizontal,
  Send,
  type LucideIcon,
} from "lucide-react";
import { useApp, Icon, useSwipe, useTime, Empty } from "./ui";
import {
  isTask,
  pending,
  fmt,
  week,
  days,
  shift,
  expand,
  cap,
  relative,
  sections,
  plain,
  fresh,
  type Item,
} from "./model";
import { Rows } from "./tasks";
export function Week({
  day,
  setDay,
}: {
  day: string;
  setDay: (d: string) => void;
}) {
  const { items, p, today } = useApp();
  const range = days(week(day, p.sun)),
    list = expand(items, range[0], range[6]);
  const move = (i: number) => setDay(shift(day, 7 * i));
  const swipe = useSwipe((r) => move(r ? -1 : 1));
  return (
    <div className="week card" {...swipe}>
      <Icon label="Semana anterior" I={ChevronLeft} onClick={() => move(-1)} />
      {range.map((d) => (
        <button
          key={d}
          aria-label={fmt(d)}
          aria-pressed={day === d}
          className={
            (day === d ? "current " : "") + (d === today ? "today" : "")
          }
          onClick={() => setDay(d)}
        >
          <span className="short">
            {fmt(d, "EEE").startsWith("mi") ? "X" : fmt(d, "EEEEE")}
          </span>
          <span className="long">{fmt(d, "EEE")}</span>
          <b>{fmt(d, "d")}</b>
          <i className={list.some((x) => x.date === d) ? "busy" : ""} />
        </button>
      ))}
      <Icon label="Semana siguiente" I={ChevronRight} onClick={() => move(1)} />
    </div>
  );
}
function Block({
  name,
  I,
  actions,
  children,
  count,
}: {
  name: string;
  I: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  count?: number;
}) {
  const { p, prefs, day, today } = useApp(),
    fold = p.fold.includes(name);
  return (
    <section className={"card block " + (fold ? "fold" : "")}>
      <div className="row blockhead">
        <button
          aria-expanded={!fold}
          onClick={() =>
            prefs({
              fold: fold ? p.fold.filter((v) => v !== name) : [...p.fold, name],
            })
          }
        >
          <I size={20} />
          <h2>
            {name === sections[2] && day !== today ? "Tareas del día" : name}
          </h2>
          {count !== undefined && <small>{count}</small>}
          <ChevronDown size={15} className="disclose" />
        </button>
        <div className="flex">{actions}</div>
      </div>
      {!fold && children}
    </section>
  );
}
function Progress({ all, done }: { all: number; done: number }) {
  const pc = all ? Math.round((done / all) * 100) : 0;
  return (
    <section className="card progress">
      <div
        className="ring"
        style={{
          background: "conic-gradient(var(--accent) " + pc + "%,var(--tint) 0)",
        }}
      >
        <b>{pc}%</b>
      </div>
      <div>
        <div className="row">
          <h2>Progreso del día</h2>
          <span className="short">
            {done} de {all}
          </span>
        </div>
        <p>
          {done} de {all}{" "}
          {all === 1 ? "tarea completada" : "tareas completadas"}
        </p>
        <div className="meter">
          <i style={{ width: pc + "%" }} />
        </div>
      </div>
    </section>
  );
}
function Upcoming({ list }: { list: Item[] }) {
  const { edit, today } = useApp(),
    { time } = useTime();
  return (
    <div className="upcoming">
      {list.map((x) => (
        <button key={x.id} onClick={() => edit(x)}>
          <span className="datebox">
            {fmt(x.date, "d")}
            <small>{fmt(x.date, "MMM")}</small>
          </span>
          <span>
            {x.title}
            <small>
              {relative(x.date, today)}
              {x.time ? " · " + time(x.time) : " · Todo el día"}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </div>
  );
}
function Capture() {
  const { save } = useApp(),
    [value, set] = useState("");
  return (
    <form
      className="capture"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) {
          save(fresh("inbox", value.trim()), "Guardado en la bandeja");
          set("");
        }
      }}
    >
      <input
        placeholder="Escribe una idea o un pendiente…"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <button aria-label="Enviar a la bandeja" className="icon">
        <Send size={18} />
      </button>
    </form>
  );
}
export function Home() {
  const { items, p, day, setDay, today, hour, go, open, edit, create } =
    useApp();
  const [wide, setWide] = useState(innerWidth >= 980);
  useEffect(() => {
    const change = () => setWide(innerWidth >= 980);
    window.addEventListener("resize", change);
    return () => window.removeEventListener("resize", change);
  }, []);
  const now = day === today,
    all = items.filter((x) => x.date === day && isTask(x) && x.status !== 3),
    done = all.filter((x) => x.status === 2),
    todo = all.filter(pending),
    stars = todo.filter((x) => x.star).slice(0, 3),
    rest = todo.filter(
      (x) => !stars.includes(x) || p.hidden.includes(sections[1]),
    );
  const late = items.filter(
    (x) => isTask(x) && pending(x) && x.date && x.date < today,
  );
  const coming = expand(items, day, shift(day, 365)).filter(
    (x) => pending(x) && (x.kind === "event" || x.date > day),
  );
  const notes = items.filter((x) => x.kind === "note" && x.pin);
  const review = hour >= 19 ? "Cierre del día" : "Modo mañana",
    R = hour >= 19 ? MoonStar : Sunrise;
  const title =
    hour < 12 ? "Buenos días" : hour < 20 ? "Buenas tardes" : "Buenas noches";
  const blocks = [
    <Progress all={all.length} done={done.length} />,
    <Block
      name={sections[1]}
      I={Star}
      count={stars.length}
      actions={
        <Icon
          label="Gestionar prioridades"
          I={Ellipsis}
          onClick={() => open("Prioridades", undefined, todo)}
        />
      }
    >
      {stars.length ? (
        <Rows list={stars} />
      ) : (
        <Empty>
          <button
            className="link"
            onClick={() => open("Prioridades", undefined, todo)}
          >
            Elegir prioridades
          </button>
        </Empty>
      )}
    </Block>,
    <Block
      name={sections[2]}
      I={ListChecks}
      count={rest.length}
      actions={
        <Icon
          label="Añadir tarea"
          I={Plus}
          onClick={() => create("task", { date: day })}
        />
      }
    >
      <Rows list={rest} />
      {!rest.length && (
        <Empty>
          {todo.length
            ? "El resto está en Prioridades."
            : "No hay tareas pendientes."}
        </Empty>
      )}
      {!!done.length && (
        <details className="completed">
          <summary>Completadas ({done.length})</summary>
          <Rows list={done} />
        </details>
      )}
      <button className="addline" onClick={() => create("task", { date: day })}>
        <Plus size={18} />
        Añadir tarea
      </button>
    </Block>,
    <Block
      name={sections[3]}
      I={CalendarDays}
      actions={
        <button className="link" onClick={() => go("Próximamente")}>
          Ver todo
          <ChevronRight size={14} />
        </button>
      }
    >
      {coming.length ? (
        <Upcoming list={coming.slice(0, 3)} />
      ) : (
        <Empty>
          <button
            className="link"
            onClick={() => create("event", { date: day })}
          >
            Añadir evento
          </button>
        </Empty>
      )}
    </Block>,
    <Block
      name={sections[4]}
      I={Pin}
      actions={
        <Icon
          label="Añadir nota fijada"
          I={Plus}
          onClick={() => create("note", { pin: true }, false)}
        />
      }
    >
      {notes.length ? (
        <div className="pinned">
          {notes.map((n) => (
            <button key={n.id} onClick={() => edit(n)}>
              <StickyNote size={18} />
              <span>
                {n.title}
                <small>{plain(n.body)}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Empty>Fija una nota para verla aquí.</Empty>
      )}
    </Block>,
    <Block name={sections[5]} I={AlarmClock}>
      <Capture />
    </Block>,
  ];
  return (
    <>
      <div className="hero">
        <div className="art" />
        <div className="heroInside">
          <div className="row herotop">
            <button className="dateline" onClick={() => open("Ir a una fecha")}>
              <CalendarDays size={16} />
              {cap(fmt(day))}
              {!now && <strong>Hoy</strong>}
            </button>
            <div className="heroactions flex">
              <button
                className="secondary"
                onClick={() => open("Modo enfoque")}
              >
                <Focus size={18} />
                Modo enfoque
              </button>
              <button
                className="primary"
                onClick={() => create("task", { date: day })}
              >
                <Plus size={19} />
                Nueva tarea
              </button>
            </div>
            <Icon
              className="mobile ritual"
              I={R}
              label={review}
              onClick={() => open(review)}
            />
          </div>
          <h1>
            {now
              ? title +
                (p.name.trim() ? ", " + p.name.trim().split(" ")[0] : "") +
                "."
              : cap(fmt(day, "EEEE d"))}
          </h1>
          <div className="intro">
            {" "}
            {todo.length
              ? "Tienes " +
                todo.length +
                (todo.length === 1
                  ? " tarea pendiente"
                  : " tareas pendientes") +
                (now ? " para hoy." : ".")
              : all.length
                ? "Has completado todas tus tareas."
                : "Tu agenda de tareas está libre."}
            <button className="review" onClick={() => open(review)}>
              <R size={16} />
              {hour >= 19
                ? "Cerrar el día"
                : p.review === today
                  ? "Revisar mi día"
                  : "Planificar mi día"}
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
      <div className="homegrid">
        {(wide ? [0, 1] : [2]).map((col) => (
          <div key={col} className="column">
            {col !== 1 && <Week day={day} setDay={setDay} />}
            {col !== 1 && (
              <>
                {now && late.length > 0 && (
                  <div className="late">
                    <Block
                      I={CalendarClock}
                      name="Atrasadas"
                      count={late.length}
                      actions={
                        <button
                          className="link"
                          onClick={() => open("Reprogramar", undefined, late)}
                        >
                          Reprogramar
                        </button>
                      }
                    >
                      <Rows list={late} dates />
                    </Block>
                  </div>
                )}
              </>
            )}
            {p.order
              .filter(
                (n) =>
                  !p.hidden.includes(n) &&
                  (col === 2 ||
                    Number([0, 3, 4].includes(sections.indexOf(n))) === col),
              )
              .map((name) => (
                <div key={name}>{blocks[sections.indexOf(name)]}</div>
              ))}
          </div>
        ))}
      </div>
      <button className="customize" onClick={() => open("Personalizar Inicio")}>
        <SlidersHorizontal size={16} />
        Personalizar Inicio
      </button>
    </>
  );
}
