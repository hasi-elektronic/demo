import { NavLink, useNavigate } from "react-router-dom";
import { Calendar, StickyNote, CheckSquare, MessageSquare, Users, LogOut } from "lucide-react";
import { useAuth } from "../lib/auth.tsx";
import type { ReactNode } from "react";

const nav = [
  { to: "/kalender", label: "Kalender", icon: Calendar },
  { to: "/notizen", label: "Notizen", icon: StickyNote },
  { to: "/aufgaben", label: "Aufgaben", icon: CheckSquare },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/team", label: "Team", icon: Users },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      {/* Seitenleiste (Desktop) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex items-center gap-2 px-5 py-4 text-lg font-extrabold text-green-700">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-green-700 text-white">Z</span>
          Zaunwelt24
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => (
            <NavItem key={n.to} {...n} />
          ))}
        </nav>
        <UserBox name={user?.name} color={user?.color} onLogout={handleLogout} />
      </aside>

      {/* Inhalt */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>

      {/* Untere Leiste (Mobil / Touch) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-slate-200 bg-white md:hidden">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                isActive ? "text-green-700" : "text-slate-500"
              }`
            }
          >
            <n.icon size={20} />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: typeof Calendar }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
          isActive ? "bg-green-50 text-green-700" : "text-slate-600 hover:bg-slate-100"
        }`
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  );
}

function UserBox({
  name,
  color,
  onLogout,
}: {
  name?: string;
  color?: string;
  onLogout: () => void;
}) {
  return (
    <div className="flex items-center gap-3 border-t border-slate-100 p-3">
      <span
        className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white"
        style={{ background: color || "#2563eb" }}
      >
        {name?.[0]?.toUpperCase()}
      </span>
      <div className="flex-1 truncate text-sm font-semibold">{name}</div>
      <button
        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
        title="Abmelden"
        onClick={onLogout}
      >
        <LogOut size={18} />
      </button>
    </div>
  );
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 backdrop-blur md:px-6">
      <h1 className="text-xl font-bold md:text-2xl">{title}</h1>
      {action}
    </div>
  );
}
