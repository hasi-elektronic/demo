# Zaunwelt24 – Team-App

Interne Team-App für Zaunwelt24: **gemeinsamer Kalender, Notizbuch, Aufgaben und Chat**.
Gedacht für ein kleines Team (7 Personen), das sich 3 gemeinsame PCs teilt – darum die
schnelle Anmeldung per **Name + PIN** statt E-Mail/Passwort.

## Technik

- **Frontend:** React + Vite + TypeScript + Tailwind (statischer Build in `dist/`)
- **Backend:** ein **Cloudflare Worker** (`worker/index.ts`) bedient `/api/*`
- **Datenbank:** **Cloudflare D1** (SQLite), Schema in `schema.sql`
- **„Echtzeit":** einfaches Polling (Chat alle 3 s, andere Module alle 6–8 s) – für wenige
  Nutzer völlig ausreichend, keine WebSockets/Durable Objects nötig

Der Worker läuft für jede Anfrage zuerst, beantwortet `/api/*` selbst und liefert sonst die
statischen Dateien aus `dist/` aus (SPA-Fallback). Eine URL für App + API.

## Lokale Entwicklung

```bash
npm install

# 1) D1-Datenbank anlegen (einmalig) und ID in wrangler.toml eintragen
npx wrangler d1 create zaunwelt_team
#   -> database_id aus der Ausgabe in wrangler.toml einsetzen

# 2) Schema lokal anwenden
npm run db:local

# 3a) Reines Frontend mit Hot-Reload (proxyt /api an :8787):
npm run dev
#     parallel dazu den Worker lokal:  npx wrangler dev

# 3b) Oder alles zusammen über den Worker (build + wrangler dev):
npm run cf:dev
```

## Deployment (Cloudflare, via GitHub Actions)

Eigene, vom bestehenden `teamraum`-Projekt getrennte Ressourcen:

- **D1-Datenbank:** `zaunwelt-team` (`d6ee6877-c17b-4d4d-83a1-ba550b329221`) – bereits
  angelegt, Schema bereits eingespielt.
- **Worker:** `zaunwelt-team-api` – serviert UI + `/api`.

Der Workflow `.github/workflows/deploy-zaunwelt-team.yml` baut und deployt bei jedem Push
auf `main` (Pfad `zaunwelt-team/**`) bzw. manuell über *Actions → Run workflow*. Dafür
müssen im Repository unter **Settings → Secrets and variables → Actions** gesetzt sein:

| Secret | Inhalt |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | API-Token mit Workers- und D1-Schreibrechten |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account-ID |

Nach dem ersten erfolgreichen Lauf ist die App unter
`https://zaunwelt-team-api.<dein-subdomain>.workers.dev` erreichbar.

### Alternativ: manuell von einem angemeldeten Rechner

```bash
npm run db:remote   # Schema (idempotent) erneut einspielen, falls nötig
npm run deploy      # build + wrangler deploy
```

## Erste Schritte in der App

1. Beim allerersten Aufruf erscheint der **Einrichtungs-Bildschirm**: dort alle
   Teammitglieder mit Name + PIN anlegen.
2. Danach meldet sich jede:r mit **Name auswählen + PIN** an.
3. Über **Team** können später Mitglieder hinzugefügt, umbenannt oder PINs zurückgesetzt
   werden.

## Sicherheit (Kurzfassung)

- PINs werden mit **PBKDF2 (100k Iterationen, SHA-256, Salt pro Nutzer)** gehasht, nie im
  Klartext gespeichert.
- Sitzungen laufen über ein zufälliges Token (im Browser unter `localStorage`).
- Da es eine interne App ist, darf jedes angemeldete Mitglied das Team verwalten. Bei Bedarf
  lässt sich das später auf eine Admin-Rolle einschränken.
