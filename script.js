"use strict";
/* #164 Markdown Notes App Pro - Advanced. Offline, localStorage, own Markdown parser. */
var KEY = "tousi164-notes-v1";

function uid() { return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function $(id) { return document.getElementById(id); }
function msg(t) { $("msg").textContent = t; }
function wordCount(text) {
  var m = String(text || "").trim().match(/\S+/g);
  return m ? m.length : 0;
}

/* ================= Markdown parser (own implementation) =================
   HTML is escaped first, so raw HTML/script in a note can never execute.
   Links only render for http:, https: and mailto: URLs. */
function inlineMd(text) {
  var codes = [];
  var s = esc(text);
  s = s.replace(/`([^`]+)`/g, function (m, c) {
    codes.push("<code>" + c + "</code>");
    return "@@CODE" + (codes.length - 1) + "@@";
  });
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt) {
    return '<span class="md-image">[Image: ' + alt + "]</span>";
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
    if (/^(https?:\/\/|mailto:)/i.test(url)) {
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    }
    return label;
  });
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  s = s.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
  s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  s = s.replace(/@@CODE(\d+)@@/g, function (m, i) { return codes[Number(i)]; });
  return s;
}
function splitRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); });
}
function parseMarkdown(md) {
  var lines = String(md == null ? "" : md).replace(/\r\n?/g, "\n").split("\n");
  var out = [], i = 0;
  function isTableSep(line) { return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.indexOf("-") !== -1 && line.indexOf("|") !== -1; }
  while (i < lines.length) {
    var line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }
    var fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      var buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
      continue;
    }
    var h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { out.push("<h" + h[1].length + ">" + inlineMd(h[2].trim()) + "</h" + h[1].length + ">"); i++; continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
    if (line.indexOf("|") !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      var head = splitRow(line); i += 2;
      var rows = [];
      while (i < lines.length && lines[i].indexOf("|") !== -1 && !/^\s*$/.test(lines[i])) {
        rows.push(splitRow(lines[i])); i++;
      }
      out.push("<table><thead><tr>" + head.map(function (c) { return "<th>" + inlineMd(c) + "</th>"; }).join("") +
        "</tr></thead><tbody>" + rows.map(function (r) {
          return "<tr>" + head.map(function (_, ci) { return "<td>" + inlineMd(r[ci] || "") + "</td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table>");
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      var q = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      out.push("<blockquote>" + parseMarkdown(q.join("\n")) + "</blockquote>");
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      var items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        var m = lines[i].match(/^(\s*)[-*+]\s+(.*)$/);
        var indent = m[1].length >= 2 ? ' class="indent"' : "";
        var task = m[2].match(/^\[( |x|X)\]\s+(.*)$/);
        if (task) {
          items.push('<li class="task"><input type="checkbox" disabled' + (task[1].toLowerCase() === "x" ? " checked" : "") + "> " + inlineMd(task[2]) + "</li>");
        } else {
          items.push("<li" + indent + ">" + inlineMd(m[2]) + "</li>");
        }
        i++;
      }
      out.push("<ul>" + items.join("") + "</ul>");
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      var oitems = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        oitems.push("<li>" + inlineMd(lines[i].replace(/^\s*\d+[.)]\s+/, "")) + "</li>");
        i++;
      }
      out.push("<ol>" + oitems.join("") + "</ol>");
      continue;
    }
    var para = [line.trim()]; i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) &&
           !/^(#{1,6})\s+/.test(lines[i]) && !/^```/.test(lines[i]) &&
           !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i]) &&
           !/^\s*>\s?/.test(lines[i]) && !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])) {
      para.push(lines[i].trim()); i++;
    }
    out.push("<p>" + para.map(inlineMd).join("<br>") + "</p>");
  }
  return out.join("\n");
}

