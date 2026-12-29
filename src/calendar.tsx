import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { parseISO, startOfMonth } from "date-fns";
import {
  week,
  days,
  shift,
  fmt,
  month,
  key,
  cap,
  expand,
  pending,
  type Item,
} from "./model";
import { Week } from "./home";
import { Bar, Rows } from "./tasks";
import { Empty, Icon, useApp } from "./ui";
export function CalendarPage() {
  const { today, p, page, items, create, save, cats, edit } = useApp();
  const upcoming = page === "Próximamente";
  const [mode, setMode] = useState(upcoming ? "Agenda" : "Mes"),
    [d, set] = useState(today),
    [limit, more] = useState(60);
  const range = days(week(key(startOfMonth(parseISO(d))), p.sun), 42);
  const start =
    mode === "Mes" ? range[0] : mode === "Semana" ? week(d, p.sun) : d;
  const end =
    mode === "Mes"
      ? range[41]
      : mode === "Semana"
        ? shift(start, 6)
        : mode === "Agenda"
          ? shift(start, limit)
          : d;
  const data = expand(items, start, end).filter((x) => !upcoming || pending(x));
  const add = (date: string) => create("event", { date });
  const move = (i: number) =>
    set(mode === "Mes" ? month(d, i) : shift(d, mode === "Semana" ? 7 * i : i));
  const dates =
    mode === "Semana"
      ? days(start)
      : mode === "Agenda"
        ? [...new Set(data.map((x) => x.date))]
        : [d];
  const dateBlock = (date: string) => {
    const list = data.filter((x) => x.date === date);
    return (
      <section className="card block" key={date}>
        <div className="row blockhead">
          <h2>
            {date === today ? "Hoy · " : ""}
            {cap(fmt(date, "EEEE d 'de' MMMM"))}
          </h2>
          <Icon
            I={Plus}
            label={"Crear evento " + date}
            onClick={() => add(date)}
          />
        </div>
        {list.length ? (
          <Rows list={list} drag={false} />
        ) : (
          <Empty>Sin actividades.</Empty>
        )}
      </section>
    );
  };
  return (
    <>
      <Bar title={page} action={() => add(d)} />
      {!upcoming && (
        <>
          <div className="tabs">
            {["Mes", "Semana", "Día", "Agenda"].map((s) => (
              <button
                key={s}
                className={mode === s ? "selected" : ""}
                onClick={() => setMode(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="row monthhead">
            <h2>{cap(fmt(d, "MMMM yyyy"))}</h2>
            <div className="flex">
              <button className="link" onClick={() => set(today)}>
                Hoy
              </button>
              <Icon I={ChevronLeft} label="Anterior" onClick={() => move(-1)} />
              <Icon
                I={ChevronRight}
                label="Siguiente"
                onClick={() => move(1)}
              />
            </div>
          </div>
          {mode === "Mes" && (
            <div className="card month">
              {range.slice(0, 7).map((s) => (
                <small key={s}>{fmt(s, "EEE")}</small>
              ))}
              {range.map((s) => {
                const events = data.filter((x) => x.date === s);
                return (
                  <div
                    key={s}
                    className={
                      (s === d ? "current " : "") +
                      (s.slice(5, 7) !== d.slice(5, 7) ? "outside" : "")
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const x = data.find(
                        (x) => x.id === e.dataTransfer.getData("text/plain"),
                      );
                      if (x) {
                        save(
                          { ...x, date: s, anchor: "" },
                          "Fecha actualizada",
                        );
                        set(s);
                      }
                    }}
                  >
                    <button
                      aria-label={fmt(s)}
                      onClick={() => {
                        if (d === s) add(s);
                        else set(s);
                      }}
                      className={s === today ? "active" : ""}
                    >
                      <span>{+s.slice(-2)}</span>
                      {events.length > 0 && <i />}
                    </button>
                    {events.slice(0, 2).map((x) => (
                      <button
                        key={x.id}
                        className="event"
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", x.id)
                        }
                        style={{
                          borderColor:
                            cats.find((c) => c.id === x.category)?.color ||
                            p.accent,
                        }}
                        onClick={() => edit(x)}
                      >
                        {x.time} {x.title}
                      </button>
                    ))}
                    {events.length > 2 && <small>+{events.length - 2}</small>}
                  </div>
                );
              })}
            </div>
          )}
          {mode === "Semana" && <Week day={d} setDay={set} />}
        </>
      )}
      <div className="timeline">
        {dates.map((s, i) => (
          <div key={s}>
            {mode === "Agenda" &&
              (!i || week(s, p.sun) !== week(dates[i - 1], p.sun)) && (
                <h3>Semana del {fmt(week(s, p.sun), "d MMM")}</h3>
              )}
            {dateBlock(s)}
          </div>
        ))}
        {mode === "Agenda" && (
          <>
            {!dates.length && (
              <Empty>Sin actividades hasta el {fmt(end, "d MMM yyyy")}.</Empty>
            )}
            <button onClick={() => more(limit + 60)} className="link">
              Ver 60 días más
            </button>
          </>
        )}
      </div>
    </>
  );
}
