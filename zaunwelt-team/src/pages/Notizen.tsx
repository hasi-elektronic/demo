import { useState } from "react";
import { Plus, Pin, Trash2 } from "lucide-react";
import { api, type Note } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { PageHeader } from "../components/Layout.tsx";
import { Modal } from "../components/Modal.tsx";
import { relTime } from "../lib/format";

const COLORS = ["#fde68a", "#bbf7d0", "#bfdbfe", "#fecaca", "#e9d5ff", "#fed7aa", "#e2e8f0"];

export default function Notizen() {
  const { data: notes, refresh } = usePoll<Note[]>(() => api("/notes"), 8000);
  const [editing, setEditing] = useState<Partial<Note> | null>(null);

  async function togglePin(n: Note) {
    await api(`/notes/${n.id}`, {
      method: "PATCH",
      body: { title: n.title, body: n.body, color: n.color, pinned: n.pinned ? 0 : 1 },
    });
    refresh();
  }

  return (
    <div>
      <PageHeader
        title="Notizen"
        action={
          <button className="btn-primary" onClick={() => setEditing({ title: "", body: "", color: COLORS[0] })}>
            <Plus size={16} /> Notiz
          </button>
        }
      />
      <div className="p-4 md:p-6">
        {notes && notes.length === 0 && (
          <p className="py-16 text-center text-slate-400">Noch keine Notizen. Leg die erste an!</p>
        )}
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {notes?.map((n) => (
            <div
              key={n.id}
              className="mb-4 inline-block w-full cursor-pointer break-inside-avoid rounded-xl p-4 shadow-sm transition hover:shadow-md"
              style={{ background: n.color }}
              onClick={() => setEditing(n)}
            >
              <div className="mb-1 flex items-start justify-between gap-2">
                {n.title ? <h3 className="font-bold leading-tight">{n.title}</h3> : <span />}
                <button
                  onClick={(e) => { e.stopPropagation(); togglePin(n); }}
                  className={`shrink-0 rounded p-1 hover:bg-black/10 ${n.pinned ? "text-slate-900" : "text-slate-500"}`}
                  title={n.pinned ? "Lösen" : "Anheften"}
                >
                  <Pin size={15} fill={n.pinned ? "currentColor" : "none"} />
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm text-slate-800">{n.body}</p>
              <p className="mt-3 text-[11px] text-slate-600/80">
                {n.updated_by_name ? `${n.updated_by_name} · ` : ""}{relTime(n.updated_at)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {editing && (
        <NoteModal note={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
      )}
    </div>
  );
}

function NoteModal({
  note,
  onClose,
  onSaved,
}: {
  note: Partial<Note>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!note.id;
  const [title, setTitle] = useState(note.title ?? "");
  const [body, setBody] = useState(note.body ?? "");
  const [color, setColor] = useState(note.color ?? COLORS[0]);

  async function save() {
    if (!title.trim() && !body.trim()) return;
    const payload = { title, body, color, pinned: note.pinned ?? 0 };
    if (isEdit) await api(`/notes/${note.id}`, { method: "PATCH", body: payload });
    else await api("/notes", { method: "POST", body: payload });
    onSaved();
  }
  async function remove() {
    await api(`/notes/${note.id}`, { method: "DELETE" });
    onSaved();
  }

  return (
    <Modal title={isEdit ? "Notiz bearbeiten" : "Neue Notiz"} onClose={onClose}>
      <div className="space-y-3">
        <input className="input font-semibold" placeholder="Titel" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        <textarea className="input" rows={6} placeholder="Text…" value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)}
              className={`h-7 w-7 rounded-full border border-black/10 ${color === c ? "ring-2 ring-offset-2 ring-slate-700" : ""}`}
              style={{ background: c }} />
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button className="btn-primary flex-1" onClick={save}>Speichern</button>
          {isEdit && <button className="btn-ghost text-red-600" onClick={remove}><Trash2 size={16} /></button>}
        </div>
      </div>
    </Modal>
  );
}