/* ================= data ================= */
function seed() {
  var now = Date.now();
  return {
    folders: ["Personal", "Work", "Ideas"],
    notes: [
      { id: uid(), title: "Welcome to MarkNotes Pro", folder: "Personal", tags: ["guide", "markdown"],
        pinned: true, archived: false, created: now - 86400000 * 2, updated: now - 3600000,
        body: "# Welcome\n\nThis note is **Markdown**. Edit it on the left and watch the *live preview*.\n\n## Things to try\n\n- Create a note with the **+ New note** button\n- Organise with folders and tags\n- Pin important notes, archive old ones\n- Export any note as a `.md` file\n\n> Notes are saved only in this browser (localStorage). No account, no server.\n\n| Feature | Works offline |\n| --- | --- |\n| Editor + preview | Yes |\n| Search | Yes |\n| Export .md | Yes |\n" },
      { id: uid(), title: "Markdown cheat sheet", folder: "Work", tags: ["markdown", "reference"],
        pinned: false, archived: false, created: now - 86400000, updated: now - 7200000,
        body: "## Headings\n\nUse `#` to `######`.\n\n## Text\n\n**Bold**, *italic*, ***both***, ~~strikethrough~~, `inline code`.\n\n## Lists\n\n- Bullet item\n  - Indented item\n- [x] Done task\n- [ ] Pending task\n\n1. First\n2. Second\n\n## Code block\n\n```js\nconst total = price * qty;\n```\n\n## Link\n\n[Example email link](mailto:hello@example.com)\n\n---\n\nThat is a divider above.\n" },
      { id: uid(), title: "Weekly plan", folder: "Personal", tags: ["planning"],
        pinned: false, archived: false, created: now - 3600000 * 5, updated: now - 1800000,
        body: "# Weekly plan\n\n- [ ] Finish client proposal\n- [ ] Gym 4 sessions\n- [x] Book train tickets\n\n## Budget (INR)\n\n| Item | Amount |\n| --- | --- |\n| Groceries | 4500 |\n| Travel | 2000 |\n| Savings | 10000 |\n" }
    ]
  };
}
var state;
try {
  var raw = localStorage.getItem(KEY);
  state = raw ? JSON.parse(raw) : seed();
  if (!state.notes || !state.folders) state = seed();
} catch (e) { state = seed(); }

