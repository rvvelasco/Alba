import { chromium } from "playwright";
import assert from "node:assert/strict";
const context = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
  viewport: { width: 390, height: 844 },
});
try {
  const p = context.pages()[0];
  const session = await context.newCDPSession(p);
  await session.send("Page.enable");
  await p.goto(process.env.URL || "http://localhost:4174");
  await p.locator(".hero, .access input[name=email]").waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  await p.locator(".hero, .access input[name=email]").waitFor();
  const manifest = await session.send("Page.getAppManifest");
  assert.deepEqual(manifest.errors, []);
  assert.equal(JSON.parse(manifest.data).display, "standalone");
  assert.deepEqual(
    (await session.send("Page.getInstallabilityErrors")).installabilityErrors,
    [],
  );
  await context.setOffline(true);
  await p.reload();
  await p.locator(".hero, .access input[name=email]").waitFor();
  assert(
    await p.evaluate(
      () => document.querySelector(".brand img").naturalWidth > 0,
    ),
  );
  console.log("Manifiesto, instalación, caché e icono verificados");
} finally {
  await context.close();
}
