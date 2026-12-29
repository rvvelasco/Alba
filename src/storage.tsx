import { useState, useEffect, useRef, type ReactNode } from "react";
import Dexie from "dexie";
import { seed, key, type Data } from "./model";

import { mergeVersions, importLocal } from "./sync";
import { Brand } from "./ui";
import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL,
  token = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const server =
  url && token
    ? createClient(url, token, { auth: { detectSessionInUrl: false } })
    : null;
const db = new Dexie("alba");
db.version(1).stores({ state: "id" });
type Snapshot = {
  id: string;
  data: Data;
  revision: number;
  base?: Data;
  dirty: boolean;
};
type AccessProps = {
  children: (p: {
    initial: Data;
    persist: (v: Data) => void;
    info: string;
    signOut?: () => void;
  }) => ReactNode;
};
export async function notifications(on: boolean) {
  if (!("Notification" in window) || !navigator.serviceWorker)
    throw Error("Tu navegador no permite avisos. En iOS instala alba primero.");
  if (on && (await Notification.requestPermission()) !== "granted")
    throw Error("Permiso de avisos denegado.");
  const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
  if (!server || !key) return;
  const sw = await navigator.serviceWorker.getRegistration();
  if (!sw || !sw.pushManager)
    throw Error(
      "Se necesita la versión instalada o una conexión HTTPS con soporte push.",
    );
  const sub = await sw.pushManager.getSubscription();
  if (!on) {
    if (sub) {
      await server.from("alba_push").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    return;
  }
  const active =
    sub ||
    (await sw.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    }));
  const { error } = await server
    .from("alba_push")
    .upsert({ endpoint: active.endpoint, subscription: active.toJSON() });
  if (error) throw Error("No se pudo registrar el dispositivo.");
}
function Workspace({ children, id }: AccessProps & { id: string }) {
  const [initial, set] = useState<Data>(),
    [info, status] = useState("Abriendo…"),
    [fault, fail] = useState(""),
    [conflict, ask] = useState<Snapshot>(),
    [legacy, offer] = useState<Data>();
  const ref = useRef<Snapshot>(null!),
    active = useRef(true),
    busy = useRef(false),
    waiting = useRef(0),
    broken = useRef(false);
  const table = db.table<Snapshot, string>("state");
  function write(s: Snapshot) {
    ref.current = s;
    return table
      .put(s)
      .then(() => {
        if (!server) status("En este dispositivo");
      })
      .catch(() => {
        broken.current = true;
        fail(
          "No se pudo guardar en este dispositivo. Exportá una copia antes de salir.",
        );
      });
  }
  function schedule(ms = 550) {
    clearTimeout(waiting.current);
    waiting.current = window.setTimeout(sync, ms);
  }
  function persist(data: Data) {
    const old = ref.current;
    status("Guardando…");
    write({
      ...old,
      data,
      dirty: !!server,
      base: server ? (old.dirty ? old.base : old.data) : undefined,
    });
    if (server) schedule();
  }
  function accept(incoming: Snapshot, preferLocal?: boolean) {
    const s = ref.current;
    if (s.dirty) {
      const result = s.base
        ? mergeVersions(s.base, s.data, incoming.data, preferLocal)
        : { data: preferLocal ? s.data : incoming.data, conflicts: 1 };
      if (result.conflicts && preferLocal === undefined) {
        ask(incoming);
        status("Hay cambios simultáneos");
        return;
      }
      const next = {
        ...incoming,
        data: result.data,
        base: incoming.data,
        dirty: true,
      };
      write(next);
      set(next.data);
      status("Guardando…");
      schedule(50);
    } else {
      write(incoming);
      set(incoming.data);
      status("Sincronizado");
    }
    ask(undefined);
  }
  async function sync() {
    if (
      !server ||
      !active.current ||
      busy.current ||
      !ref.current ||
      broken.current
    )
      return;
    if (!navigator.onLine) {
      status("Sin conexión");
      return;
    }
    busy.current = true;
    const s = ref.current;
    try {
      const { data: row, error } = await server
        .from("alba")
        .select("revision")
        .eq("owner", id)
        .maybeSingle();
      if (error) throw error;
      if (!active.current || s !== ref.current) return;
      if (row && row.revision !== s.revision) {
        const { validate } = await import("./validation");
        const result = await server
          .from("alba")
          .select("revision,payload")
          .eq("owner", id)
          .single();
        if (result.error) throw result.error;
        if (!active.current || s !== ref.current) return;
        if (document.querySelector("dialog[open]")) {
          status("Cambios pendientes");
          return;
        }
        accept({
          id,
          data: validate(result.data.payload),
          dirty: false,
          revision: result.data.revision,
        });
        return;
      }
      if (!row || s.dirty) {
        const revision = s.revision + 1;
        const body = { revision, payload: s.data };
        const query = server.from("alba");
        const result = await (
          row
            ? query.update(body).eq("owner", id).eq("revision", s.revision)
            : query.insert({ ...body, owner: id })
        )
          .select("revision")
          .maybeSingle();
        if (!active.current) return;
        if (result.error && result.error.code !== "23505") throw result.error;
        if (!result.data) {
          schedule(350);
          return;
        }
        const changed = ref.current !== s;
        write({
          id,
          data: ref.current.data,
          revision,
          dirty: changed,
          base: changed ? s.data : undefined,
        });
        if (changed) schedule();
      }
      status(ref.current.dirty ? "Pendiente" : "Sincronizado");
    } catch {
      status("Sin sincronizar");
    } finally {
      busy.current = false;
      if (ref.current !== s && ref.current?.dirty) schedule();
    }
  }
  useEffect(() => {
    active.current = true;
    async function load() {
      const cached = await table.get(id);
      if (!active.current) return;
      const s = cached || {
        id,
        data: seed(key(new Date()), !server),
        revision: 0,
        dirty: false,
      };
      if (!cached) await write(s);
      else ref.current = s;
      if (!active.current) return;
      set(s.data);
      if (!server) status("En este dispositivo");
      if (server) {
        const old = await table.get("local");
        if (
          old &&
          active.current &&
          !localStorage.getItem("alba-import-" + id) &&
          old.data.items.some((x) => !x.demo && x.kind !== "cat")
        )
          offer(old.data);
        await sync();
      }
    }
    load().catch(() =>
      fail(
        "No se pudo abrir IndexedDB. Revisá el almacenamiento del navegador.",
      ),
    );
    const check = () => {
      if (!document.hidden) sync();
    };
    const interval = setInterval(check, 10000);
    const visibility = () => {
      if (!document.hidden || ref.current?.dirty) sync();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      active.current = false;
      clearInterval(interval);
      clearTimeout(waiting.current);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, [id]);
  function useLegacy(yes: boolean) {
    if (yes && legacy) {
      const previous = ref.current.data;
      const next = importLocal(
        previous.items.every((x) => x.kind === "cat") ? undefined : previous,
        legacy,
      );
      set(next);
      persist(next);
    }
    localStorage.setItem("alba-import-" + id, "1");
    offer(undefined);
  }
  async function signOut() {
    if (!server) return;
    if (ref.current.dirty) {
      await sync();
      if (
        ref.current.dirty &&
        !confirm(
          "Hay datos sin subir. Quedarán guardados en este navegador para la próxima sesión. ¿Cerrar sesión?",
        )
      )
        return;
    }
    const { error } = await server.auth.signOut({ scope: "local" });
    if (error) status("No se pudo cerrar sesión");
  }
  return (
    <>
      {initial &&
        children({
          initial,
          persist,
          info,
          signOut: server ? signOut : undefined,
        })}
      {fault && <div className="toast">{fault}</div>}
      {legacy && !conflict && (
        <div className="conflict card" role="region" aria-label="Datos locales">
          <h2>Datos de este dispositivo</h2>
          <p>
            Encontramos datos anteriores a tu inicio de sesión. Podés sumar los
            elementos personales a tu cuenta sin reemplazar lo que hay en la
            nube. Los ejemplos quedan fuera y la copia original se conserva.
          </p>
          <button
            disabled={info !== "Sincronizado"}
            onClick={() => useLegacy(true)}
          >
            Incorporar mis datos
          </button>
          <button onClick={() => useLegacy(false)}>
            Dejar en el dispositivo
          </button>
        </div>
      )}
      {conflict && (
        <div className="conflict card">
          <h2>Dos versiones</h2>
          <p>
            Se editó lo mismo en dos dispositivos. Elegí qué versión conservar
            para los cambios que coinciden. El resto se combina automáticamente.
          </p>
          <button onClick={() => accept(conflict, true)}>
            Preferir este dispositivo
          </button>
          <button onClick={() => accept(conflict, false)}>
            Preferir la nube
          </button>
        </div>
      )}
    </>
  );
}
function previousCopy() {
  db.table("state")
    .get("local")
    .then((s) => {
      if (!s) {
        alert("No hay una copia anterior en este navegador.");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(s.data)], { type: "application/json" }),
      );
      a.download = "alba-local.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
}
export function Access({ children }: AccessProps) {
  const [id, set] = useState(server ? "" : "local"),
    [error, msg] = useState(""),
    [setup, activate] = useState(false),
    [busy, working] = useState(false),
    [ready, loaded] = useState(!server),
    [previous, found] = useState(false);
  useEffect(() => {
    if (!server) return;
    db.table("state")
      .get("local")
      .then((v) => found(!!v))
      .catch(() => {});
    const { data } = server.auth.onAuthStateChange((_, session) => {
      set(session?.user.id || "");
      activate(session?.user.user_metadata?.setup === true);
      loaded(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (!ready)
    return (
      <div className="access">
        <Brand />
      </div>
    );
  if (!id || setup)
    return (
      <main className="authpage">
        <form
          key={setup ? "setup" : "login"}
          className="card access"
          onSubmit={async (e) => {
            e.preventDefault();
            msg("");
            const fields = new FormData(e.currentTarget);
            const password = String(fields.get("password"));
            if (setup && password !== fields.get("repeat"))
              return msg("Las contraseñas no coinciden.");
            working(true);
            try {
              if (setup) {
                const r = await server!.auth.updateUser({
                  password,
                  data: { setup: false },
                });
                if (r.error)
                  msg(
                    "No se pudo cambiar la contraseña. Usá una nueva de al menos 12 caracteres.",
                  );
                else activate(false);
              } else {
                const r = await server!.auth.signInWithPassword({
                  email: String(fields.get("email")).trim(),
                  password,
                });
                if (r.error)
                  msg(
                    "No se pudo iniciar sesión. Revisá el correo y la contraseña.",
                  );
              }
            } catch {
              msg("No se pudo conectar. Volvé a intentar.");
            } finally {
              working(false);
            }
          }}
        >
          <Brand />
          <div>
            <h1>{setup ? "Elegí tu contraseña" : "Tu día, en orden."}</h1>
            <p>
              {setup
                ? "Usala para entrar desde todos tus dispositivos. El código inicial dejará de funcionar."
                : "Iniciá sesión para sincronizar la compu y el celu."}
            </p>
          </div>
          {!setup && (
            <label>
              Correo
              <input
                autoComplete="username"
                name="email"
                type="email"
                placeholder="tu@correo.com"
                required
              />
            </label>
          )}
          <label>
            {setup ? "Nueva contraseña" : "Contraseña o código inicial"}
            <input
              autoComplete={setup ? "new-password" : "current-password"}
              name="password"
              type="password"
              minLength={setup ? 12 : 1}
              required
              placeholder={setup ? "Mínimo 12 caracteres" : "Contraseña"}
            />
          </label>
          {setup && (
            <label>
              Repetí la contraseña
              <input
                name="repeat"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
          )}
          {error && (
            <p className="danger" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Un momento…" : setup ? "Guardar y entrar" : "Entrar"}
          </button>
          {setup && (
            <button
              type="button"
              className="link"
              onClick={() => server!.auth.signOut({ scope: "local" })}
            >
              Cerrar sesión
            </button>
          )}
          {previous && !setup && (
            <button className="link" type="button" onClick={previousCopy}>
              Descargar copia local anterior
            </button>
          )}
        </form>
      </main>
    );
  return (
    <Workspace key={id} id={id}>
      {children}
    </Workspace>
  );
}
