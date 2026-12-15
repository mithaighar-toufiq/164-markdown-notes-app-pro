# #164 Markdown Notes App Pro — Advanced

Project #164 of the 280-project plan (Advanced 48, #153–200).

Built by MITHAIGHAR TOUFIQ

## What it is

An offline Markdown notes app with a split editor / live preview, folders, tags,
pinning, archiving, search and `.md` export/import. The Markdown renderer is
hand-written for this project — no library, no CDN.

## Features

- **Own Markdown parser** — headings (h1–h6), bold, italic, bold+italic,
  strikethrough, inline code, fenced code blocks, bullet/numbered/task lists
  (with indented items), blockquotes, horizontal rules, links and tables.
- **Safe rendering** — HTML in a note is escaped before parsing, so raw
  HTML/script can never run; links only render for `http:`, `https:` and
  `mailto:` URLs; images render as labelled placeholders (no external loads).
- **Split view** — editor and preview side by side, with Editor-only and
  Preview-only modes; preview updates live as you type.
- **Formatting toolbar** — bold, italic, strikethrough, heading, lists, task,
  quote, code, code block, link, table and divider insert around the selection.
- **Organisation** — folders (add/delete; notes move to Unfiled), comma-separated
  tags with a clickable tag cloud, pin, archive, duplicate, delete (two-step
  confirm).
- **Find notes** — full-text search across title/body/tags/folder, filters
  (All / Pinned / Archived, folder, tag), sorting by updated / created / title /
  word count; pinned notes stay on top.
- **Stats** — word count, character count, estimated reading time, created and
  updated timestamps, library totals in the sidebar.
- **Portability** — export a note as a `.md` file, copy Markdown to clipboard,
  import `.md` / `.markdown` / `.txt` files (title taken from the first `#`
  heading when present). Ctrl/Cmd+S saves.
- **Persistence** — autosaved to `localStorage` on every keystroke.

## Honest limits

- Notes live only in this browser on this device — no account, no cloud sync,
  no sharing. Export `.md` files to back up or move notes.
- The parser covers the common Markdown subset listed above; it is not a full
  CommonMark implementation (for example, deeply nested lists and reference-style
  links are not supported, and remote images are shown as placeholders to keep
  the app fully offline).

## Run

Open `index.html` directly in a browser (works from `file://`). No build step,
no internet, no external assets.

Files: `index.html`, `style.css`, `script.js`, `README.md`.
