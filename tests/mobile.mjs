import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { seed, key, fresh } from "../src/model.ts";
await mkdir("tests/screens", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
async function check(width, height) {
  const c = await b.newContext({
    isMobile: width < 900,
    hasTouch: width < 900,
    viewport: { width, height },
    timezoneId: "UTC",
    locale: "es-ES",
  });
  const p = await c.newPage(),
    session = await c.newCDPSession(p);
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push([width, e.message]));
  const button = (name, l = p) =>
    l.getByRole("button", { name, exact: true }).first();
  const click = (name, l) => button(name, l).click();
  async function snap(stage, shot = false) {
    await p.waitForTimeout(220);
    const overflow = await p.evaluate(() => {
      let q =
        document.querySelector("dialog[open] .scrollbody") || document.body;
      return q.scrollWidth - q.clientWidth;
    });
    if (overflow > 1) errors.push([width, stage, "desbordamiento", overflow]);
    if (shot)
      await p.screenshot({ path: "tests/screens/" + stage + width + ".png" });
  }
  async function swipe(l, dx, dy) {
    const { x, y, width: w, height: h } = await l.boundingBox();
    for (let n = 0; n <= 10; n++) {
      await session.send("Input.dispatchTouchEvent", {
        type: n === 0 ? "touchStart" : "touchMove",
        touchPoints: [
          { x: x + w / 2 + (dx * n) / 10, y: y + h / 2 + (dy * n) / 10 },
        ],
      });
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await p.waitForTimeout(280);
  }
  try {
    await p.goto(process.env.URL || "http://localhost:4174");
    await p.locator(".hero").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await snap("inicio", true);
    const install = await session.send("Page.getInstallabilityErrors");
    assert.deepEqual(
      install.installabilityErrors.filter((e) => e.errorId !== "in-incognito"),
      [],
    );
    if (width < 900) {
      const first = p.locator(".week .current");
      const orig = await first.getAttribute("aria-label");
      await swipe(p.locator(".week"), -90, 0);
      assert.notEqual(await first.getAttribute("aria-label"), orig);
      await swipe(p.locator(".week"), 90, 0);
      assert.equal(await first.getAttribute("aria-label"), orig);
      await swipe(p.locator(".taskbody").first(), 70, 0);
      assert.match(await p.locator(".progress").innerText(), /3 de 7/);
      await swipe(p.locator(".taskbody").first(), -80, 0);
      await p.locator("dialog").waitFor();
      await click("Cerrar", p.locator("dialog"));
      await click("Crear");
      await swipe(p.locator(".handle"), 0, 80);
      await p.locator("dialog").waitFor({ state: "detached" });
      await click("Crear");
      await p
        .locator("dialog .titleinput")
        .fill(
          "Enviar el documento de investigación del curso mañana a las 17:30",
        );
      await snap("larga", true);
      await p.setViewportSize({ width, height: Math.round(height * 0.62) });
      await snap("teclado");
      await click("Guardar", p.locator("dialog"));
      await p.setViewportSize({ width, height });
      await click("Más", p.locator(".bottom"));
      await snap("mas");
      for (let name of [
        "Bandeja de entrada",
        "Tareas",
        "Completadas",
        "Próximamente",
        "Proyectos",
        "Hábitos",
        "Categorías",
        "Papelera",
        "Configuración",
      ]) {
        await click(name, p.locator("main:visible"));
        await snap(name);
        if (name !== "Configuración") await click("Más", p.locator(".bottom"));
      }
    } else await click("Configuración", p.locator("aside"));
    const d = key(new Date()),
      data = seed(d);
    for (let i = 0; i < 55; i++)
      data.items.push(
        fresh(
          "task",
          i === 0 ? "Referencia".repeat(30) : "Prueba de lista " + i,
          { date: d },
        ),
      );
    data.pref.theme = "Oscuro";
    p.on("dialog", (d) => d.accept());
    await p
      .getByLabel(/Restaurar copia JSON/)
      .setInputFiles({
        name: "respaldo.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await p.getByText("Copia restaurada", { exact: false }).waitFor();
    await click(
      "Inicio",
      p.locator(width < 900 ? ".bottom" : "aside nav").first(),
    );
    await snap("noche", true);
    await p
      .locator(".taskbody")
      .filter({ hasText: "ReferenciaReferencia" })
      .first()
      .scrollIntoViewIfNeeded();
    await snap("extensa");
    console.log(width, "ok");
  } catch (e) {
    errors.push([width, e.message.slice(0, 320)]);
    await snap("error", true);
  }
  await c.close();
}
for (const group of [
  [
    [320, 568],
    [375, 667],
    [390, 844],
  ],
  [
    [393, 852],
    [430, 932],
  ],
  [
    [768, 1024],
    [1440, 900],
  ],
])
  await Promise.all(group.map((s) => check(...s)));
await b.close();
console.log(errors);
assert.equal(errors.length, 0);
