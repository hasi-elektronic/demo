import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./lib/auth.tsx";
import { Layout } from "./components/Layout.tsx";
import Login from "./pages/Login.tsx";
import Setup from "./pages/Setup.tsx";
import Kalender from "./pages/Kalender.tsx";
import Notizen from "./pages/Notizen.tsx";
import Aufgaben from "./pages/Aufgaben.tsx";
import Chat from "./pages/Chat.tsx";
import Team from "./pages/Team.tsx";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="grid h-full place-items-center text-slate-400">Lädt…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/kalender" element={<Protected><Kalender /></Protected>} />
      <Route path="/notizen" element={<Protected><Notizen /></Protected>} />
      <Route path="/aufgaben" element={<Protected><Aufgaben /></Protected>} />
      <Route path="/chat" element={<Protected><Chat /></Protected>} />
      <Route path="/team" element={<Protected><Team /></Protected>} />
      <Route path="*" element={<Navigate to="/kalender" replace />} />
    </Routes>
  );
}
