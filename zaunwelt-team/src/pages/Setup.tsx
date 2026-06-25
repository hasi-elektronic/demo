import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Check } from "lucide-react";
import { api, type User } from "../lib/api";
import { useAuth } from "../lib/auth.tsx";

const COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed", "#0891b2", "#db2777"];

// Erstmaliges Anlegen des Teams (nur möglich, solange noch kein Mitglied existiert).
// Das erste Mitglied wird per Bootstrap (ohne Anmeldung) angelegt; danach melden wir uns
// automatisch an, damit weitere Mitglieder über eine gültige Sitzung erstellt werden.
export default function Setup() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [created, setCreated] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<User[]>("/users").then((u) => {
      if (u.length > 0) navigate("/login");
    });
  }, [navigate]);

  async function add() {
    setError("");
    if (!name.trim()) return setError("Name fehlt.");
    if (!/^\d{4,8}$/.test(pin)) return setError("PIN muss 4–8 Ziffern haben.");
    try {
      const u = await api<User>("/users", { method: "POST", body: { name, pin, color } });
      // Erstes Mitglied: gleich anmelden, damit weitere Anlagen autorisiert sind.
      if (created.length === 0) await login(name, pin);
      setCreated((c) => [...c, u]);
      setName("");
      setPin("");
      setColor(COLORS[(created.length + 1) % COLORS.length]);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function finish() {
    // Setup-Sitzung beenden, damit sich an den gemeinsamen PCs jede:r frisch anmeldet.
    await logout();
    navigate("/login");
  }

  return (
    <div className="grid min-h-full place-items-center bg-gradient-to-br from-green-700 to-green-900 p-4">
      <div className="card w-full max-w-md p-6">
        <h1 className="text-xl font-bold">Willkommen! 👋</h1>
        <p className="mb-4 text-sm text-slate-500">
          Lege zuerst die Teammitglieder an. Jede Person bekommt eine eigene PIN für die schnelle
          Anmeldung an den gemeinsamen PCs.
        </p>

        {created.length > 0 && (
          <ul className="mb-4 space-y-1">
            {created.map((u) => (
              <li key={u.id} className="flex items-center gap-2 text-sm">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-xs font-bold text-white"
                  style={{ background: u.color }}
                >
                  {u.name[0]?.toUpperCase()}
                </span>
                {u.name}
                <Check size={14} className="text-green-600" />
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3">
          <div>
            <label className="label">Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Anna" />
          </div>
          <div>
            <label className="label">PIN (4–8 Ziffern)</label>
            <input
              className="input"
              value={pin}
              inputMode="numeric"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
            />
          </div>
          <div>
            <label className="label">Farbe</label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-offset-2 ring-slate-700" : ""}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button className="btn-ghost w-full" onClick={add}>
            <Plus size={16} /> Mitglied hinzufügen
          </button>
        </div>

        <button
          className="btn-primary mt-4 w-full"
          disabled={created.length === 0}
          onClick={finish}
        >
          Fertig – zur Anmeldung
        </button>
      </div>
    </div>
  );
}
