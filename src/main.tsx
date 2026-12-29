import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Context,
  Sidebar,
  MobileNav,
  More,
  Sheet,
  views,
  type Panel,
  type Ctx,
} from "./ui";
import { Home } from "./home";
import { Tasks } from "./tasks";
import { CalendarPage } from "./calendar";

import { Panels } from "./panels";
import {
  type Data,
  nowIn,
  key,
  saveItem,
  fresh,
  expand,
  alarmTime,
  shift,
  pending,
} from "./model";
import { Access } from "./storage";
import "./style.css";
import "./details.css";
const Collections = lazy(() =>
  import("./collections").then((m) => ({ default: m.Collections })),
);
const Settings = lazy(() =>
  import("./settings").then((m) => ({ default: m.Settings })),
);
function App({
  initial,
  persist,
  info,
  signOut,
}: {
  initial: Data;
  persist: (v: Data) => void;
  info: string;
  signOut?: () => void;
}) {
  const [data, setData] = useState(initial),
    [page, setPage] = useState("Inicio"),
    [visited, setVisited] = useState(["Inicio"]),
    [panel, setPanel] = useState<Panel>(),
    [msg, setMsg] = useState(""),
    [tick, tock] = useState(Date.now()),
    [date, setDate] = useState(""),
    [system, dark] = useState(
      matchMedia("(prefers-color-scheme: dark)").matches,
    );
  const prev = useRef<Data[]>([]),
    scroll = useRef<Record<string, number>>({}),
    timer = useRef(0),
    undoable = useRef(false);
  useEffect(() => {
    setData(initial);
    prev.current = [];
  }, [initial]);
  const { pref: p } = data,
    now = nowIn(p.zone),
    today = key(now),
    items = data.items.filter((x) => !x.trash),
    cats = items.filter((x) => x.kind === "cat"),
    day = date || today;
  function toast(s: string, undo = false) {
    clearTimeout(timer.current);
    undoable.current = undo;
    setMsg(s);
    timer.current = window.setTimeout(() => setMsg(""), 4000);
  }
  const change: Ctx["change"] = (d, s) => {
    if (s) {
      prev.current = [...prev.current.slice(-19), data];
      toast(s, true);
    }
    setData(d);
    persist(d);
  };
  const undo = () => {
    const old = prev.current.pop();
    if (old) {
      change(old);
      toast("Acción deshecha");
    }
  };
  const close = () => setPanel(undefined);
  const open: Ctx["open"] = (type, item, list) => {
    setMsg("");
    setPanel({ type, item, list });
  };
  const go = (s: string) => {
    scroll.current[page] = window.scrollY;
    close();
    setPage(s);
    setVisited((v) => (v.includes(s) ? v : [...v, s]));
    if (s === "Inicio" && page === s) setDate("");
    requestAnimationFrame(() =>
      window.scrollTo(0, s === page ? 0 : scroll.current[s] || 0),
    );
  };
  const update: Ctx["update"] = (items, s) => change({ ...data, items }, s);
  const save: Ctx["save"] = (x, s) => {
    if (!s) {
      prev.current = prev.current.map((d) => ({
        ...d,
        items: saveItem(d.items, x),
      }));
    }
    update(saveItem(data.items, x), s);
  };
  const create: Ctx["create"] = (
    k = "task",
    init = {},
    quick = ["task", "event", "reminder"].includes(k),
  ) => {
    setMsg("");
    setPanel({
      type: "Crear",
      quick,
      item: {
        ...fresh(k, "", {
          date: ["task", "event", "reminder"].includes(k)
            ? page === "Inicio"
              ? day
              : today
            : "",
          start: k === "habit" ? today : "",
        }),
        ...init,
      },
    });
  };
  const edit: Ctx["edit"] = (x) => open("Editar", x);
  const toggle: Ctx["toggle"] = (x) => {
    navigator.vibrate?.(15);
    save(
      { ...x, status: x.status === 2 ? 0 : 2 },
      x.status === 2 ? "Tarea reabierta" : "Tarea completada",
    );
  };
  const ctx: Ctx = {
    data,
    p,
    items,
    cats,
    today,
    hour: now.getHours(),
    page,
    day,
    setDay: setDate,
    go,
    open,
    close,
    create,
    edit,
    change,
    save,
    update,
    prefs: (v) => {
      prev.current = prev.current.map((d) => ({
        ...d,
        pref: { ...d.pref, ...v },
      }));
      change({ ...data, pref: { ...p, ...v } });
    },
    toast,
    toggle,
    info,
    signOut,
  };
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)"),
      listen = () => dark(media.matches);
    media.addEventListener("change", listen);
    const id = setInterval(() => tock(Date.now()), 15000);
    return () => {
      clearInterval(id);
      media.removeEventListener("change", listen);
    };
  }, []);
  useEffect(() => {
    const root = document.documentElement,
      isDark = p.theme === "Oscuro" || (p.theme === "Automático" && system);
    root.classList.toggle("dark", isDark);
    root.classList.toggle("compact", p.compact);
    root.style.setProperty("--accent", p.accent);
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute("content", isDark ? "#141416" : "#fafaf9");
  }, [p, system]);
  useEffect(() => {
    for (const x of expand(items, shift(today, -1), shift(today, 1)).filter(
      (x) => x.alarm && pending(x),
    )) {
      const at = alarmTime(x, p.zone),
        tag = x.id + "-" + at;
      if (
        Date.now() < at ||
        Date.now() - at > 60000 ||
        localStorage.getItem(tag)
      )
        continue;
      localStorage.setItem(tag, "1");
      toast("Recordatorio · " + x.title);
      if (
        p.notify &&
        "Notification" in window &&
        Notification.permission === "granted"
      )
        navigator.serviceWorker
          ?.getRegistration()
          .then((reg) =>
            reg?.showNotification("alba", {
              body: x.title,
              tag,
              icon: import.meta.env.BASE_URL + "icon-192.png",
            }),
          );
    }
  }, [tick, data]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("Buscar");
        return;
      }
      if (
        panel ||
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        )
      )
        return;
      if (ctrl && e.key === "z") {
        e.preventDefault();
        undo();
      } else if (!ctrl && !e.altKey) {
        if (e.key === "n") {
          e.preventDefault();
          create();
        }
        if (e.key === "/") {
          e.preventDefault();
          open("Buscar");
        }
        if (e.key === "?") open("Atajos de teclado");
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  });
  return (
    <Context.Provider value={ctx}>
      <div className="frame">
        <Sidebar />
        <div style={{ minWidth: 0 }}>
          <MobileNav />
          {visited.map((s) => (
            <Context.Provider key={s} value={{ ...ctx, page: s }}>
              <main
                hidden={s !== page}
                className={s === "Inicio" ? "home" : ""}
              >
                <Suspense fallback={<p>Cargando…</p>}>
                  {s === "Inicio" ? (
                    <Home />
                  ) : s === "Más" ? (
                    <More />
                  ) : ["Calendario", "Próximamente"].includes(s) ? (
                    <CalendarPage />
                  ) : s === "Configuración" ? (
                    <Settings />
                  ) : [
                      "Notas",
                      "Proyectos",
                      "Hábitos",
                      "Categorías",
                      "Papelera",
                    ].includes(s) ? (
                    <Collections />
                  ) : (
                    <Tasks />
                  )}
                </Suspense>
              </main>
            </Context.Provider>
          ))}
        </div>
      </div>
      {panel && (
        <Sheet
          key={panel.type + panel.item?.id}
          type={panel.type}
          close={close}
        >
          <Panels panel={panel} />
        </Sheet>
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
          {undoable.current && <button onClick={undo}>Deshacer</button>}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <Access>{(props) => <App {...props} />}</Access>,
);