var currentId = state.notes.length ? state.notes[0].id : null;
var filterMode = "all";       /* all | pinned | archived */
var folderFilter = "";        /* "" = all folders */
var tagFilter = "";

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* keep in memory */ } }
function current() { return state.notes.filter(function (n) { return n.id === currentId; })[0] || null; }
function allTags() {
  var set = {};
  state.notes.forEach(function (n) { (n.tags || []).forEach(function (t) { set[t] = true; }); });
  return Object.keys(set).sort();
}
function visibleNotes() {
  var q = $("searchInput").value.trim().toLowerCase();
  var list = state.notes.filter(function (n) {
    if (filterMode === "pinned" && !n.pinned) return false;
    if (filterMode === "archived" && !n.archived) return false;
    if (filterMode === "all" && n.archived) return false;
    if (folderFilter && n.folder !== folderFilter) return false;
    if (tagFilter && (n.tags || []).indexOf(tagFilter) === -1) return false;
    if (q) {
      var hay = (n.title + " " + n.body + " " + (n.tags || []).join(" ") + " " + n.folder).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
  var mode = $("sortSelect").value;
  list.sort(function (a, b) {
    if (a.pinned !== b.pinned && filterMode !== "archived") return a.pinned ? -1 : 1;
    if (mode === "title") return a.title.localeCompare(b.title);
    if (mode === "created") return b.created - a.created;
    if (mode === "words") return wordCount(b.body) - wordCount(a.body);
    return b.updated - a.updated;
  });
  return list;
}

/* ================= render ================= */
function renderFolders() {
  var counts = {};
  state.notes.forEach(function (n) { if (!n.archived) counts[n.folder] = (counts[n.folder] || 0) + 1; });
  var html = '<div class="folder-item' + (folderFilter === "" ? " active" : "") + '" data-folder="">' +
    "<span>All folders</span><span class=\"count\">" + state.notes.filter(function (n) { return !n.archived; }).length + "</span></div>";
  html += state.folders.map(function (f) {
    return '<div class="folder-item' + (folderFilter === f ? " active" : "") + '" data-folder="' + esc(f) + '">' +
      "<span>" + esc(f) + '</span><span><span class="count">' + (counts[f] || 0) + "</span> " +
      '<button class="folder-del" data-del-folder="' + esc(f) + '" title="Delete folder">Delete</button></span></div>';
  }).join("");
  $("folderList").innerHTML = html;
  Array.prototype.forEach.call(document.querySelectorAll("[data-folder]"), function (el) {
    el.addEventListener("click", function () { folderFilter = el.getAttribute("data-folder"); renderAll(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del-folder]"), function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var f = b.getAttribute("data-del-folder");
      if (b.getAttribute("data-armed") !== "1") { b.setAttribute("data-armed", "1"); b.textContent = "Confirm?"; return; }
      state.folders = state.folders.filter(function (x) { return x !== f; });
      state.notes.forEach(function (n) { if (n.folder === f) n.folder = "Unfiled"; });
      if (folderFilter === f) folderFilter = "";
      save(); renderAll(); msg('Folder "' + f + '" deleted. Its notes moved to Unfiled.');
    });
  });
  var sel = $("noteFolder"), keep = sel.value;
  var opts = state.folders.concat(state.notes.some(function (n) { return n.folder === "Unfiled"; }) ? ["Unfiled"] : []);
  sel.innerHTML = opts.map(function (f) { return "<option>" + esc(f) + "</option>"; }).join("");
  if (keep) sel.value = keep;
}
function renderTags() {
  var tags = allTags();
  $("tagList").innerHTML = tags.length ? tags.map(function (t) {
    return '<button class="tag' + (tagFilter === t ? " active" : "") + '" data-tag="' + esc(t) + '">' + esc(t) + "</button>";
  }).join("") : '<span style="font-size:12px;color:#b8b0a0">No tags yet</span>';
  Array.prototype.forEach.call(document.querySelectorAll("[data-tag]"), function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-tag");
      tagFilter = tagFilter === t ? "" : t;
      renderAll();
    });
  });
}
function excerpt(body) {
  return String(body || "").replace(/[#>*`\-|\[\]()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}
function renderList() {
  var list = visibleNotes();
  $("noteList").innerHTML = list.length ? list.map(function (n) {
    return '<div class="note-item' + (n.id === currentId ? " active" : "") + '" data-note="' + n.id + '">' +
      '<div class="t">' + esc(n.title || "Untitled") +
      (n.pinned ? ' <span class="badge">Pinned</span>' : "") +
      (n.archived ? ' <span class="badge arch">Archived</span>' : "") + "</div>" +
      '<div class="excerpt">' + esc(excerpt(n.body)) + "</div>" +
      '<div class="meta">' + esc(n.folder) + " · " + wordCount(n.body) + " words · " +
      new Date(n.updated).toLocaleDateString("en-IN") + "</div>" +
      ((n.tags || []).length ? '<div class="meta">' + n.tags.map(function (t) { return '<span class="mini-tag">' + esc(t) + "</span>"; }).join("") + "</div>" : "") +
      "</div>";
  }).join("") : '<p class="empty">No notes match. Clear search/filters or create a note.</p>';
  Array.prototype.forEach.call(document.querySelectorAll("[data-note]"), function (el) {
    el.addEventListener("click", function () { syncFromEditor(); currentId = el.getAttribute("data-note"); loadToEditor(); renderAll(); });
  });
  var totalWords = state.notes.reduce(function (s, n) { return s + wordCount(n.body); }, 0);
  $("sideStats").innerHTML = state.notes.length + " notes · " +
    state.notes.filter(function (n) { return n.pinned; }).length + " pinned · " +
    state.notes.filter(function (n) { return n.archived; }).length + " archived<br>" +
    totalWords.toLocaleString("en-IN") + " total words · " + state.folders.length + " folders";
}
function renderPreview() {
  var body = $("noteBody").value;
  $("preview").innerHTML = body.trim() ? parseMarkdown(body) : '<p style="color:#78716c">Preview appears here as you type.</p>';
  var words = wordCount(body), chars = body.length;
  var mins = Math.max(1, Math.round(words / 200));
  var n = current();
  $("statusBar").innerHTML =
    "<span>" + words + " words</span><span>" + chars + " characters</span>" +
    "<span>~" + mins + " min read</span>" +
    (n ? "<span>Created " + new Date(n.created).toLocaleString("en-IN") + "</span>" +
         "<span>Updated " + new Date(n.updated).toLocaleString("en-IN") + "</span>" : "");
}
function loadToEditor() {
  var n = current();
  $("noNote").classList.toggle("hidden", !!n);
  $("noteEditor").classList.toggle("hidden", !n);
  if (!n) return;
  $("noteTitle").value = n.title;
  renderFolders();
  $("noteFolder").value = n.folder;
  $("noteTags").value = (n.tags || []).join(", ");
  $("noteBody").value = n.body;
  $("pinBtn").textContent = n.pinned ? "Unpin" : "Pin";
  $("archiveBtn").textContent = n.archived ? "Unarchive" : "Archive";
  $("deleteBtn").removeAttribute("data-armed"); $("deleteBtn").textContent = "Delete";
  $("saveState").textContent = "Saved locally";
  renderPreview();
}
function syncFromEditor() {
  var n = current(); if (!n) return;
  n.title = $("noteTitle").value;
  n.folder = $("noteFolder").value || "Unfiled";
  n.tags = $("noteTags").value.split(",").map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean);
  n.body = $("noteBody").value;
  n.updated = Date.now();
  save();
  $("saveState").textContent = "Saved locally " + new Date().toLocaleTimeString("en-IN");
}
function renderAll() { renderFolders(); renderTags(); renderList(); }

/* ================= actions ================= */
function createNote(title, body, folder) {
  syncFromEditor();
  var n = { id: uid(), title: title || "Untitled note", body: body || "", folder: folder || (state.folders[0] || "Unfiled"),
            tags: [], pinned: false, archived: false, created: Date.now(), updated: Date.now() };
  state.notes.unshift(n);
  currentId = n.id;
  filterMode = "all"; folderFilter = ""; tagFilter = "";
  Array.prototype.forEach.call(document.querySelectorAll("[data-filter]"), function (b) {
    b.classList.toggle("active", b.getAttribute("data-filter") === "all");
  });
  save(); loadToEditor(); renderAll();
  return n;
}
$("newNoteBtn").addEventListener("click", function () {
  createNote("Untitled note", "# Untitled note\n\nStart writing...\n");
  $("noteTitle").focus(); $("noteTitle").select();
  msg("New note created.");
});
$("addFolderBtn").addEventListener("click", function () {
  var name = $("newFolderInput").value.trim();
  if (!name) { msg("Type a folder name first."); return; }
  if (state.folders.some(function (f) { return f.toLowerCase() === name.toLowerCase(); })) {
    msg('Folder "' + name + '" already exists.'); return;
  }
  state.folders.push(name); $("newFolderInput").value = "";
  save(); renderAll(); loadToEditor();
  msg('Folder "' + name + '" added.');
});
$("pinBtn").addEventListener("click", function () {
  var n = current(); if (!n) return;
  syncFromEditor(); n.pinned = !n.pinned; save(); loadToEditor(); renderAll();
  msg(n.pinned ? "Note pinned." : "Note unpinned.");
});
$("archiveBtn").addEventListener("click", function () {
  var n = current(); if (!n) return;
  syncFromEditor(); n.archived = !n.archived; save(); loadToEditor(); renderAll();
  msg(n.archived ? "Note archived. Find it under the Archived filter." : "Note restored from archive.");
});
$("duplicateBtn").addEventListener("click", function () {
  var n = current(); if (!n) return;
  syncFromEditor();
  var copy = JSON.parse(JSON.stringify(n));
  copy.id = uid(); copy.title = n.title + " (copy)"; copy.created = Date.now(); copy.updated = Date.now();
  state.notes.unshift(copy); currentId = copy.id;
  save(); loadToEditor(); renderAll(); msg("Note duplicated.");
});
$("deleteBtn").addEventListener("click", function () {
  var n = current(); if (!n) return;
  if (this.getAttribute("data-armed") !== "1") { this.setAttribute("data-armed", "1"); this.textContent = "Confirm delete?"; return; }
  state.notes = state.notes.filter(function (x) { return x.id !== n.id; });
  currentId = state.notes.length ? state.notes[0].id : null;
  save(); loadToEditor(); renderAll(); msg("Note deleted.");
});
function exportMarkdown() {
  var n = current(); if (!n) return null;
  syncFromEditor();
  var content = "# " + (n.title || "Untitled") + "\n\n" + n.body;
  try {
    var blob = new Blob([content], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (n.title || "note").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".md";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
    msg("Exported as .md file.");
  } catch (e) {
    msg("Download not available in this browser. Use Copy Markdown instead.");
  }
  return content;
}
$("exportBtn").addEventListener("click", exportMarkdown);
$("copyBtn").addEventListener("click", function () {
  var n = current(); if (!n) return;
  syncFromEditor();
  var text = "# " + n.title + "\n\n" + n.body;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { msg("Markdown copied to clipboard."); },
      function () { msg("Copy failed in this browser. Use Export .md instead."); });
  } else {
    msg("Clipboard not available here. Use Export .md instead.");
  }
});
$("importFile").addEventListener("change", function () {
  var file = this.files && this.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    var text = String(reader.result || "");
    var title = file.name.replace(/\.(md|markdown|txt)$/i, "");
    var h1 = text.match(/^#\s+(.+)$/m);
    if (h1) title = h1[1].trim();
    createNote(title, text);
    msg('Imported "' + file.name + '" as a note.');
  };
  reader.onerror = function () { msg("Could not read that file."); };
  reader.readAsText(file);
  this.value = "";
});

/* toolbar: wrap or insert markdown around selection */
function insertMd(kind) {
  var ta = $("noteBody");
  var start = ta.selectionStart || 0, end = ta.selectionEnd || 0;
  var sel = ta.value.slice(start, end) || "text";
  var before = ta.value.slice(0, start), after = ta.value.slice(end);
  var insert, cursorOffset;
  switch (kind) {
    case "bold": insert = "**" + sel + "**"; cursorOffset = insert.length; break;
    case "italic": insert = "*" + sel + "*"; cursorOffset = insert.length; break;
    case "strike": insert = "~~" + sel + "~~"; cursorOffset = insert.length; break;
    case "code": insert = "`" + sel + "`"; cursorOffset = insert.length; break;
    case "h2": insert = "\n## " + sel + "\n"; cursorOffset = insert.length; break;
    case "ul": insert = "\n- " + sel + "\n- Item\n"; cursorOffset = insert.length; break;
    case "ol": insert = "\n1. " + sel + "\n2. Item\n"; cursorOffset = insert.length; break;
    case "task": insert = "\n- [ ] " + sel + "\n"; cursorOffset = insert.length; break;
    case "quote": insert = "\n> " + sel + "\n"; cursorOffset = insert.length; break;
    case "codeblock": insert = "\n```\n" + sel + "\n```\n"; cursorOffset = insert.length; break;
    case "link": insert = "[" + sel + "](your-link-here)"; cursorOffset = insert.length; break;
    case "table": insert = "\n| Column | Value |\n| --- | --- |\n| " + sel + " |  |\n"; cursorOffset = insert.length; break;
    case "hr": insert = "\n---\n"; cursorOffset = insert.length; break;
    default: return;
  }
  ta.value = before + insert + after;
  ta.focus();
  try { ta.setSelectionRange(start + cursorOffset, start + cursorOffset); } catch (e) { /* jsdom */ }
  syncFromEditor(); renderPreview(); renderList();
}
Array.prototype.forEach.call(document.querySelectorAll("[data-md]"), function (b) {
  b.addEventListener("click", function () { insertMd(b.getAttribute("data-md")); });
});
Array.prototype.forEach.call(document.querySelectorAll("[data-filter]"), function (b) {
  b.addEventListener("click", function () {
    filterMode = b.getAttribute("data-filter");
    Array.prototype.forEach.call(document.querySelectorAll("[data-filter]"), function (x) { x.classList.remove("active"); });
    b.classList.add("active");
    renderAll();
  });
});
Array.prototype.forEach.call(document.querySelectorAll("[data-viewmode]"), function (b) {
  b.addEventListener("click", function () {
    var mode = b.getAttribute("data-viewmode");
    $("panes").className = "panes" + (mode === "split" ? "" : " mode-" + mode);
    Array.prototype.forEach.call(document.querySelectorAll("[data-viewmode]"), function (x) { x.classList.remove("active"); });
    b.classList.add("active");
  });
});
["noteTitle", "noteTags"].forEach(function (id) {
  $(id).addEventListener("input", function () { syncFromEditor(); renderList(); renderTags(); });
});
$("noteFolder").addEventListener("change", function () { syncFromEditor(); renderAll(); });
$("noteBody").addEventListener("input", function () { syncFromEditor(); renderPreview(); renderList(); });
$("searchInput").addEventListener("input", renderList);
$("sortSelect").addEventListener("change", renderList);
document.addEventListener("keydown", function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault(); syncFromEditor(); renderAll(); msg("Note saved locally.");
  }
});

loadToEditor();
renderAll();
save();
window.MD164 = { getState: function () { return state; }, current: current, parseMarkdown: parseMarkdown,
                 createNote: createNote, exportMarkdown: exportMarkdown, wordCount: wordCount, visibleNotes: visibleNotes };
