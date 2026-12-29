import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("tests/screens", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.URL || "http://localhost:4174";
const errors = [];
async function suite(width, height) {
  const mobile = width < 900;
  const c = await browser.newContext({
    hasTouch: mobile,
    isMobile: mobile,
    viewport: { width, height },
    timezoneId: "Europe/Madrid",
    acceptDownloads: true,
  });
  const p = await c.newPage();
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 120));
  });
  p.setDefaultTimeout(4000);
  const b = (name, l = p) => l.getByRole("button", { name, exact: true });
  const click = async (name, l) => b(name, l).first().click();
  const shot = async (s) => {
    await p.waitForTimeout(255);
    await p.screenshot({ path: "tests/screens/" + s + width + ".png" });
  };
  const sheet = p.locator("dialog"),
    title = sheet.getByRole("textbox", { name: "Título", exact: true });
  const nav = async (s) => {
    if (mobile && !["Inicio", "Agenda", "Notas", "Más"].includes(s)) {
      await click("Más");
      await click(s, p.locator("main:visible"));
    } else await click(s, p.locator(mobile ? ".bottom" : "aside"));
  };
  const add = async () => click(mobile ? "Crear" : "Nueva tarea");
  try {
    await p.goto(base);
    await p.locator(".hero").waitFor();
    await p.evaluate(() => navigator.serviceWorker.ready);
    await add();
    await title.fill("Entregar informe el viernes a las 18:00");
    await shot("crear");
    assert.match(await sheet.innerText(), /18:00/);
    await click("Guardar", sheet);
    await nav("Tareas");
    await p.getByText("Entregar informe", { exact: true }).first().waitFor();
    await click("Completar Entregar informe");
    await click("Deshacer");
    await nav("Inicio");
    await click("Completar Ir al gimnasio");
    await p.reload();
    await p.locator(".hero").waitFor();
    assert.match(await p.locator(".progress").innerText(), /3 de 7/);
    await nav("Notas");
    await click("Añadir");
    await title.fill("Nota para probar");
    await p.locator(".tiptap").fill("Persistencia local");
    await click("Fijar", sheet);
    await shot("nota");
    await click("Listo");
    await nav("Inicio");
    await p.locator(".pinned").getByText("Nota para probar").first().waitFor();
    await nav(mobile ? "Agenda" : "Calendario");
    await click("Añadir");
    await title.fill("Café con Ana");
    await click("Guardar", sheet);
    await p
      .locator(".tasktitle:visible")
      .filter({ hasText: "Café con Ana" })
      .first()
      .waitFor();
    await shot("cal");
    await click("Semana");
    await click("Día");
    await click("Agenda");
    await nav("Proyectos");
    await click("Añadir");
    await title.fill("Fin de curso");
    await click("Guardar");
    await p.getByText("Fin de curso").first().click();
    await click("Tablero");
    await nav("Hábitos");
    await b("Registrar").first().click();
    await shot("hab");
    await nav("Configuración");
    await p
      .locator("label")
      .filter({ hasText: /^Tema/ })
      .locator("select")
      .selectOption({ label: "Oscuro" });
    const download = p.waitForEvent("download");
    await click("JSON");
    const path = await (await download).path();
    p.on("dialog", (dlg) => dlg.accept());
    await click("Eliminar datos de ejemplo");
    await p.getByLabel(/Restaurar copia JSON/).setInputFiles(path);
    await p.getByText("Copia restaurada", { exact: false }).waitFor();
    await nav("Inicio");
    await shot("dark");
    await p.keyboard.press("Control+k");
    await sheet.locator("input").fill("modo enfoque");
    await p.keyboard.press("Enter");
    await sheet.getByText("Terminar presentación", { exact: true }).click();
    await click("Iniciar", sheet);
    await click("Pausar", sheet);
    await click("Cerrar", sheet);
    await c.setOffline(true);
    await p.reload();
    await p.locator(".pinned").getByText("Nota para probar").first().waitFor();
    await add();
    await title.fill("Trabajo sin conexión");
    await click("Guardar", sheet);
    await p.reload();
    await p
      .getByText("Trabajo sin conexión", { exact: true })
      .first()
      .waitFor();
    console.log(width, "ok");
  } catch (e) {
    await shot("failure");
    console.error(width, e.message.slice(0, 480));
    errors.push(e);
  }
  await c.close();
}
await Promise.all(
  [
    [320, 568],
    [390, 844],
    [1440, 900],
  ].map((a) => suite(...a)),
);
await browser.close();
assert.equal(errors.length, 0);
