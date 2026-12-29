import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage({
  viewport: { width: 1280, height: 800 },
  locale: "es-ES",
});
p.setDefaultTimeout(5000);
p.on("pageerror", (e) => {
  console.log(e);
  process.exitCode = 1;
});
const sheet = p.locator("dialog");
const click = async (name, l = p) =>
  l.getByRole("button", { name, exact: true }).first().click();
const goto = (s) => click(s, p.locator("aside"));
const title = sheet.locator(".titleinput");
const command = async (s) => {
  await p.keyboard.press("Control+k");
  await sheet.locator("input").fill(s);
  await p.keyboard.press("Enter");
};
try {
  await p.goto(process.env.URL || "http://localhost:4174");
  await p.locator(".hero").waitFor();
  await command("Modo mañana");
  await click("Empezar el día");
  await click("Nueva tarea");
  await title.fill("Tarea periódica");
  await click("Más opciones", sheet);
  await sheet.getByRole("combobox", { name: "Repetir" }).selectOption("Diaria");
  await sheet.getByPlaceholder("Añadir subtarea").fill("Parte A");
  await click("Guardar", sheet);
  await click("Completar Tarea periódica");
  await goto("Tareas");
  assert.equal(
    await p
      .locator("main:visible .tasktitle")
      .filter({ hasText: "Tarea periódica" })
      .count(),
    2,
  );
  await goto("Calendario");
  await click("Añadir");
  await title.fill("Clase de piano");
  await click("Repetir", sheet);
  await sheet
    .getByRole("combobox", { name: "Repetir" })
    .selectOption("Semanal");
  await click("Guardar", sheet);
  await click("Agenda", p.locator("main:visible"));
  assert(
    (await p
      .locator("main:visible .tasktitle")
      .filter({ hasText: "Clase de piano" })
      .count()) > 6,
  );
  await goto("Inicio");
  await click("Opciones de Ir al gimnasio");
  await click("Eliminar", sheet);
  await goto("Configuración");
  await click("Papelera", p.locator("main:visible"));
  await click("Restaurar");
  await goto("Inicio");
  await click("Opciones de Ir al gimnasio");
  await click("Duplicar", sheet);
  await p
    .getByText("Ir al gimnasio (copia)", { exact: true })
    .first()
    .waitFor();
  await command("Cierre del día");
  await sheet.getByText("Pasar todas a mañana").click();
  await click("Terminar el día", sheet);
  await p
    .getByText("Has completado todas tus tareas.", { exact: false })
    .first()
    .waitFor();
  await goto("Inicio");
  await click("Personalizar Inicio");
  await sheet.getByText("Notas fijadas").click();
  await click("Cerrar", sheet);
  await p.reload();
  await p.locator(".hero").waitFor();
  assert.equal(await p.locator(".pinned").count(), 0);
  await goto("Notas");
  await click("Añadir");
  await title.fill("Prueba de editor");
  await p.locator(".tiptap").click();
  await p.keyboard.type("/");
  await click("Encabezado", sheet);
  await p.keyboard.type("Titular");
  await click("Listo", sheet);
  await p.reload();
  await goto("Notas");
  await p.getByText("Prueba de editor").first().click();
  await sheet.locator(".tiptap h1").waitFor();
  assert.equal(await sheet.locator(".tiptap h1").innerText(), "Titular");
  console.log("Flujos avanzados correctos");
} finally {
  await b.close();
}
