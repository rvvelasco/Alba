import { useState, useEffect, useRef, type ReactNode } from "react";
import Dexie from "dexie";
import { seed, key, type Data } from "./model";

import { Brand } from "./ui";
import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL,
  token = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const server = url && token ? createClient(url, token) : null;
const db = new Dexie("alba");
db.version(1).stores({ state: "id" });
type Snapshot = { id: string; data: Data; revision: number; dirty: boolean };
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
    [conflict, ask] = useState<Snapshot>();
  const ref = useRef<Snapshot>(null!),
    busy = useRef(false),
    waiting = useRef(0),
    broken = useRef(false);
  function write(s: Snapshot) {
    ref.current = s;
    db.table("state")
      .put(s)
      .then(() => {
        if (!server) status("En este dispositivo");
      })
      .catch(() => {
        broken.current = true;
        fail(
          "No se pudo guardar en este dispositivo. Exporta una copia antes de salir.",
        );
      });
  }
  function persist(data: Data) {
    status("Guardando…");
    write({ ...ref.current, data, dirty: !!server });
    if (server) {
      clearTimeout(waiting.current);
      waiting.current = window.setTimeout(sync, 750);
    }
  }
  async function sync() {
    if (!server || busy.current || !ref.current || broken.current) return;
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
      if (ref.current !== s) return;
      if (row && row.revision !== s.revision) {
        const result = await server
          .from("alba")
          .select("revision,payload")
          .eq("owner", id)
          .single();
        if (result.error) throw result.error;
        if (ref.current !== s) return;
        const incoming = {
          id,
          data: (await import("./validation")).validate(result.data.payload),
          dirty: false,
          revision: result.data.revision,
        };
        if (s.dirty || document.querySelector("dialog[open]")) {
          if (s.dirty) ask(incoming);
          status("Cambios remotos");
          return;
        }
        write(incoming);
        set(incoming.data);
      } else if (!row || s.dirty) {
        const revision = s.revision + 1,
          body = { revision, payload: s.data };
        const query = server.from("alba");
        const res = await (
          row
            ? query.update(body).eq("owner", id).eq("revision", s.revision)
            : query.insert({ ...body, owner: id })
        )
          .select("revision")
          .single();
        if (res.error) throw res.error;
        write({ ...ref.current, revision, dirty: ref.current !== s });
      }
      status(ref.current.dirty ? "Pendiente" : "Sincronizado");
    } catch {
      status("Sin sincronizar");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    let active = true;
    db.table("state")
      .get(id)
      .then((s?: Snapshot) => {
        if (!active) return;
        if (!s)
          s = {
            id,
            data: seed(key(new Date()), !server),
            revision: 0,
            dirty: false,
          };
        write(s);
        set(s.data);
        sync();
      })
      .catch(() =>
        fail(
          "No se pudo abrir IndexedDB. Comprueba el almacenamiento del navegador.",
        ),
      );
    const interval = setInterval(sync, 15000);
    window.addEventListener("online", sync);
    return () => {
      active = false;
      clearInterval(interval);
      clearTimeout(waiting.current);
      window.removeEventListener("online", sync);
    };
  }, [id]);
  function resolve(local: boolean) {
    if (!conflict) return;
    if (local) write({ ...ref.current, revision: conflict.revision });
    else {
      write(conflict);
      set(conflict.data);
    }
    ask(undefined);
    sync();
  }
  return (
    <>
      {initial &&
        children({
          initial,
          persist,
          info,
          signOut: server
            ? () => server!.auth.signOut({ scope: "local" })
            : undefined,
        })}
      {fault && <div className="toast">{fault}</div>}
      {conflict && (
        <div className="conflict card">
          <h2>Hay dos versiones</h2>
          <p>
            Cambios simultáneos. Exporta una copia local en Configuración antes
            de elegir qué versión conservar.
          </p>
          <button onClick={() => resolve(true)}>Conservar local</button>
          <button onClick={() => resolve(false)}>Usar la nube</button>
        </div>
      )}
    </>
  );
}
export function Access({ children }: AccessProps) {
  const [id, set] = useState(server ? "" : "local"),
    [error, msg] = useState("");
  useEffect(() => {
    if (!server) return;
    const { data } = server.auth.onAuthStateChange((_, s) =>
      set(s?.user.id || ""),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (!id)
    return (
      <form
        className="card access"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const r = await server!.auth.signInWithPassword({
            email: String(f.get("email")),
            password: String(f.get("password")),
          });
          if (r.error)
            msg("No se pudo iniciar sesión. Revisa los datos y la conexión.");
        }}
      >
        <Brand />
        <p>Tu día, en orden.</p>
        <input name="email" placeholder="Correo" type="email" required />
        <input
          name="password"
          type="password"
          placeholder="Contraseña"
          required
        />
        <button className="primary">Entrar</button>
        {error}
      </form>
    );
  return (
    <Workspace key={id} id={id}>
      {children}
    </Workspace>
  );
}
