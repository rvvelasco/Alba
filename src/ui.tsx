import {
  createContext,
  useContext,
  useRef,
  useEffect,
  type ReactNode,
  type TouchEvent,
} from "react";
import {
  House,
  Inbox,
  CalendarDays,
  CalendarCheck,
  CalendarRange,
  ListChecks,
  NotebookPen,
  FolderClosed,
  ChartNoAxesColumn,
  CheckCheck,
  Tags,
  Trash2,
  Settings2,
  Menu,
  Plus,
  Search,
  PanelLeft,
  Sun,
  Moon,
  Keyboard,
  Focus,
  Sunrise,
  MoonStar,
  ChevronRight,
  X,
  Clock3,
  Calendar,
  StickyNote,
  Bell,
  CircleCheck,
  Folder,
  Repeat,
  type LucideIcon,
} from "lucide-react";
import {
  type Data,
  type Item,
  type Kind,
  type Pref,
  cap,
  fmt,
  clock,
  shift,
  isTask,
  pending,
} from "./model";
export const views: Record<string, LucideIcon> = {
  Inicio: House,
  "Bandeja de entrada": Inbox,
  Hoy: CalendarCheck,
  Próximamente: CalendarRange,
  Calendario: CalendarDays,
  Tareas: ListChecks,
  Notas: NotebookPen,
  Proyectos: FolderClosed,
  Hábitos: ChartNoAxesColumn,
  Completadas: CheckCheck,
  Categorías: Tags,
  Papelera: Trash2,
  Configuración: Settings2,
  Más: Menu,
};
export const kinds: Record<Kind, LucideIcon> = {
  task: CircleCheck,
  event: Calendar,
  note: StickyNote,
  reminder: Bell,
  inbox: Inbox,
  project: Folder,
  habit: Repeat,
  cat: Tags,
};
export type Panel = {
  type: string;
  item?: Item;
  list?: Item[];
  quick?: boolean;
};
export type Ctx = {
  data: Data;
  p: Pref;
  items: Item[];
  cats: Item[];
  today: string;
  hour: number;
  page: string;
  day: string;
  setDay: (s: string) => void;
  go: (s: string) => void;
  open: (type: string, item?: Item, list?: Item[]) => void;
  close: () => void;
  create: (k?: Kind, init?: Partial<Item>, quick?: boolean) => void;
  edit: (x: Item) => void;
  change: (d: Data, msg?: string) => void;
  save: (x: Item, msg?: string) => void;
  update: (xs: Item[], msg?: string) => void;
  prefs: (v: Partial<Pref>) => void;
  toast: (s: string) => void;
  toggle: (x: Item) => void;
  info: string;
  signOut?: () => void;
};
export const Context = createContext<Ctx>(null!);
export const useApp = () => useContext(Context);
export const Icon = ({
  I,
  label,
  onClick,
  className = "",
  size = 19,
}: {
  I: LucideIcon;
  label: string;
  onClick: () => void;
  className?: string;
  size?: number;
}) => (
  <button
    type="button"
    className={"icon " + className}
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    <I size={size} />
  </button>
);
export const Dot = ({ color }: { color: string }) => (
  <i className="dot" style={{ backgroundColor: color }} />
);
export const Brand = () => (
  <div className="brand">
    <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
    alba
  </div>
);
export function Avatar() {
  const { p } = useApp();
  return (
    <span className="avatar">
      {p.photo ? <img src={p.photo} alt="" /> : cap(p.name.trim()[0] || "A")}
    </span>
  );
}
export function Sidebar() {
  const { page, p, go, cats, prefs, open, create, info, items } = useApp();
  return (
    <aside className={p.rail ? "rail" : ""}>
      <div className="row brandline">
        <button onClick={() => go("Inicio")} title="Inicio">
          <Brand />
        </button>
        <Icon
          I={PanelLeft}
          label={p.rail ? "Expandir menú" : "Contraer menú"}
          onClick={() => prefs({ rail: !p.rail })}
        />
      </div>
      <button className="find" title="Buscar" onClick={() => open("Buscar")}>
        <Search size={18} />
        <span>Buscar</span>
        <kbd>⌘ K</kbd>
      </button>
      <nav>
        {Object.entries(views)
          .slice(0, 10)
          .map(([s, I]) => (
            <button
              key={s}
              title={s}
              className={page === s ? "selected" : ""}
              onClick={() => go(s)}
            >
              <I />
              <span>{s}</span>
              {s === "Bandeja de entrada" &&
                items.some(
                  (x) =>
                    x.kind === "inbox" || (isTask(x) && !x.date && pending(x)),
                ) && (
                  <small>
                    {
                      items.filter(
                        (x) =>
                          x.kind === "inbox" ||
                          (isTask(x) && !x.date && pending(x)),
                      ).length
                    }
                  </small>
                )}
            </button>
          ))}
      </nav>
      <div className="catlabel row">
        <button onClick={() => go("Categorías")}>Categorías</button>
        <Icon
          label="Añadir categoría"
          I={Plus}
          onClick={() => create("cat")}
          size={17}
        />
      </div>
      <nav>
        {cats.map((c) => (
          <button
            key={c.id}
            className={page === c.id ? "selected" : ""}
            title={c.title}
            onClick={() => go(c.id)}
          >
            <Dot color={c.color} />
            <span>{c.title}</span>
          </button>
        ))}
      </nav>
      <footer>
        <div className="row">
          <button
            className="flex"
            title="Configuración"
            onClick={() => go("Configuración")}
          >
            <Settings2 size={19} />
            <span>Configuración</span>
          </button>
          <Icon
            label="Atajos de teclado"
            I={Keyboard}
            onClick={() => open("Atajos de teclado")}
          />
        </div>
        <div className="row profile">
          <button onClick={() => go("Configuración")}>
            <Avatar />
            <span>
              {p.name}
              <small>{info}</small>
            </span>
          </button>
          <Icon
            label="Cambiar tema"
            I={p.theme === "Oscuro" ? Sun : Moon}
            onClick={() =>
              prefs({ theme: p.theme === "Oscuro" ? "Claro" : "Oscuro" })
            }
          />
        </div>
      </footer>
    </aside>
  );
}
export function MobileNav() {
  const { go, page, open, create } = useApp();
  return (
    <>
      <header className="mobile mobilebar row">
        <button onClick={() => go("Inicio")}>
          <Brand />
        </button>
        <div className="flex">
          <Icon
            I={Search}
            size={22}
            label="Buscar"
            onClick={() => open("Buscar")}
          />
          <button
            aria-label="Perfil"
            className="icon"
            onClick={() => go("Configuración")}
          >
            <Avatar />
          </button>
        </div>
      </header>
      <nav className="mobile bottom">
        {["Inicio", "Calendario", "+", "Notas", "Más"].map((s) => {
          const I = views[s] || Plus;
          return s === "+" ? (
            <button key={s} aria-label="Crear" onClick={() => create()}>
              <b>
                <I size={26} />
              </b>
            </button>
          ) : (
            <button
              key={s}
              className={
                page === s ||
                (s === "Más" &&
                  !["Inicio", "Calendario", "Notas"].includes(page))
                  ? "active"
                  : ""
              }
              onClick={() => go(s)}
            >
              <I size={22} />
              {s === "Calendario" ? "Agenda" : s}
            </button>
          );
        })}
      </nav>
    </>
  );
}
export function Modes() {
  const { open } = useApp();
  return (
    <>
      {[
        ["Modo mañana", Sunrise],
        ["Modo enfoque", Focus],
        ["Cierre del día", MoonStar],
      ].map(([s, I]: any) => (
        <button key={s} onClick={() => open(s)}>
          <I />
          {s}
          <ChevronRight />
        </button>
      ))}
    </>
  );
}
export function More() {
  const { go, open } = useApp();
  return (
    <>
      <h1>Más</h1>
      <div className="card menu">
        <Modes />
      </div>
      <div className="card menu">
        {Object.entries(views)
          .filter(
            ([s]) => !["Inicio", "Notas", "Más", "Calendario"].includes(s),
          )
          .map(([s, I]) => (
            <button key={s} onClick={() => go(s)}>
              <I />
              {s}
              <ChevronRight />
            </button>
          ))}
        <button onClick={() => open("Atajos de teclado")}>
          <Keyboard />
          Atajos de teclado
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
export function Sheet({
  children,
  close,
  type,
}: {
  children: ReactNode;
  close: () => void;
  type: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    y = useRef(0);
  useEffect(() => {
    const e = ref.current!;
    e.showModal();
    e.querySelector<HTMLElement>("[data-focus]")?.focus();
    const vp = visualViewport;
    const resize = () => {
      e.style.setProperty("--vh", (vp?.height || innerHeight) + "px");
      e.style.setProperty("--top", (vp?.offsetTop || 0) + "px");
    };
    resize();
    vp?.addEventListener("resize", resize);
    vp?.addEventListener("scroll", resize);
    return () => {
      e.close();
      vp?.removeEventListener("resize", resize);
      vp?.removeEventListener("scroll", resize);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"sheet " + type}
      aria-label={type}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div
          className="handle"
          onTouchStart={(e) => (y.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - y.current > 55) close();
          }}
        >
          <i />
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Head({
  title,
  close,
  children,
}: {
  title: string;
  close?: () => void;
  children?: ReactNode;
}) {
  const app = useApp();
  return (
    <div className="sheethead row">
      <h2>{title}</h2>
      <div className="flex">
        {children}
        <Icon I={X} label="Cerrar" onClick={close || app.close} />
      </div>
    </div>
  );
}
export function useSwipe(fn: (right: boolean) => void) {
  const start = useRef([0, 0]);
  return {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      start.current = [t.clientX, t.clientY];
    },
    onTouchEnd: (e: TouchEvent) => {
      const t = e.changedTouches[0],
        dx = t.clientX - start.current[0];
      if (
        Math.abs(dx) > 52 &&
        Math.abs(dx) > 1.6 * Math.abs(t.clientY - start.current[1])
      )
        fn(dx > 0);
    },
  };
}
export function useTime() {
  const { p, today } = useApp();
  return {
    date: (s: string) =>
      s === today
        ? "Hoy"
        : s === shift(today, 1)
          ? "Mañana"
          : fmt(s, p.dateFormat),
    time: (s: string) => clock(s, p.h12),
  };
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
