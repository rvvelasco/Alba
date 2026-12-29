import { useState } from "react";
import {
  ChevronRight,
  Trash2,
  Download,
  SlidersHorizontal,
  Tags,
  Keyboard,
  Cloud,
  Smartphone,
} from "lucide-react";
import { useApp, Avatar, Modes } from "./ui";
import { notifications, server } from "./storage";

import { key, type Pref, labels } from "./model";
import { Bar } from "./tasks";
import DOMPurify from "dompurify";
export function Settings() {
  const {
    p,
    prefs,
    go,
    open,
    info,
    signOut,
    data,
    change,
    toast,
    update,
    today,
  } = useApp();
  const [warning, warn] = useState("");
  const zones = Array.from(
    new Set([p.zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
  );
  function setting(
    k: keyof Pref,
    name: string,
    options: string[],
    values?: string[],
  ) {
    return (
      <label>
        {name}
        <select
          aria-label={name}
          value={String(p[k])}
          onChange={(e) =>
            prefs({
              [k]:
                typeof p[k] === "boolean"
                  ? e.target.value === "true"
                  : e.target.value,
            })
          }
        >
          {options.map((s, i) => (
            <option key={s} value={values?.[i] ?? s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    );
  }
  async function download(ext: string) {
    let text = JSON.stringify(data, null, 2);
    if (ext === "csv") {
      const cell = (v: string) =>
        '"' +
        (/^[=+@\-\t\r]/.test(v) ? "'" : "") +
        v.replaceAll('"', '""') +
        '"';
      text =
        "\uFEFFTipo,Título,Fecha,Hora,Descripción,Estado,Categoría\n" +
        data.items
          .filter((x) => !x.trash)
          .map((x) =>
            [
              labels[x.kind],
              x.title,
              x.date,
              x.time,
              x.description,
              ["Pendiente", "En progreso", "Completada", "Cancelada"][x.status],
              data.items.find((a) => a.id === x.category)?.title || "",
            ]
              .map(cell)
              .join(","),
          )
          .join("\n");
    }
    if (ext === "md") {
      const TD = (await import("turndown")).default,
        converter = new TD({ headingStyle: "atx" });
      text = data.items
        .filter((x) => !x.trash && x.kind === "note")
        .map(
          (x) =>
            "# " +
            x.title +
            "\n\n" +
            converter.turndown(DOMPurify.sanitize(x.body)),
        )
        .join("\n\n---\n\n");
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "application/octet-stream" }),
    );
    a.download = "alba-" + today + "." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <>
      <Bar title="Configuración" />
      <div className="card settings">
        <div className="flex">
          <Avatar />
          <h2>Perfil personal</h2>
        </div>
        <label>
          Nombre
          <input
            value={p.name}
            maxLength={50}
            placeholder="Tu nombre"
            onChange={(e) => prefs({ name: e.target.value })}
          />
        </label>
        <label>
          Foto de perfil
          <span className="file">
            Elegir imagen
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (
                  file.size > 500000 ||
                  !["image/png", "image/jpeg", "image/webp"].includes(file.type)
                ) {
                  toast("Elige una imagen de hasta 500 kB.");
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => prefs({ photo: String(reader.result) });
                reader.readAsDataURL(file);
              }}
            />
          </span>
        </label>
        {p.photo && (
          <button className="link" onClick={() => prefs({ photo: "" })}>
            Quitar foto
          </button>
        )}
        <div className="fields">
          {setting("theme", "Tema", ["Claro", "Oscuro", "Automático"])}
          <label>
            Color de acento
            <input
              type="color"
              value={p.accent}
              onChange={(e) => prefs({ accent: e.target.value })}
            />
          </label>
          {setting(
            "compact",
            "Densidad",
            ["Normal", "Compacta"],
            ["false", "true"],
          )}
        </div>
        <div className="fields">
          {setting(
            "sun",
            "Inicio de semana",
            ["Lunes", "Domingo"],
            ["false", "true"],
          )}
          {setting(
            "dateFormat",
            "Formato de fecha",
            ["14 sept", "14/09/2026", "2026-09-14"],
            ["d MMM", "dd/MM/yyyy", "yyyy-MM-dd"],
          )}
          {setting("h12", "Reloj", ["24 horas", "12 horas"], ["false", "true"])}
        </div>
        {setting("zone", "Zona horaria", zones)}
        {[
          "Personalizar Inicio",
          "Categorías",
          "Papelera",
          "Atajos de teclado",
        ].map((s, i) => {
          const I = [SlidersHorizontal, Tags, Trash2, Keyboard][i];
          return (
            <button
              className="setting"
              key={s}
              onClick={() => (i === 1 || i === 2 ? go(s) : open(s))}
            >
              <I size={18} />
              {s}
              <ChevronRight size={17} />
            </button>
          );
        })}
      </div>
      <div className="card menu">
        <Modes />
      </div>
      <div className="card settings">
        <h2>Datos y avisos</h2>
        <div className="flex">
          {server ? <Cloud /> : <Smartphone />}
          {info}
        </div>
        {signOut && <button onClick={signOut}>Cerrar sesión</button>}
        <p>
          Los recordatorios funcionan con alba abierta. Para recibir avisos con
          la aplicación cerrada necesitas configurar el servicio web push.
        </p>
        <label className="flex">
          <input
            type="checkbox"
            checked={p.notify}
            onChange={async (e) => {
              const notify = e.target.checked;
              try {
                await notifications(notify);
                prefs({ notify });
                warn("");
              } catch (err) {
                warn(String(err));
              }
            }}
          />
          Notificaciones del dispositivo
        </label>
        {warning && <small>{warning}</small>}
        <h3>Copias de seguridad</h3>
        <p>
          JSON contiene todos los datos. CSV exporta una tabla y Markdown
          contiene tus notas.
        </p>
        <div className="flex">
          {["json", "csv", "md"].map((s) => (
            <button className="secondary" key={s} onClick={() => download(s)}>
              <Download size={16} />
              {s.toUpperCase()}
            </button>
          ))}
        </div>
        <label>
          Restaurar copia JSON
          <span className="file">
            Seleccionar archivo
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  const backup = (await import("./validation")).validate(
                    JSON.parse(await file.text()),
                  );
                  if (confirm("¿Sustituir los datos actuales por esta copia?"))
                    change(backup, "Copia restaurada");
                } catch {
                  toast("La copia no es válida.");
                }
              }}
            />
          </span>
        </label>
        {data.items.some((x) => x.demo) && (
          <>
            <h3>Modo de demostración</h3>
            <p>
              Incluye tareas, citas, notas, hábitos y un proyecto de ejemplo. Al
              quitarlos se conservan los elementos creados por ti.
            </p>
            <button
              className="danger"
              onClick={() => {
                if (
                  confirm(
                    "¿Quitar todos los ejemplos, incluidos los que hayas editado?",
                  )
                )
                  update(
                    data.items.filter((x) => !x.demo),
                    "Ejemplos eliminados",
                  );
              }}
            >
              <Trash2 size={17} />
              Eliminar datos de ejemplo
            </button>
          </>
        )}
      </div>
      <div className="card settings">
        <h2>Instalar alba</h2>
        <p>
          En Safari, abre Compartir y elige Añadir a pantalla de inicio. En
          Chrome o Edge, usa Instalar aplicación en el menú del navegador.
        </p>
      </div>
    </>
  );
}
