import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Delete } from "lucide-react";
import { api, type User } from "../lib/api";
import { useAuth } from "../lib/auth.tsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[] | null>(null);
  const [selected, setSelected] = useState<User | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<User[]>("/users")
      .then((u) => {
        if (u.length === 0) navigate("/setup");
        else setUsers(u);
      })
      .catch((e) => setError(e.message));
  }, [navigate]);

  async function submit(finalPin: string) {
    if (!selected) return;
    try {
      await login(selected.name, finalPin);
      navigate("/kalender");
    } catch (e) {
      setError((e as Error).message);
      setPin("");
    }
  }

  function press(d: string) {
    setError("");
    const next = (pin + d).slice(0, 8);
    setPin(next);
  }

  return (
    <div className="grid min-h-full place-items-center bg-gradient-to-br from-green-700 to-green-900 p-4">
      <div className="card w-full max-w-md p-6">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-xl bg-green-700 text-xl font-extrabold text-white">
            Z
          </div>
          <h1 className="text-xl font-bold">Zaunwelt24 – Team</h1>
          <p className="text-sm text-slate-500">
            {selected ? "PIN eingeben" : "Wer bist du?"}
          </p>
        </div>

        {!selected && (
          <div className="grid grid-cols-2 gap-2">
            {users?.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  setSelected(u);
                  setError("");
                }}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-green-600 hover:bg-green-50"
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
                  style={{ background: u.color }}
                >
                  {u.name[0]?.toUpperCase()}
                </span>
                <span className="truncate font-semibold">{u.name}</span>
              </button>
            ))}
            {users && users.length === 0 && (
              <p className="col-span-2 text-center text-sm text-slate-500">
                Noch keine Teammitglieder.
              </p>
            )}
          </div>
        )}

        {selected && (
          <div>
            <div className="mb-3 flex items-center justify-center gap-3">
              <span
                className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white"
                style={{ background: selected.color }}
              >
                {selected.name[0]?.toUpperCase()}
              </span>
              <span className="font-semibold">{selected.name}</span>
            </div>

            <div className="mb-4 flex justify-center gap-2">
              {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
                <span
                  key={i}
                  className={`h-3 w-3 rounded-full ${i < pin.length ? "bg-green-700" : "bg-slate-200"}`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <PadBtn key={d} onClick={() => press(d)}>
                  {d}
                </PadBtn>
              ))}
              <PadBtn onClick={() => setPin("")}>C</PadBtn>
              <PadBtn onClick={() => press("0")}>0</PadBtn>
              <PadBtn onClick={() => setPin(pin.slice(0, -1))}>
                <Delete size={20} className="mx-auto" />
              </PadBtn>
            </div>

            <button
              className="btn-primary mt-4 w-full"
              disabled={pin.length < 4}
              onClick={() => submit(pin)}
            >
              Anmelden
            </button>
            <button
              className="mt-2 w-full text-sm text-slate-500 hover:text-slate-800"
              onClick={() => {
                setSelected(null);
                setPin("");
                setError("");
              }}
            >
              ← Anderer Benutzer
            </button>
          </div>
        )}

        {error && <p className="mt-3 text-center text-sm font-medium text-red-600">{error}</p>}
      </div>
    </div>
  );
}

function PadBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl bg-slate-100 py-4 text-xl font-semibold text-slate-800 hover:bg-slate-200 active:scale-95"
    >
      {children}
    </button>
  );
}
