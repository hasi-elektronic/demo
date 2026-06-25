/// <reference types="@cloudflare/workers-types" />
//
// Zaunwelt24 Team-App — API (Cloudflare Worker + D1)
// Alle Endpunkte unter /api/*. Statische Dateien werden an ASSETS delegiert.

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

type User = { id: string; name: string; color: string };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const err = (message: string, status = 400) => json({ error: message }, status);

const now = () => Date.now();
const uid = () => crypto.randomUUID();

// ---------- PIN-Hashing (PBKDF2 via WebCrypto) ----------
async function hashPin(pin: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = hexToBytes(saltHex);
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}
function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return bytesToHex(a);
}
function bytesToHex(b: Uint8Array): string {
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex: string): Uint8Array {
  const a = new Uint8Array(hex.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return a;
}

// ---------- Auth-Helfer ----------
async function getUser(req: Request, env: Env): Promise<User | null> {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.name, u.color FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
  )
    .bind(token)
    .first<User>();
  return row ?? null;
}

async function userCount(env: Env): Promise<number> {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>();
  return r?.n ?? 0;
}

// ---------- Router ----------
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(req);
    }
    try {
      return await handleApi(req, env, url);
    } catch (e) {
      return err("Serverfehler: " + (e as Error).message, 500);
    }
  },
};

