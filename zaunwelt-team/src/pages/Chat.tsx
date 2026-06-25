import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { api, type Message } from "../lib/api";
import { useAuth } from "../lib/auth.tsx";
import { PageHeader } from "../components/Layout.tsx";
import { fmtTime, fmtDate } from "../lib/format";

export default function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const sinceRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);

  async function poll() {
    const fresh = await api<Message[]>(`/messages?since=${sinceRef.current}`);
    if (fresh.length) {
      sinceRef.current = fresh[fresh.length - 1].created_at;
      setMessages((prev) => [...prev, ...fresh]);
    }
  }

  useEffect(() => {
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (atBottomRef.current) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setText("");
    await api("/messages", { method: "POST", body: { body } });
    await poll();
  }

  let lastDay = "";
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Chat" />
      <div
        className="flex-1 space-y-1 overflow-y-auto p-4 md:p-6"
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {messages.length === 0 && (
          <p className="py-16 text-center text-slate-400">Noch keine Nachrichten. Sag Hallo! 👋</p>
        )}
        {messages.map((m) => {
          const mine = m.user_id === user?.id;
          const day = fmtDate(m.created_at);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {showDay && (
                <div className="my-3 text-center text-xs font-medium text-slate-400">{day}</div>
              )}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                  {!mine && (
                    <span className="mb-0.5 px-1 text-xs font-semibold" style={{ color: m.user_color }}>
                      {m.user_name}
                    </span>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-2 text-sm ${
                      mine ? "rounded-br-sm bg-green-700 text-white" : "rounded-bl-sm bg-white text-slate-800 shadow-sm"
                    }`}
                  >
                    <span className="whitespace-pre-wrap break-words">{m.body}</span>
                    <span className={`ml-2 align-bottom text-[10px] ${mine ? "text-white/70" : "text-slate-400"}`}>
                      {fmtTime(m.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
        <input
          className="input"
          placeholder="Nachricht schreiben…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <button className="btn-primary px-3" onClick={send} disabled={!text.trim()}>
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
