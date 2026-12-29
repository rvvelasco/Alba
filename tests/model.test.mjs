import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  detect,
  occurrence,
  expand,
  saveItem,
  week,
  alarmTime,
  shift,
} from "../src/model.ts";
const day = "2026-09-14";
test("Fecha natural en español", () => {
  assert.deepEqual(detect("Entregar informe el viernes a las 18:00", day), {
    clean: "Entregar informe",
    date: "2026-09-18",
    time: "18:00",
  });
  assert.equal(detect("Cita pasado mañana", day).date, "2026-09-16");
  assert.equal(detect("Dentro de poco", day).date, "");
});
test("Límites de la semana", () => {
  assert.equal(week(day, true), "2026-09-13");
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
});
test("Recurrencia mensual, fecha corta y excepciones", () => {
  const x = {
    ...fresh("event", "Mes", { date: "2024-01-31" }),
    repeat: "Mensual",
    skip: ["2024-03-31"],
  };
  assert.equal(occurrence(x, 1), "2024-02-29");
  assert.deepEqual(
    expand([x], "2024-02-01", "2024-05-01").map((a) => a.date),
    ["2024-02-29", "2024-04-30"],
  );
});
test("Una sola próxima tarea al completar, reabrir y completar", () => {
  const x = {
    ...fresh("task", "Correr", { date: day }),
    repeat: "Personalizada",
    interval: 2,
  };
  let a = saveItem([x], { ...x, status: 2 });
  a = saveItem(saveItem(a, x), { ...x, status: 2 });
  assert.equal(a.length, 2);
  assert.equal(a[1].date, "2026-09-16");
});
test("Alarmas con horario de verano e invierno en Madrid", () => {
  const x = fresh("event", "Cita", { date: day, time: "10:00", alarm: "15" });
  assert.equal(
    new Date(alarmTime(x, "Europe/Madrid")).toISOString(),
    "2026-09-14T07:45:00.000Z",
  );
  assert.equal(
    new Date(
      alarmTime({ ...x, date: "2026-12-01" }, "Europe/Madrid"),
    ).toISOString(),
    "2026-12-01T08:45:00.000Z",
  );
});