async function handleApi(req: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname.replace(/^\/api/, "");
  const method = req.method;
  const seg = path.split("/").filter(Boolean); // e.g. ["tasks","abc"]

  // ----- Öffentlich: Benutzerliste (für Login-Auswahl) -----
  if (path === "/users" && method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, name, color FROM users ORDER BY name",
    ).all<User>();
    return json(results);
  }

  // ----- Öffentlich: Login -----
  if (path === "/auth/login" && method === "POST") {
    const { name, pin } = await req.json<{ name?: string; pin?: string }>();
    if (!name || !pin) return err("Name und PIN erforderlich.");
    const u = await env.DB.prepare(
      "SELECT id, name, color, pin_hash, pin_salt FROM users WHERE name = ?",
    )
      .bind(name)
      .first<User & { pin_hash: string; pin_salt: string }>();
    if (!u) return err("Unbekannter Benutzer oder falsche PIN.", 401);
    const hash = await hashPin(pin, u.pin_salt);
    if (hash !== u.pin_hash) return err("Unbekannter Benutzer oder falsche PIN.", 401);
    const token = randomHex(24);
    await env.DB.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?,?,?)")
      .bind(token, u.id, now())
      .run();
    return json({ token, user: { id: u.id, name: u.name, color: u.color } });
  }

  // ----- Bootstrap: erste Teammitglieder anlegen, solange noch keine existieren -----
  if (path === "/users" && method === "POST") {
    const body = await req.json<{ name?: string; pin?: string; color?: string }>();
    const count = await userCount(env);
    const me = await getUser(req, env);
    if (count > 0 && !me) return err("Nicht angemeldet.", 401);
    if (!body.name || !body.pin) return err("Name und PIN erforderlich.");
    if (!/^\d{4,8}$/.test(body.pin)) return err("PIN muss 4–8 Ziffern haben.");
    const salt = randomHex(16);
    const pin_hash = await hashPin(body.pin, salt);
    const id = uid();
    try {
      await env.DB.prepare(
        "INSERT INTO users (id, name, color, pin_hash, pin_salt, created_at) VALUES (?,?,?,?,?,?)",
      )
        .bind(id, body.name.trim(), body.color || "#2563eb", pin_hash, salt, now())
        .run();
    } catch {
      return err("Dieser Name ist bereits vergeben.", 409);
    }
    return json({ id, name: body.name.trim(), color: body.color || "#2563eb" }, 201);
  }

  // ===== Ab hier ist Anmeldung erforderlich =====
  const me = await getUser(req, env);
  if (!me) return err("Nicht angemeldet.", 401);

  if (path === "/me" && method === "GET") return json(me);

  if (path === "/auth/logout" && method === "POST") {
    const auth = req.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    return json({ ok: true });
  }

  // ----- Team verwalten -----
  if (seg[0] === "users" && seg[1] && method === "PATCH") {
    const body = await req.json<{ name?: string; pin?: string; color?: string }>();
    const sets: string[] = [];
    const vals: unknown[] = [];
    if (body.name) { sets.push("name = ?"); vals.push(body.name.trim()); }
    if (body.color) { sets.push("color = ?"); vals.push(body.color); }
    if (body.pin) {
      if (!/^\d{4,8}$/.test(body.pin)) return err("PIN muss 4–8 Ziffern haben.");
      const salt = randomHex(16);
      sets.push("pin_hash = ?", "pin_salt = ?");
      vals.push(await hashPin(body.pin, salt), salt);
    }
    if (!sets.length) return err("Keine Änderungen.");
    vals.push(seg[1]);
    try {
      await env.DB.prepare(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`).bind(...vals).run();
    } catch {
      return err("Dieser Name ist bereits vergeben.", 409);
    }
    return json({ ok: true });
  }
  if (seg[0] === "users" && seg[1] && method === "DELETE") {
    if (seg[1] === me.id) return err("Du kannst dich nicht selbst löschen.", 400);
    await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(seg[1]).run();
    return json({ ok: true });
  }

  // ----- Kalender -----
  if (seg[0] === "events") {
    if (!seg[1] && method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT e.*, u.name AS created_by_name FROM events e
         LEFT JOIN users u ON u.id = e.created_by ORDER BY e.start_ts`,
      ).all();
      return json(results);
    }
    if (!seg[1] && method === "POST") {
      const b = await req.json<any>();
      if (!b.title || !b.start_ts || !b.end_ts) return err("Titel, Start und Ende erforderlich.");
      const id = uid();
      await env.DB.prepare(
        `INSERT INTO events (id,title,description,start_ts,end_ts,all_day,color,created_by,created_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
      )
        .bind(id, b.title, b.description || "", b.start_ts, b.end_ts, b.all_day ? 1 : 0,
          b.color || me.color, me.id, now())
        .run();
      return json({ id }, 201);
    }
    if (seg[1] && method === "PATCH") {
      const b = await req.json<any>();
      await env.DB.prepare(
        `UPDATE events SET title=?, description=?, start_ts=?, end_ts=?, all_day=?, color=? WHERE id=?`,
      )
        .bind(b.title, b.description || "", b.start_ts, b.end_ts, b.all_day ? 1 : 0,
          b.color || me.color, seg[1])
        .run();
      return json({ ok: true });
    }
    if (seg[1] && method === "DELETE") {
      await env.DB.prepare("DELETE FROM events WHERE id=?").bind(seg[1]).run();
      return json({ ok: true });
    }
  }

  // ----- Notizen -----
  if (seg[0] === "notes") {
    if (!seg[1] && method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT n.*, u.name AS updated_by_name FROM notes n
         LEFT JOIN users u ON u.id = n.updated_by
         ORDER BY n.pinned DESC, n.updated_at DESC`,
      ).all();
      return json(results);
    }
    if (!seg[1] && method === "POST") {
      const b = await req.json<any>();
      const id = uid();
      const t = now();
      await env.DB.prepare(
        `INSERT INTO notes (id,title,body,color,pinned,updated_by,created_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
        .bind(id, b.title || "", b.body || "", b.color || "#fde68a", b.pinned ? 1 : 0, me.id, t, t)
        .run();
      return json({ id }, 201);
    }
    if (seg[1] && method === "PATCH") {
      const b = await req.json<any>();
      await env.DB.prepare(
        `UPDATE notes SET title=?, body=?, color=?, pinned=?, updated_by=?, updated_at=? WHERE id=?`,
      )
        .bind(b.title || "", b.body || "", b.color || "#fde68a", b.pinned ? 1 : 0, me.id, now(), seg[1])
        .run();
      return json({ ok: true });
    }
    if (seg[1] && method === "DELETE") {
      await env.DB.prepare("DELETE FROM notes WHERE id=?").bind(seg[1]).run();
      return json({ ok: true });
    }
  }

  // ----- Aufgaben -----
  if (seg[0] === "tasks") {
    if (!seg[1] && method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT t.*, ua.name AS assigned_name, ua.color AS assigned_color, uc.name AS created_name
         FROM tasks t
         LEFT JOIN users ua ON ua.id = t.assigned_to
         LEFT JOIN users uc ON uc.id = t.created_by
         ORDER BY t.status ASC, COALESCE(t.due_ts, 9e18) ASC, t.created_at DESC`,
      ).all();
      return json(results);
    }
    if (!seg[1] && method === "POST") {
      const b = await req.json<any>();
      if (!b.title) return err("Titel erforderlich.");
      const id = uid();
      await env.DB.prepare(
        `INSERT INTO tasks (id,title,description,status,priority,due_ts,assigned_to,created_by,created_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
      )
        .bind(id, b.title, b.description || "", "open", b.priority || "normal",
          b.due_ts || null, b.assigned_to || null, me.id, now())
        .run();
      return json({ id }, 201);
    }
    if (seg[1] && method === "PATCH") {
      const b = await req.json<any>();
      const sets: string[] = [];
      const vals: unknown[] = [];
      for (const f of ["title", "description", "priority", "assigned_to", "due_ts"]) {
        if (f in b) { sets.push(`${f} = ?`); vals.push(b[f] === "" ? null : b[f]); }
      }
      if ("status" in b) {
        sets.push("status = ?", "done_at = ?");
        vals.push(b.status, b.status === "done" ? now() : null);
      }
      if (!sets.length) return err("Keine Änderungen.");
      vals.push(seg[1]);
      await env.DB.prepare(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`).bind(...vals).run();
      return json({ ok: true });
    }
    if (seg[1] && method === "DELETE") {
      await env.DB.prepare("DELETE FROM tasks WHERE id=?").bind(seg[1]).run();
      return json({ ok: true });
    }
  }

  // ----- Chat -----
  if (seg[0] === "messages") {
    if (!seg[1] && method === "GET") {
      const since = Number(url.searchParams.get("since") || 0);
      const { results } = await env.DB.prepare(
        `SELECT m.id, m.body, m.created_at, m.user_id, u.name AS user_name, u.color AS user_color
         FROM messages m JOIN users u ON u.id = m.user_id
         WHERE m.created_at > ? ORDER BY m.created_at ASC LIMIT 200`,
      )
        .bind(since)
        .all();
      return json(results);
    }
    if (!seg[1] && method === "POST") {
      const b = await req.json<{ body?: string }>();
      if (!b.body || !b.body.trim()) return err("Leere Nachricht.");
      const id = uid();
      await env.DB.prepare("INSERT INTO messages (id,user_id,body,created_at) VALUES (?,?,?,?)")
        .bind(id, me.id, b.body.trim(), now())
        .run();
      return json({ id }, 201);
    }
  }

  return err("Nicht gefunden.", 404);
}
