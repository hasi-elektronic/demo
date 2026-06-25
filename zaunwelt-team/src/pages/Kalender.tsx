import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { api, type EventItem } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { PageHeader } from "../components/Layout.tsx";
import { Modal } from "../components/Modal.tsx";
import { fmtTime, toLocalInput, fromLocalInput, fmtDate } from "../lib/format";

const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed", "#0891b2", "#db2777"];

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export default function Kalender() {
  const { data: events, refresh } = usePoll<EventItem[]>(() => api("/events"), 8000);
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [editing, setEditing] = useState<Partial<EventItem> | null>(null);

  const byDay = useMemo(() => {
    const m = new Map<string, EventItem[]>();
    for (const e of events ?? []) {
      const k = dayKey(e.start_ts);
      (m.get(k) ?? m.set(k, []).get(k)!).push(e);
    }
    return m;
  }, [events]);

  // Tage des Monatsrasters (Mo-Start)
  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7; // Mo=0
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const todayKey = dayKey(Date.now());

  function openNew(day?: Date) {
    const base = day ? new Date(day) : new Date();
    if (day) base.setHours(9, 0, 0, 0);
    const start = base.getTime();
    setEditing({ title: "", description: "", start_ts: start, end_ts: start + 3600000, color: COLORS[0], all_day: 0 });
  }

  return (
    <div>
      <PageHeader
        title="Kalender"
        action={
          <button className="btn-primary" onClick={() => openNew()}>
            <Plus size={16} /> Termin
          </button>
        }
      />
      <div className="p-4 md:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </h2>
          <div className="flex gap-1">
            <button className="btn-ghost px-2" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
              <ChevronLeft size={18} />
            </button>
            <button className="btn-ghost" onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)); }}>
              Heute
            </button>
            <button className="btn-ghost px-2" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500">
            {WD.map((w) => (
              <div key={w} className="py-2">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              const k = dayKey(d.getTime());
              const inMonth = d.getMonth() === cursor.getMonth();
              const dayEvents = (byDay.get(k) ?? []).sort((a, b) => a.start_ts - b.start_ts);
              return (
                <button
                  key={i}
                  onClick={() => openNew(d)}
                  className={`min-h-[84px] border-b border-r border-slate-100 p-1 text-left align-top hover:bg-green-50/50 ${
                    inMonth ? "bg-white" : "bg-slate-50/60"
                  }`}
                >
                  <div
                    className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      k === todayKey ? "bg-green-700 text-white" : inMonth ? "text-slate-700" : "text-slate-400"
                    }`}
                  >
                    {d.getDate()}
                  </div>
                  <div className="space-y-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <div
                        key={e.id}
                        onClick={(ev) => { ev.stopPropagation(); setEditing(e); }}
                        className="truncate rounded px-1 py-0.5 text-[11px] font-medium text-white"
                        style={{ background: e.color }}
                        title={e.title}
                      >
                        {!e.all_day && <span className="opacity-80">{fmtTime(e.start_ts)} </span>}
                        {e.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="px-1 text-[10px] text-slate-400">+{dayEvents.length - 3} weitere</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {editing && (
        <EventModal
          ev={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(); }}
        />
      )}
    </div>
  );
}

function EventModal({
  ev,
  onClose,
  onSaved,
}: {
  ev: Partial<EventItem>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!ev.id;
  const [title, setTitle] = useState(ev.title ?? "");
  const [desc, setDesc] = useState(ev.description ?? "");
  const [start, setStart] = useState(toLocalInput(ev.start_ts ?? Date.now()));
  const [end, setEnd] = useState(toLocalInput(ev.end_ts ?? Date.now() + 3600000));
  const [color, setColor] = useState(ev.color ?? COLORS[0]);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!title.trim()) return;
    setBusy(true);
    const body = {
      title,
      description: desc,
      start_ts: fromLocalInput(start),
      end_ts: fromLocalInput(end),
      color,
      all_day: 0,
    };
    if (isEdit) await api(`/events/${ev.id}`, { method: "PATCH", body });
    else await api("/events", { method: "POST", body });
    onSaved();
  }

  async function remove() {
    await api(`/events/${ev.id}`, { method: "DELETE" });
    onSaved();
  }

  return (
    <Modal title={isEdit ? "Termin bearbeiten" : "Neuer Termin"} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="label">Titel</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Beginn</label>
            <input type="datetime-local" className="input" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className="label">Ende</label>
            <input type="datetime-local" className="input" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Notiz</label>
          <textarea className="input" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <div>
          <label className="label">Farbe</label>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-offset-2 ring-slate-700" : ""}`}
                style={{ background: c }} />
            ))}
          </div>
        </div>
        {isEdit && ev.start_ts && (
          <p className="text-xs text-slate-400">am {fmtDate(ev.start_ts)}</p>
        )}
        <div className="flex gap-2 pt-1">
          <button className="btn-primary flex-1" onClick={save} disabled={busy || !title.trim()}>
            Speichern
          </button>
          {isEdit && (
            <button className="btn-ghost text-red-600" onClick={remove}>
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
