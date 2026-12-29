import { useRef, useState, type ReactNode } from "react";
import {
  Pencil,
  Clock3,
  Ellipsis,
  Check,
  Flag,
  GripVertical,
  ListTree,
  Repeat2,
  Plus,
  Search,
  CheckSquare,
  CalendarDays,
  Trash2,
  ChevronRight,
  Star,
  Timer,
  Bell,
} from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensors,
  useSensor,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useApp, Icon, Dot, kinds, useTime, useSwipe, Empty } from "./ui";
import {
  type Item,
  flags,
  isTask,
  chrono,
  states,
  pending,
  saveItem,
  plain,
  labels,
} from "./model";
export const flagColors = ["", "#e56967", "#ef9e46", "#528de6", "#359b78"];
function Row({
  x,
  dates,
  choose,
  selected,
  drag,
}: {
  x: Item;
  dates: boolean;
  choose?: (x: Item) => void;
  selected?: boolean;
  drag: boolean;
}) {
  const { toggle, edit, cats, open, save } = useApp(),
    { date, time } = useTime();
  const cat = cats.find((c) => c.id === x.category),
    I = kinds[x.kind],
    done = x.status === 2,
    task = isTask(x);
  const [renaming, rename] = useState(false);
  const timer = useRef(0),
    held = useRef(false);
  const menu = () => open("Acciones", x);
  const swipe = useSwipe((right) => {
    if (isDragging) return;
    held.current = true;
    if (right && task) toggle(x);
    else menu();
  });
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: x.id, disabled: !drag });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 9 : undefined,
      }}
      className={
        "task " + (done ? "done " : "") + (isDragging ? "dragging" : "")
      }
      onContextMenu={(e) => {
        e.preventDefault();
        menu();
      }}
      {...swipe}
    >
      {choose ? (
        <button
          className="check"
          onClick={() => choose(x)}
          aria-label={"Seleccionar " + x.title}
        >
          <i className={selected ? "checked" : ""}>{selected && <Check />}</i>
        </button>
      ) : task ? (
        <button
          className="check grab"
          onPointerDown={(e) => {
            if (drag) listeners?.onPointerDown?.(e);
          }}
          title={drag ? "Arrastra para cambiar el orden" : undefined}
          onClick={() => toggle(x)}
          aria-label={(done ? "Reabrir " : "Completar ") + x.title}
        >
          <i className={done ? "checked" : x.status === 1 ? "working" : ""}>
            {done && <Check />}
          </i>
        </button>
      ) : (
        <button
          className="check active"
          onClick={() => edit(x)}
          aria-label={labels[x.kind]}
        >
          <I size={20} />
        </button>
      )}
      {renaming ? (
        <form
          className="flex rename"
          onSubmit={(e) => {
            e.preventDefault();
            const value = String(
              new FormData(e.currentTarget).get("title"),
            ).trim();
            if (value) {
              save({ ...x, title: value }, "Título actualizado");
              rename(false);
            }
          }}
        >
          <input
            aria-label="Nuevo título"
            name="title"
            defaultValue={x.title}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Escape") rename(false);
            }}
          />
          <button className="icon" aria-label="Confirmar título">
            <Check size={18} />
          </button>
        </form>
      ) : (
        <button
          className="taskbody"
          onKeyDown={(e) => {
            if (e.key === "F2") rename(true);
          }}
          onPointerDown={() => {
            held.current = false;
            timer.current = window.setTimeout(() => {
              held.current = true;
              menu();
            }, 550);
          }}
          onPointerUp={() => clearTimeout(timer.current)}
          onPointerLeave={() => clearTimeout(timer.current)}
          onPointerCancel={() => clearTimeout(timer.current)}
          onClick={() => {
            if (!held.current) (choose || edit)(x);
            held.current = false;
          }}
        >
          <span className="tasktitle">{x.title}</span>
          <span className="meta">
            {dates && x.date && (
              <span>
                <CalendarDays />
                {date(x.date)}
              </span>
            )}
            {x.time && (
              <span>
                <Clock3 />
                {time(x.time)}
              </span>
            )}
            {cat && (
              <span>
                <Dot color={cat.color} />
                {cat.title}
              </span>
            )}
            {!!x.subs.length && (
              <span>
                <ListTree />
                {x.subs.filter((s) => s.done).length}/{x.subs.length}
              </span>
            )}
            {x.repeat && <Repeat2 />}
            {x.alarm && <Bell />}
            {x.status === 3 && "Cancelada"}
            {x.status === 1 && "En progreso"}
          </span>
        </button>
      )}
      {task && !renaming && (
        <Icon
          className="hover pencil"
          I={Pencil}
          size={16}
          label="Editar título"
          onClick={() => rename(true)}
        />
      )}
      {task && (
        <Icon
          className="hover"
          I={Timer}
          label="Enfocarme"
          onClick={() => open("Modo enfoque", x)}
        />
      )}
      {task && (
        <button
          className={"icon flag " + (!x.priority ? "hover" : "")}
          style={{ color: flagColors[x.priority] }}
          title={flags[x.priority]}
          aria-label={flags[x.priority]}
          onClick={() => open("Prioridad", x)}
        >
          <Flag size={16} fill={x.priority ? "currentColor" : "none"} />
        </button>
      )}
      <Icon I={Ellipsis} label={"Opciones de " + x.title} onClick={menu} />
      {drag && (
        <button
          className="drag icon"
          {...attributes}
          {...listeners}
          aria-label={"Mover " + x.title}
        >
          <GripVertical size={15} />
        </button>
      )}
    </div>
  );
}
export function Rows({
  list,
  dates = false,
  choose,
  selected,
  drag = true,
}: {
  list: Item[];
  dates?: boolean;
  choose?: (x: Item) => void;
  selected?: string[];
  drag?: boolean;
}) {
  const { data, update } = useApp();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const canDrag = drag && list.length > 1 && !choose;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const ids = list.map((x) => x.id),
          sorted = arrayMove(
            list,
            ids.indexOf(String(active.id)),
            ids.indexOf(String(over.id)),
          );
        let i = 0;
        update(
          data.items.map((x) => (ids.includes(x.id) ? sorted[i++] : x)),
          "Orden guardado",
        );
      }}
    >
      <SortableContext items={list} strategy={verticalListSortingStrategy}>
        <div className="rows">
          {list.map((x) => (
            <Row
              key={x.id}
              x={x}
              dates={dates}
              choose={choose}
              selected={selected?.includes(x.id)}
              drag={canDrag}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
export function Bar({
  title,
  action,
  children,
}: {
  title: string;
  action?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="pagehead row">
      <h1>{title}</h1>
      <div className="flex">
        {children}
        {action && (
          <button className="primary" onClick={action}>
            <Plus size={19} />
            Añadir
          </button>
        )}
      </div>
    </div>
  );
}
export function FilterList({ list }: { list: Item[] }) {
  const { open, data, update } = useApp();
  const [search, set] = useState(""),
    [status, st] = useState(""),
    [priority, pr] = useState(""),
    [sort, so] = useState("Manual"),
    [multi, m] = useState(false),
    [ids, sel] = useState<string[]>([]);
  const rows = list.filter(
    (x) =>
      (
        x.title +
        " " +
        x.tags +
        " " +
        x.description +
        " " +
        (x.body ? plain(x.body) : "")
      )
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!status || x.status === +status) &&
      (!priority || x.priority === +priority),
  );
  if (sort === "Fecha") rows.sort(chrono);
  if (sort === "Prioridad")
    rows.sort((a, b) => (a.priority || 9) - (b.priority || 9));
  const chosen = rows.filter((x) => ids.includes(x.id));
  function apply(trash: boolean) {
    update(
      chosen.reduce(
        (a, x) => saveItem(a, trash ? { ...x, trash } : { ...x, status: 2 }),
        data.items,
      ),
      trash ? "En la papelera" : "Completadas",
    );
    sel([]);
    m(false);
  }
  return (
    <>
      <div className="tools">
        <label className="search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => set(e.target.value)}
            placeholder="Filtrar…"
          />
        </label>
        {[
          [status, st, "Estados", states],
          [priority, pr, "Prioridades", flags],
        ].map(([v, fn, t, a]: any) => (
          <select
            key={t}
            aria-label={t}
            value={v}
            onChange={(e) => fn(e.target.value)}
          >
            <option value="">{t}</option>
            {a.map((s: string, i: number) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
        ))}
        <select
          aria-label="Ordenar"
          value={sort}
          onChange={(e) => so(e.target.value)}
        >
          {["Manual", "Fecha", "Prioridad"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Icon
          I={CheckSquare}
          className={multi ? "active" : ""}
          label="Seleccionar varias"
          onClick={() => {
            m(!multi);
            sel([]);
          }}
        />
      </div>
      {multi && (
        <div className="tools">
          <button
            onClick={() =>
              sel(chosen.length === rows.length ? [] : rows.map((x) => x.id))
            }
          >
            Todas ({chosen.length})
          </button>
          {!!chosen.length && (
            <>
              <button onClick={() => open("Reprogramar", undefined, chosen)}>
                Reprogramar
              </button>
              {chosen.every(isTask) && (
                <button onClick={() => apply(false)}>Completar</button>
              )}
              <Icon
                I={Trash2}
                label="Eliminar selección"
                onClick={() => apply(true)}
              />
            </>
          )}
        </div>
      )}
      <div className="card">
        {rows.length ? (
          <Rows
            list={rows}
            dates
            drag={sort === "Manual"}
            selected={ids}
            choose={
              multi
                ? (x) =>
                    sel(
                      ids.includes(x.id)
                        ? ids.filter((i) => i !== x.id)
                        : [...ids, x.id],
                    )
                : undefined
            }
          />
        ) : (
          <Empty>Sin elementos en esta vista.</Empty>
        )}
      </div>
    </>
  );
}
export function Tasks() {
  const { page, items, today, cats, create, edit } = useApp();
  const cat = cats.find((x) => x.id === page),
    inbox = page === "Bandeja de entrada";
  const list = items.filter((x) =>
    cat
      ? x.category === cat.id
      : page === "Completadas"
        ? isTask(x) && x.status === 2
        : inbox
          ? x.kind === "inbox" || (isTask(x) && !x.date && pending(x))
          : page === "Hoy"
            ? isTask(x) && x.date === today
            : isTask(x),
  );
  return (
    <>
      <Bar
        title={cat?.title || page}
        action={() =>
          create(inbox ? "inbox" : "task", {
            category: cat?.id || "",
            date: page === "Hoy" ? today : "",
          })
        }
      >
        {cat && <button onClick={() => edit(cat)}>Editar</button>}
      </Bar>
      <FilterList list={list} />
    </>
  );
}
