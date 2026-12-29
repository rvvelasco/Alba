import { useState } from "react";
import {
  LayoutGrid,
  List,
  Plus,
  Pin,
  Star,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  Check,
  Minus,
  Columns3,
  Folder,
} from "lucide-react";
import { parseISO, startOfMonth, getDaysInMonth } from "date-fns";
import {
  type Item,
  type Kind,
  states,
  plain,
  isTask,
  fmt,
  week,
  key,
  shift,
  days,
  month,
  cap,
  labels,
} from "./model";
import { useApp, Empty, Dot, Icon } from "./ui";
import { Bar, FilterList } from "./tasks";
import { projectIcons } from "./editor";
function Habit({ x }: { x: Item }) {
  const { save, today, edit, p } = useApp(),
    [d, set] = useState(today);
  const start = key(startOfMonth(parseISO(d))),
    range = days(start, getDaysInMonth(parseISO(d)));
  const due = (s: string) =>
      s >= (x.start || today) && x.days.includes(parseISO(s).getDay()),
    done = (s: string) => x.history[s] >= x.goal;
  const counted = range.filter((s) => due(s) && s <= today),
    n = counted.filter(done).length;
  let streak = 0,
    best = 0;
  for (let s = x.start || today; s <= today; s = shift(s, 1)) {
    if (due(s)) {
      if (done(s)) streak++;
      else if (s !== today) streak = 0;
      best = Math.max(best, streak);
    }
  }
  const mark = (date: string, count: number) =>
    save(
      { ...x, history: { ...x.history, [date]: count } },
      count >= x.goal ? "Objetivo cumplido" : undefined,
    );
  const value = x.history[today] || 0;
  return (
    <section className="card habit">
      <div className="row">
        <h2>{x.title}</h2>
        <Icon label="Editar hábito" I={Ellipsis} onClick={() => edit(x)} />
      </div>
      {due(today) ? (
        <div className="row">
          <p>
            Hoy · {value} de {x.goal}
          </p>
          <div className="flex">
            {value > 0 && (
              <Icon
                label="Restar"
                I={Minus}
                onClick={() => mark(today, value - 1)}
              />
            )}
            <button
              className="primary"
              onClick={() => mark(today, value >= x.goal ? 0 : value + 1)}
            >
              {value >= x.goal ? <Check size={16} /> : <Plus size={16} />}
              {value >= x.goal ? "Hecho" : "Registrar"}
            </button>
          </div>
        </div>
      ) : (
        <p>Hoy descansas</p>
      )}
      <div className="metrics">
        <span>
          Racha <b>{streak}</b>
        </span>
        <span>
          Mejor <b>{best}</b>
        </span>
        <span>
          Mes{" "}
          <b>{counted.length ? Math.round((n / counted.length) * 100) : 0}%</b>
        </span>
      </div>
      <div className="row">
        <Icon
          I={ChevronLeft}
          label="Mes anterior"
          onClick={() => set(month(d, -1))}
        />
        {cap(fmt(d, "MMMM yyyy"))}
        <Icon
          I={ChevronRight}
          label="Mes siguiente"
          onClick={() => set(month(d, 1))}
        />
      </div>
      <div className="history">
        {days(week(start, p.sun)).map((s) => (
          <small key={s}>{fmt(s, "EEE")}</small>
        ))}
        {range.map((s, i) => (
          <button
            key={s}
            disabled={!due(s) || s > today}
            style={
              i
                ? {}
                : { gridColumnStart: days(week(start, p.sun)).indexOf(s) + 1 }
            }
            className={done(s) ? "hit" : ""}
            onClick={() => mark(s, done(s) ? 0 : x.goal)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </section>
  );
}
export function Collections() {
  const { page, items, cats, create, edit, open, data, update, save, today } =
    useApp();
  const [grid, tile] = useState(true),
    [q, search] = useState(""),
    [folder, choose] = useState(""),
    [pr, project] = useState(""),
    [board, view] = useState(false);
  const trash = page === "Papelera",
    notes = page === "Notas",
    projects = page === "Proyectos",
    habits = page === "Hábitos";
  const kind: Kind = notes
    ? "note"
    : projects
      ? "project"
      : habits
        ? "habit"
        : "cat";
  let list = trash
    ? data.items.filter((x) => x.trash)
    : items.filter((x) => x.kind === kind);
  const folders = Array.from(
    new Set(list.map((x) => x.folder).filter(Boolean)),
  );
  if (notes)
    list = list
      .filter(
        (x) =>
          (!folder || (folder === "*" ? x.fav : x.folder === folder)) &&
          (x.title + " " + x.tags + " " + plain(x.body))
            .toLowerCase()
            .includes(q.toLowerCase()),
      )
      .sort((a, b) => Number(b.pin) - Number(a.pin) || b.modified - a.modified);
  function reorder(x: Item, n: number) {
    const arr = data.items.slice(),
      i = arr.indexOf(x),
      j = arr.indexOf(cats[cats.indexOf(x) + n]);
    if (j >= 0) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      update(arr, "Categorías ordenadas");
    }
  }
  const selected = projects && list.find((x) => x.id === pr);
  if (selected) {
    const tasks = items.filter((x) => isTask(x) && x.project === pr),
      linked = items.filter((x) => x.kind === "note" && x.project === pr);
    return (
      <>
        <button className="link" onClick={() => project("")}>
          <ChevronLeft size={16} />
          Proyectos
        </button>
        <Bar
          title={selected.title}
          action={() => create("task", { project: pr, date: today })}
        >
          <Icon
            I={Ellipsis}
            label="Editar proyecto"
            onClick={() => edit(selected)}
          />
        </Bar>
        <p>{selected.description}</p>
        <div className="tabs">
          <button
            className={!board ? "selected" : ""}
            onClick={() => view(false)}
          >
            <List size={16} />
            Lista
          </button>
          <button
            className={board ? "selected" : ""}
            onClick={() => view(true)}
          >
            <Columns3 size={16} />
            Tablero
          </button>
        </div>
        {board ? (
          <div className="board">
            {states.map((s, i) => (
              <section
                key={s}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const x = tasks.find(
                    (x) => x.id === e.dataTransfer.getData("text/plain"),
                  );
                  if (x) save({ ...x, status: i }, "Estado actualizado");
                }}
              >
                <h3>{s}</h3>
                {tasks
                  .filter((x) => x.status === i)
                  .map((x) => (
                    <button
                      className="card"
                      key={x.id}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", x.id)
                      }
                      onClick={() => edit(x)}
                    >
                      {x.title}
                    </button>
                  ))}
                <Icon
                  I={Plus}
                  label={"Añadir en " + s}
                  onClick={() => create("task", { status: i, project: pr })}
                />
              </section>
            ))}
          </div>
        ) : (
          <FilterList list={tasks} />
        )}
        <div className="row monthhead">
          <h2>Notas vinculadas</h2>
          <Icon
            label="Nueva nota"
            I={Plus}
            onClick={() => create("note", { project: pr })}
          />
        </div>
        {linked.map((x) => (
          <button className="card noteitem" key={x.id} onClick={() => edit(x)}>
            {x.title}
          </button>
        ))}
      </>
    );
  }
  return (
    <>
      <Bar
        title={page}
        action={trash ? undefined : () => create(kind, {}, false)}
      >
        {notes && (
          <Icon
            I={grid ? List : LayoutGrid}
            label="Cambiar vista"
            onClick={() => tile(!grid)}
          />
        )}
      </Bar>
      {notes && (
        <div className="tools">
          <input
            placeholder="Buscar notas…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Carpeta"
            value={folder}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Todas</option>
            <option value="*">Favoritas</option>
            {folders.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      {!list.length && (
        <div className="card">
          <Empty>
            {trash
              ? "La papelera está vacía."
              : notes && q
                ? "Sin resultados."
                : "Aún no hay elementos. Pulsa Añadir para empezar."}
          </Empty>
        </div>
      )}
      <div
        className={(grid && notes) || habits || projects ? "tiles" : "stack"}
      >
        {list.map((x) => {
          if (trash)
            return (
              <div className="card row simple" key={x.id}>
                <span>
                  {x.title}
                  <small>{labels[x.kind]}</small>
                </span>
                <div className="flex">
                  <Icon
                    label="Restaurar"
                    I={RotateCcw}
                    onClick={() => save({ ...x, trash: false }, "Restaurado")}
                  />
                  <Icon
                    label="Eliminar para siempre"
                    I={Trash2}
                    onClick={() => {
                      if (confirm("¿Eliminar definitivamente?"))
                        update(data.items.filter((a) => a !== x));
                    }}
                  />
                </div>
              </div>
            );
          if (notes)
            return (
              <button
                key={x.id}
                className="card noteitem"
                onClick={() => edit(x)}
              >
                <div className="row">
                  <h2>{x.title}</h2>
                  {x.pin && <Pin size={16} className="active" />}
                  {x.fav && <Star size={16} />}
                </div>
                <p>{plain(x.body)}</p>
                <small>
                  {x.folder && x.folder + " · "}
                  {fmt(key(new Date(x.modified)), "d MMM yyyy")}
                </small>
              </button>
            );
          if (habits) return <Habit key={x.id} x={x} />;
          if (projects) {
            const I = projectIcons[x.icon] || Folder,
              all = items.filter(
                (a) => isTask(a) && a.project === x.id && a.status !== 3,
              ),
              done = all.filter((a) => a.status === 2).length,
              pc = all.length ? Math.round((done / all.length) * 100) : 0;
            return (
              <button
                key={x.id}
                className="card noteitem"
                onClick={() => project(x.id)}
              >
                <I color={x.color} />
                <h2>{x.title}</h2>
                <p>{x.description}</p>
                <small>
                  {done} de {all.length} tareas · {pc}%{" "}
                  {x.date && " · " + fmt(x.date, "d MMM")}
                </small>
                <div className="meter">
                  <i style={{ width: pc + "%", background: x.color }} />
                </div>
              </button>
            );
          }
          return (
            <div key={x.id} className="card simple row">
              <button onClick={() => edit(x)}>
                <Dot color={x.color} />
                {x.title}
              </button>
              <div className="flex">
                <Icon
                  label="Subir"
                  I={ArrowUp}
                  onClick={() => reorder(x, -1)}
                />
                <Icon
                  label="Bajar"
                  I={ArrowDown}
                  onClick={() => reorder(x, 1)}
                />
                <Icon label="Editar" I={Ellipsis} onClick={() => edit(x)} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
