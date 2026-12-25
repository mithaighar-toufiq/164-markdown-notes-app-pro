# Markdown Notes App Pro - Backend

Markdown notes with folders, tags, pinning and archiving, backed by a real REST API.

Built by MITHAIGHAR TOUFIQ

## How to run

```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.
To use a different port: `PORT=4000 npm start` (on Windows cmd: `set PORT=4000 && npm start`).

## How it works

- `server.js` - Express server. Serves the frontend from `public/` and the REST API below.
- `data.json` - JSON file store. It is auto-created with seed data on first run and updated on every write. Delete it to reset to seed data. It is gitignored.
- `public/` - frontend (`index.html`, `style.css`, `script.js`) copied from the original project.
- Errors are JSON: `400` for invalid input, `404` for missing resources, `409` for duplicates/conflicts.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Server health check |
| GET | `/api/notes?q=&tag=&folder=&pinned=&archived=` | List/search notes (pinned first) |
| GET | `/api/notes/:id` | Get one note |
| POST | `/api/notes` | Create note {title, body, folder, tags, pinned, archived} |
| PUT | `/api/notes/:id` | Update note (partial fields allowed) |
| DELETE | `/api/notes/:id` | Delete note |
| GET | `/api/folders` | List folders |
| POST | `/api/folders` | Create folder {name} |
| DELETE | `/api/folders/:id` | Delete folder (its notes move to Unfiled) |
| GET | `/api/tags` | Tag cloud with counts |

Example:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/notes
```

Built by MITHAIGHAR TOUFIQ
