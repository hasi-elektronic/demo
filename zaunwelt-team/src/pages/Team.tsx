import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, type User } from "../lib/api";
import { usePoll } from "../lib/usePoll";
import { useAuth } from "../lib/auth.tsx";
import { PageHeader } from "../components/Layout.tsx";
import { Modal } from "../components/Modal.tsx";

const COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed", "#0891b2", "#db2777"];

export default function Team() {
  const { user } = useAuth();
  const { data: users, refresh } = usePoll<User[]>(() => api("/users"), 15000);
  const [editing, setEditing] = useState<Partial<User> | "new" | null>(null);

  async function remove(u: User) {
    if (!confirm(`„${u.name}" wirklich löschen?`)) return;
    await api(`/users/${u.id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <div>
      <PageHeader
        title="Team"
        action={
          <button className="btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> Mitglied
          </button>
        }
      />
      <div className="p-4 md:p-6">
        <div className="card divide-y divide-slate-100">
          {users?.map((u) => (
            <div key={u.id} className="flex items-center gap-3 p-3">
              <span className="grid h-10 w-10 place-items-center rounded-full font-bold text-white" style={{ background: u.color }}>
                {u.name[0]?.toUpperCase()}
              </span>
              <div className="flex-1 font-semibold">
                {u.name} {u.id === user?.id && <span className="text-xs font-normal text-slate-400">(du)</span>}
              </div>
              <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" onClick={() => setEditing(u)}>
                <Pencil size={16} />
              </button>
              {u.id !== user?.id && (
                <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => remove(u)}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Jede Person meldet sich mit Name und eigener PIN an. PIN vergessen? Hier neu setzen.
        </p>
      </div>

      {editing && (
        <MemberModal
          member={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(); }}
        />
      )}
    </div>
  );
}

function MemberModal({
  member,
  onClose,
  onSaved,
}: {
  member: Partial<User> | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!member?.id;
  const [name, setName] = useState(member?.name ?? "");
  const [pin, setPin] = useState("");
  const [color, setColor] = useState(member?.color ?? COLORS[0]);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    if (!name.trim()) return setError("Name fehlt.");
    if (!isEdit && !/^\d{4,8}$/.test(pin)) return setError("PIN muss 4–8 Ziffern haben.");
    if (isEdit && pin && !/^\d{4,8}$/.test(pin)) return setError("PIN muss 4–8 Ziffern haben.");
    try {
      if (isEdit) {
        const body: Record<string, unknown> = { name, color };
        if (pin) body.pin = pin;
        await api(`/users/${member!.id}`, { method: "PATCH", body });
      } else {
        await api("/users", { method: "POST", body: { name, pin, color } });
      }
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Modal title={isEdit ? "Mitglied bearbeiten" : "Neues Mitglied"} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="label">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label">{isEdit ? "Neue PIN (leer = unverändert)" : "PIN (4–8 Ziffern)"}</label>
          <input
            className="input"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="••••"
          />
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
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        <button className="btn-primary w-full" onClick={save}>Speichern</button>
      </div>
    </Modal>
  );
}
