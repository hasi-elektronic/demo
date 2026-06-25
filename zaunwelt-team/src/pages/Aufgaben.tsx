import { useEffect, useState } from "react";
import { Plus, Trash2, Circle, CheckCircle2, Flag } from "lucide-react";
import { api, type Task, type User } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { useAuth } from "../lib/auth.tsx";
import { PageHeader } from "../components/Layout.tsx";
import { Modal } from "../components/Modal.tsx";
import { fmtDate, toLocalInput, fromLocalInput } from "../lib/format";

type Filter = "alle" | "meine" | "offen";
const PRIO: Record<string, { label: string; color: string }> = {
  high: { label: "Hoch", color: "#dc2626" },
  normal: { label: "Normal", color: "#64748b" },
  low: { label: "Niedrig", color: "#94a3b8" },
};

export default function Aufgaben() {
  const { user } = useAuth();
  const { data: tasks, refresh } = usePoll<Task[]>(() => api("/tasks"), 6000);
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<Filter>("alle");
  const [editing, setEditing] = useState<Partial<Task> | null>(null);

  useEffect(() => {
    api<User[]>("/users").then(setUsers);
  }, []);

  async function toggle(t: Task) {
    await api(`/tasks/${t.id}`, { method: "PATCH", body: { status: t.status === "done" ? "open" : "done" } });
    refresh();
  }

  const filtered = (tasks ?? []).filter((t) => {
    if (filter === "meine") return t.assigned_to === user?.id;
    if (filter === "offen") return t.status === "open";
    return true;
  });
  const open = filtered.filter((t) => t.status === "open");
  const done = filtered.filter((t) => t.status === "done");

  return (
    <div>
      <PageHeader
        title="Aufgaben"
        action={
          <button className="btn-primary" onClick={() => setEditing({ title: "", priority: "normal", assigned_to: user?.id })}>
            <Plus size={16} /> Aufgabe
          </button>
        }
      />
      <div className="p-4 md:p-6">
        <div className="mb-4 flex gap-2">
          {(["alle", "meine", "offen"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${
                filter === f ? "bg-green-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
              }`}
            >
              {f === "meine" ? "Meine" : f === "offen" ? "Offen" : "Alle"}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {open.map((t) => (
            <TaskRow key={t.id} t={t} onToggle={() => toggle(t)} onClick={() => setEditing(t)} />
          ))}
          {open.length === 0 && <p className="py-8 text-center text-slate-400">Keine offenen Aufgaben 🎉</p>}
        </div>

        {done.length > 0 && (
          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-semibold text-slate-500">
              Erledigt ({done.length})
            </summary>
            <div className="mt-2 space-y-2">
              {done.map((t) => (
                <TaskRow key={t.id} t={t} onToggle={() => toggle(t)} onClick={() => setEditing(t)} />
              ))}
            </div>
          </details>
        )}
      </div>

      {editing && (
        <TaskModal task={editing} users={users} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
      )}
    </div>
  );
}

function TaskRow({ t, onToggle, onClick }: { t: Task; onToggle: () => void; onClick: () => void }) {
  const done = t.status === "done";
  const overdue = t.due_ts && !done && t.due_ts < Date.now();
  return (
    <div className="card flex items-center gap-3 p-3">
      <button onClick={onToggle} className={done ? "text-green-600" : "text-slate-300 hover:text-green-600"}>
        {done ? <CheckCircle2 size={22} /> : <Circle size={22} />}
      </button>
      <div className="min-w-0 flex-1 cursor-pointer" onClick={onClick}>
        <div className={`truncate font-semibold ${done ? "text-slate-400 line-through" : ""}`}>{t.title}</div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
          {t.assigned_name && (
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: t.assigned_color ?? "#999" }} />
              {t.assigned_name}
            </span>
          )}
          {t.due_ts && (
            <span className={overdue ? "font-semibold text-red-600" : ""}>📅 {fmtDate(t.due_ts)}</span>
          )}
          {t.priority === "high" && (
            <span className="inline-flex items-center gap-1 text-red-600">
              <Flag size={12} /> {PRIO.high.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskModal({
  task,
  users,
  onClose,
  onSaved,
}: {
  task: Partial<Task>;
  users: User[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!task.id;
  const [title, setTitle] = useState(task.title ?? "");
  const [desc, setDesc] = useState(task.description ?? "");
  const [assigned, setAssigned] = useState(task.assigned_to ?? "");
  const [priority, setPriority] = useState(task.priority ?? "normal");
  const [due, setDue] = useState(task.due_ts ? toLocalInput(task.due_ts) : "");

  async function save() {
    if (!title.trim()) return;
    const body = {
      title,
      description: desc,
      assigned_to: assigned || null,
      priority,
      due_ts: due ? fromLocalInput(due) : null,
    };
    if (isEdit) await api(`/tasks/${task.id}`, { method: "PATCH", body });
    else await api("/tasks", { method: "POST", body });
    onSaved();
  }
  async function remove() {
    await api(`/tasks/${task.id}`, { method: "DELETE" });
    onSaved();
  }

  return (
    <Modal title={isEdit ? "Aufgabe bearbeiten" : "Neue Aufgabe"} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="label">Was ist zu tun?</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label">Details</label>
          <textarea className="input" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Zuständig</label>
            <select className="input" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
              <option value="">– niemand –</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priorität</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])}>
              <option value="low">Niedrig</option>
              <option value="normal">Normal</option>
              <option value="high">Hoch</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">Fällig bis (optional)</label>
          <input type="datetime-local" className="input" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
        <div className="flex gap-2 pt-1">
          <button className="btn-primary flex-1" onClick={save} disabled={!title.trim()}>Speichern</button>
          {isEdit && <button className="btn-ghost text-red-600" onClick={remove}><Trash2 size={16} /></button>}
        </div>
      </div>
    </Modal>
  );
}
