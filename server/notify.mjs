// Ejecutar cada minuto en el servidor con Node 24. Las claves privadas solo se leen aquí.
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { alarmTime, expand, pending, key, shift, nowIn } from "../src/model.ts";
const env = process.env;
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
webpush.setVapidDetails(
  env.VAPID_CONTACT,
  env.VAPID_PUBLIC_KEY,
  env.VAPID_PRIVATE_KEY,
);
const rows = await db.from("alba").select("owner,payload").throwOnError();
const minute = Math.floor(Date.now() / 60000);
for (const { owner, payload } of rows.data) {
  const { items, pref } = payload;
  if (!pref.notify) continue;
  const day = key(nowIn(pref.zone));
  const due = expand(
    items.filter((x) => !x.trash && x.alarm && pending(x)),
    day,
    shift(day, 1),
  ).filter((x) => Math.floor(alarmTime(x, pref.zone) / 60000) === minute);
  if (!due.length) continue;
  const { data } = await db
    .from("alba_push")
    .select("subscription")
    .eq("owner", owner)
    .throwOnError();
  for (const { subscription: sub } of data) {
    const endpoint = new URL(sub.endpoint);
    if (
      endpoint.protocol !== "https:" ||
      endpoint.port ||
      ![
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
      ].includes(endpoint.hostname)
    )
      continue;
    for (const x of due)
      try {
        await webpush.sendNotification(
          sub,
          JSON.stringify({
            title: x.title,
            tag: x.id + "-" + alarmTime(x, pref.zone),
          }),
          { TTL: 3600 },
        );
      } catch (e) {
        if ([404, 410].includes(e.statusCode))
          await db.from("alba_push").delete().eq("endpoint", sub.endpoint);
        else console.error("Fallo de envío", e.statusCode);
      }
  }
}
