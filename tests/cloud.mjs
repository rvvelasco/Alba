import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const { ALBA_TEST_EMAIL, ALBA_TEST_PASSWORD } = process.env;
assert.ok(
  ALBA_TEST_EMAIL && ALBA_TEST_PASSWORD,
  "Use a disposable test account.",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const url = process.env.URL || "http://127.0.0.1:4182/Alba/";
async function login(width) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(24000);
  page.on("pageerror", (e) => console.log(e.message.slice(0, 160)));
  page.on("requestfailed", (req) =>
    console.log("Red", new URL(req.url()).pathname, req.failure()?.errorText),
  );
  page.on("response", (res) => {
    if (res.status() >= 400)
      console.log(res.status(), new URL(res.url()).pathname);
  });
  await page.goto(url);
  await page.locator("input[name=email]").fill(ALBA_TEST_EMAIL);
  await page.locator("input[name=password]").fill(ALBA_TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.locator(".hero").waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  return page;
}
async function add(page, title, mobile = false) {
  await page
    .getByRole("button", {
      name: mobile ? "Crear" : "Nueva tarea",
      exact: true,
    })
    .first()
    .click();
  await page.locator("dialog .titleinput").fill(title);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
}
const shown = (page, title) =>
  page
    .locator(".tasktitle")
    .getByText(title, { exact: true })
    .or(page.locator(".tasktitle").filter({ hasText: title }))
    .first()
    .waitFor();
try {
  const pc = await login(1440);
  const synced = () =>
    pc.locator("aside").getByText("Sincronizado", { exact: true }).waitFor();
  await synced();
  const phone = await login(390);
  const first = "PC " + randomUUID().slice(0, 8),
    second = "Móvil " + randomUUID().slice(0, 8);
  await add(pc, first);
  await synced();
  await shown(phone, first);
  console.log("PC → móvil OK");
  await phone.context().setOffline(true);
  await phone.reload();
  await shown(phone, first);
  await add(phone, second, true);
  await shown(phone, second);
  await phone.context().setOffline(false);
  await shown(pc, second);
  console.log("Móvil sin conexión → PC OK");
  await pc.reload();
  await shown(pc, second);
  await shown(pc, first);
  console.log("Persistencia tras recarga OK");
} finally {
  await browser.close();
}
