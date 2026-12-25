// Markdown Notes App Pro - Express backend
// Built by MITHAIGHAR TOUFIQ
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");
const PROJECT = "164-markdown-notes-app-pro";

const SEED = {
  "folders": [
    {
      "id": "seed-folder-1",
      "name": "Personal",
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "seed-folder-2",
      "name": "Work",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "notes": [
    {
      "id": "seed-note-1",
      "title": "Welcome to Markdown Notes",
      "body": "# Welcome\n\nWrite **Markdown** here.",
      "folder": "Personal",
      "tags": [
        "welcome",
        "guide"
      ],
      "pinned": true,
      "archived": false,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "seed-note-2",
      "title": "Meeting notes",
      "body": "## Agenda\n\n- Review progress\n- Plan next steps",
      "folder": "Work",
      "tags": [
        "meeting"
      ],
      "pinned": false,
      "archived": false,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  ]
};

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
    return JSON.parse(JSON.stringify(SEED));
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    for (const key of Object.keys(SEED)) {
      if (!(key in parsed)) parsed[key] = JSON.parse(JSON.stringify(SEED[key]));
    }
    return parsed;
  } catch (err) {
    console.error("data.json is corrupt, reseeding:", err.message);
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
    return JSON.parse(JSON.stringify(SEED));
  }
}

let db = loadData();
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 9); }
function now() { return new Date().toISOString(); }
function isStr(v) { return typeof v === "string" && v.trim().length > 0; }
function isNum(v) { return typeof v === "number" && Number.isFinite(v); }
function bad(res, msg) { return res.status(400).json({ error: msg }); }
function notFound(res, what) { return res.status(404).json({ error: (what || "Resource") + " not found" }); }
function conflict(res, msg) { return res.status(409).json({ error: msg }); }
function tagsOf(v) {
  if (Array.isArray(v)) return [...new Set(v.filter(isStr).map((t) => t.trim().toLowerCase()))];
  if (typeof v === "string") return [...new Set(v.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
  return [];
}

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({ status: "ok", project: PROJECT, uptimeSeconds: Math.round(process.uptime()), timestamp: now() });
});

// ---- Notes ----
app.get("/api/notes", (req, res) => {
  let notes = [...db.notes];
  const { q, tag, folder, pinned, archived } = req.query;
  if (q) { const s = String(q).toLowerCase(); notes = notes.filter((n) => (n.title + " " + n.body + " " + n.tags.join(" ") + " " + n.folder).toLowerCase().includes(s)); }
  if (tag) notes = notes.filter((n) => n.tags.includes(String(tag).toLowerCase()));
  if (folder) notes = notes.filter((n) => n.folder === folder);
  if (pinned !== undefined) notes = notes.filter((n) => n.pinned === (pinned === "true"));
  if (archived !== undefined) notes = notes.filter((n) => n.archived === (archived === "true"));
  notes.sort((a, b) => (b.pinned - a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  res.json({ count: notes.length, notes });
});

app.get("/api/notes/:id", (req, res) => {
  const note = db.notes.find((n) => n.id === req.params.id);
  if (!note) return notFound(res, "Note");
  res.json(note);
});

function validateNote(body, partial) {
  if (!partial || body.title !== undefined) {
    if (!isStr(body.title)) return "title is required and must be a non-empty string";
    if (body.title.trim().length > 200) return "title must be 200 characters or fewer";
  }
  if (body.body !== undefined && typeof body.body !== "string") return "body must be a string";
  if (body.folder !== undefined && typeof body.folder !== "string") return "folder must be a string";
  if (body.pinned !== undefined && typeof body.pinned !== "boolean") return "pinned must be a boolean";
  if (body.archived !== undefined && typeof body.archived !== "boolean") return "archived must be a boolean";
  return null;
}

app.post("/api/notes", (req, res) => {
  const err = validateNote(req.body || {}, false);
  if (err) return bad(res, err);
  const title = req.body.title.trim();
  const folder = isStr(req.body.folder) ? req.body.folder.trim() : "Unfiled";
  if (db.notes.some((n) => n.title.toLowerCase() === title.toLowerCase() && n.folder === folder)) {
    return conflict(res, "A note with this title already exists in folder '" + folder + "'");
  }
  const note = { id: uid(), title, body: req.body.body || "", folder, tags: tagsOf(req.body.tags),
    pinned: !!req.body.pinned, archived: !!req.body.archived, createdAt: now(), updatedAt: now() };
  db.notes.push(note); save();
  res.status(201).json(note);
});

app.put("/api/notes/:id", (req, res) => {
  const note = db.notes.find((n) => n.id === req.params.id);
  if (!note) return notFound(res, "Note");
  const err = validateNote(req.body || {}, true);
  if (err) return bad(res, err);
  const nextTitle = req.body.title !== undefined ? req.body.title.trim() : note.title;
  const nextFolder = req.body.folder !== undefined ? (req.body.folder.trim() || "Unfiled") : note.folder;
  if (db.notes.some((n) => n.id !== note.id && n.title.toLowerCase() === nextTitle.toLowerCase() && n.folder === nextFolder)) {
    return conflict(res, "A note with this title already exists in folder '" + nextFolder + "'");
  }
  if (req.body.title !== undefined) note.title = nextTitle;
  if (req.body.body !== undefined) note.body = req.body.body;
  if (req.body.folder !== undefined) note.folder = nextFolder;
  if (req.body.tags !== undefined) note.tags = tagsOf(req.body.tags);
  if (req.body.pinned !== undefined) note.pinned = req.body.pinned;
  if (req.body.archived !== undefined) note.archived = req.body.archived;
  note.updatedAt = now(); save();
  res.json(note);
});

app.delete("/api/notes/:id", (req, res) => {
  const i = db.notes.findIndex((n) => n.id === req.params.id);
  if (i === -1) return notFound(res, "Note");
  const [removed] = db.notes.splice(i, 1); save();
  res.json({ deleted: true, note: removed });
});

// ---- Folders ----
app.get("/api/folders", (req, res) => res.json({ count: db.folders.length, folders: db.folders }));

app.post("/api/folders", (req, res) => {
  if (!isStr((req.body || {}).name)) return bad(res, "name is required and must be a non-empty string");
  const name = req.body.name.trim();
  if (db.folders.some((f) => f.name.toLowerCase() === name.toLowerCase())) return conflict(res, "Folder '" + name + "' already exists");
  const folder = { id: uid(), name, createdAt: now() };
  db.folders.push(folder); save();
  res.status(201).json(folder);
});

app.delete("/api/folders/:id", (req, res) => {
  const i = db.folders.findIndex((f) => f.id === req.params.id);
  if (i === -1) return notFound(res, "Folder");
  const [removed] = db.folders.splice(i, 1);
  let moved = 0;
  for (const n of db.notes) if (n.folder === removed.name) { n.folder = "Unfiled"; n.updatedAt = now(); moved++; }
  save();
  res.json({ deleted: true, folder: removed, notesMovedToUnfiled: moved });
});

app.get("/api/tags", (req, res) => {
  const counts = {};
  for (const n of db.notes) for (const t of n.tags) counts[t] = (counts[t] || 0) + 1;
  res.json({ tags: Object.entries(counts).map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count) });
});

app.use("/api", (req, res) => notFound(res, "API route"));
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") return bad(res, "Invalid JSON body");
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => console.log(PROJECT + " listening on http://localhost:" + PORT));
