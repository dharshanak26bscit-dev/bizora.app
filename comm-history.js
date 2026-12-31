(() => {
  const STATE_KEY = "bizora_dashboard_state_v1";
  const MSG_KEY = "bizora_messages_v1";
  const SESSION_KEY = "bizora_session_v1";

  let session = loadJson(SESSION_KEY, null, true);
  let state = loadState();
  let threads = loadJson(MSG_KEY, []);
  let activeId = state.requests[0]?.id || null;
  let typeFilter = "all";

  function loadJson(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function loadState() {
    const parsed = loadJson(STATE_KEY, null);
    if (parsed && Array.isArray(parsed.requests) && parsed.requests.length) return parsed;
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", commLog: [{ type: "admin", channel: "Admin Portal", author: "Dharshana K.", text: "Acknowledged ticket and requested electrician inspection for Gate 1.", time: "2026-12-31 09:24" }] },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", assignedTeam: "Electrical & Maintenance", teamNote: "Check booster pump pressure valve.", adminNote: "Resident confirmed temporary relief after valve reset." }
      ]
    };
  }

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.getElementById("toastWrap").appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function gatherEntries(req) {
    const entries = [];

    // 1. Direct admin commLog
    (req.commLog || []).forEach((e) => entries.push(e));

    // 2. Synced Message Hub threads linked to this ticket
    (threads || []).filter((t) => String(t.ticketId || "").toUpperCase() === req.id.toUpperCase()).forEach((t) => {
      (t.messages || []).forEach((m) => {
        entries.push({
          type: m.role === "administrator" ? "admin" : "resident",
          channel: `Message Hub (${t.name})`,
          author: m.sender || "User",
          text: m.text || "Photo shared",
          time: m.time || req.date
        });
      });
    });

    // 3. Resident/Admin comments
    (req.comments || []).forEach((c) => {
      entries.push({
        type: c.role === "administrator" ? "admin" : "resident",
        channel: "Community Comments",
        author: c.author || "Resident",
        text: c.text || "",
        time: c.time || req.date
      });
    });

    // 4. Admin Review Note & Team Dispatch Note
    if (req.adminNote) {
      entries.push({
        type: "internal",
        channel: "Admin Console",
        author: req.assignedTo || "Administrator",
        text: req.adminNote,
        time: req.date || "Recorded"
      });
    }
    if (req.teamNote) {
      entries.push({
        type: "dispatch",
        channel: "Teams & Dispatch",
        author: req.assignedTeam || "Dispatch Team",
        text: req.teamNote,
        time: req.date || "Recorded"
      });
    }

    return entries;
  }

  function typeLabel(t) {
    if (t === "resident") return { label: "Resident Reply", cls: "b-resident" };
    if (t === "internal") return { label: "Internal Note", cls: "b-internal" };
    if (t === "dispatch") return { label: "Team Dispatch", cls: "b-dispatch" };
    return { label: "Admin Response", cls: "b-admin" };
  }

  function renderList() {
    const q = document.getElementById("reqSearch").value.trim().toLowerCase();
    const list = state.requests.filter((r) => {
      if (!q) return true;
      const entriesText = gatherEntries(r).map((e) => `${e.author} ${e.text}`).join(" ");
      return `${r.id} ${r.title} ${r.location} ${entriesText}`.toLowerCase().includes(q);
    });

    const el = document.getElementById("reqList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-box">No matching requests found.</div>`;
      return;
    }

    el.innerHTML = list.map((r) => {
      const cnt = gatherEntries(r).length;
      return `
        <button type="button" class="req-item${r.id === activeId ? " active" : ""}" data-req-id="${esc(r.id)}">
          <div class="req-item-top">
            <span class="ticket-id">#${esc(r.id)}</span>
            <span class="cnt-pill">${cnt} log${cnt === 1 ? "" : "s"}</span>
          </div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.status)} &bull; ${esc(r.location)}</small>
        </button>
      `;
    }).join("");
  }

  function renderLog() {
    const req = state.requests.find((r) => r.id === activeId) || state.requests[0];
    if (!req) return;
    activeId = req.id;

    document.getElementById("logHead").innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:8px">
          <button type="button" class="btn btn-ghost btn-sm back-btn" id="backListBtn">&larr; List</button>
          <span class="ticket-id">#${esc(req.id)}</span>
          <span class="badge b-channel">${esc(req.status)}</span>
        </div>
        <h2>${esc(req.title)}</h2>
        <div class="head-meta">Reporter: ${esc(req.reporter)} &bull; ${esc(req.location)} ${req.assignedTeam ? `&bull; Team: ${esc(req.assignedTeam)}` : ""}</div>
      </div>
      <a href="track.html?id=${encodeURIComponent(req.id)}" class="btn btn-ghost btn-sm">Track Ticket &rarr;</a>
    `;

    let entries = gatherEntries(req);
    if (typeFilter !== "all") entries = entries.filter((e) => e.type === typeFilter);

    const stream = document.getElementById("logStream");
    stream.innerHTML = entries.length
      ? entries.map((e) => {
          const meta = typeLabel(e.type);
          return `
            <article class="entry-card t-${esc(e.type)}">
              <div class="entry-head">
                <strong>${esc(e.author)}</strong>
                <span class="badge ${meta.cls}">${meta.label}</span>
                <span class="badge b-channel">${esc(e.channel || "Portal")}</span>
                <span class="entry-time">${esc(e.time || "")}</span>
              </div>
              <p class="entry-text">${esc(e.text)}</p>
            </article>
          `;
        }).join("")
      : `<div class="empty-box">No archived communication entries for this filter yet. Add the first response below.</div>`;
    stream.scrollTop = stream.scrollHeight;
  }

  function exportTranscript() {
    const req = state.requests.find((r) => r.id === activeId);
    if (!req) return;
    const entries = gatherEntries(req);
    const lines = [
      `BIZORA Communication History Transcript`,
      `Request: #${req.id} - ${req.title}`,
      `Location: ${req.location} | Status: ${req.status} | Reporter: ${req.reporter}`,
      `Exported: ${new Date().toLocaleString()}`,
      `------------------------------------------------------------`,
      ...entries.map((e) => `[${e.time || "N/A"}] (${e.channel || "Portal"} / ${e.type.toUpperCase()}) ${e.author}: ${e.text}`)
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bizora-comm-history-${req.id}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(`Exported bizora-comm-history-${req.id}.txt`);
  }

  if (session) document.getElementById("logAuthor").value = session.name;

  document.getElementById("reqSearch").addEventListener("input", renderList);

  document.getElementById("channelFilters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-type]");
    if (!chip) return;
    typeFilter = chip.dataset.type;
    document.querySelectorAll("[data-type]").forEach((c) => c.classList.toggle("active", c === chip));
    renderLog();
  });

  document.addEventListener("click", (e) => {
    const item = e.target.closest("[data-req-id]");
    if (item) {
      activeId = item.dataset.reqId;
      document.getElementById("chShell").classList.add("log-open");
      renderList();
      renderLog();
    }
    if (e.target.id === "backListBtn") {
      document.getElementById("chShell").classList.remove("log-open");
    }
  });

  document.getElementById("logForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const req = state.requests.find((r) => r.id === activeId);
    if (!req) return;
    const text = document.getElementById("logText").value.trim();
    if (!text) return;
    if (!Array.isArray(req.commLog)) req.commLog = [];
    req.commLog.push({
      type: document.getElementById("logType").value,
      channel: document.getElementById("logChannel").value,
      author: document.getElementById("logAuthor").value.trim() || "Administrator",
      text,
      time: new Date().toLocaleString([], { dateStyle: "short", timeStyle: "short" })
    });
    saveState();
    document.getElementById("logText").value = "";
    renderList();
    renderLog();
    toast(`Saved entry to #${req.id} communication history`);
  });

  document.getElementById("exportTranscriptBtn").addEventListener("click", exportTranscript);

  renderList();
  renderLog();
})();
