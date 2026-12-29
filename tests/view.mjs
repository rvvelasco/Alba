import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ timezoneId: "Europe/Madrid" });
page.on("pageerror", (e) => console.log("error", e));
page.on("console", (m) => m.type() === "error" && console.log(m.text()));
await page.goto(process.env.URL || "http://localhost:4173");
await page.waitForTimeout(700);
for (let [width, height] of [
  [1440, 900],
  [390, 844],
  [320, 568],
  [375, 667],
  [393, 852],
  [430, 932],
  [768, 1024],
]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(280);
  await page.screenshot({ path: "tests/screens/" + width + ".png" });
  console.log(width, await page.evaluate(() => document.body.scrollWidth));
}
await browser.close();
