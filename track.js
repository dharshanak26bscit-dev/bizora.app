(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  const STAGES = [
    { key: "submitted", label: "Submitted", desc: "Unique ID generated & logged" },
    { key: "acknowledged", label: "Acknowledged", desc: "Reviewed by administrator" },
    { key: "in_progress", label: "In Progress", desc: "Action team assigned & working" },
    { key: "completed", label: "Completed", desc: "Verified resolved & closed" }
  ];

  let session = loadSession();
  let state = loadState();
  let activeId = null;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function makeCodeFromId(id) {
    let h = 2166136261;
    const s = String(id || "BZ-101");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const suffix = (h >>> 0).toString(36).toUpperCase().slice(0, 4).padStart(4, "0");
    const num = String(id).replace(/\D/g, "") || "100";
    return `TRK-2026-${num}-${suffix}`;
  }

  function stageIndexFor(req) {
    if (req.status === "Completed") return 3;
    if (req.status === "In Progress") return 2;
    if (req.adminResponded) return 1;
    return 0;
  }

  function ensureTrackingFields(requests) {
    requests.forEach((r) => {
      if (!r.trackingCode) r.trackingCode = makeCodeFromId(r.id);
      if (!Array.isArray(r.timeline) || !r.timeline.length) {
        const idx = stageIndexFor(r);
        r.timeline = [
          { stage: "Submitted", note: `Request #${r.id} logged by ${r.reporter || "Resident"} at ${r.location}.`, time: r.date || "2026-12-31" }
        ];
        if (idx >= 1) {
          r.timeline.push({ stage: "Acknowledged", note: "Administrator reviewed and prioritized the ticket.", time: r.date || "2026-12-31" });
        }
        if (idx >= 2) {
          r.timeline.push({ stage: "In Progress", note: "Assigned to maintenance/community team for resolution.", time: r.date || "2026-12-31" });
        }
        if (idx >= 3) {
          r.timeline.push({ stage: "Completed", note: `Resolved by ${r.resolvedBy || "Community Team"}.`, time: r.date || "2026-12-31" });
        }
      }
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests) && parsed.requests.length) {
          ensureTrackingFields(parsed.requests);
          return parsed;
        }
      }
    } catch (_) {}
    const fallback = {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", description: "LED lamp flickers continuously after 7 PM near the pedestrian entry." },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", description: "Booster pump inspection assigned to technician Ravi." },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", date: "2026-12-29", resolvedBy: "Security Team", description: "Emergency buzzer tested and connected to guard desk." }
      ],
      notifications: [],
      notifUnread: false
    };
    ensureTrackingFields(fallback.requests);
    return fallback;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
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

  function statusClass(s) {
    if (s === "Completed") return "completed";
    if (s === "In Progress") return "progress";
    return "pending";
  }

  function advanceStage(reqId) {
    if (!isAdmin()) {
      toast("Only administrators can advance request progress.");
      return;
    }
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    const idx = stageIndexFor(req);
    const timeStr = new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

    if (idx === 0) {
      req.adminResponded = true;
      req.timeline.push({ stage: "Acknowledged", note: "Acknowledged by administrator.", time: timeStr });
      toast(`#${req.id} moved to Acknowledged`);
    } else if (idx === 1) {
      req.status = "In Progress";
      req.timeline.push({ stage: "In Progress", note: "Assigned to action team for resolution.", time: timeStr });
      toast(`#${req.id} moved to In Progress`);
    } else if (idx === 2) {
      req.status = "Completed";
      req.resolvedBy = session ? session.name : "Community Admin";
      req.timeline.push({ stage: "Completed", note: `Marked completed by ${req.resolvedBy}.`, time: timeStr });
      toast(`#${req.id} marked Completed!`);
    } else {
      req.status = "Pending";
      req.adminResponded = false;
      req.timeline.push({ stage: "Reopened", note: "Reopened for further review.", time: timeStr });
      toast(`#${req.id} reopened`);
    }

    saveState();
    render();
  }

  function renderQuickIds() {
    const container = document.getElementById("quickIds");
    container.innerHTML = state.requests.slice(0, 7).map((r) =>
      `<button type="button" class="qid-pill${r.id === activeId ? " active" : ""}" data-pick="${esc(r.id)}">#${esc(r.id)}</button>`
    ).join("");
  }

  function renderTracker() {
    const card = document.getElementById("trackerCard");
    const req = state.requests.find((r) => r.id === activeId);
    if (!req) {
      card.innerHTML = `<div class="empty-state">No request found for that ID. Try selecting a pill above (e.g., <strong>#BZ-101</strong>).</div>`;
      return;
    }

    const idx = stageIndexFor(req);
    const pct = (idx / (STAGES.length - 1)) * 76; // spans 12%..88% -> max width 76%
    const progressPct = Math.round(((idx + 1) / STAGES.length) * 100);
    const nextLabel = idx === 0 ? "Mark Acknowledged →" : idx === 1 ? "Start Work →" : idx === 2 ? "Mark Completed ✓" : "Reopen Request";

    const stepsHtml = STAGES.map((st, i) => {
      const cls = i < idx ? "done" : i === idx ? "active" : "";
      const marker = i < idx ? "✓" : String(i + 1);
      return `
        <div class="step ${cls}">
          <div class="step-circle">${marker}</div>
          <div>
            <strong>${st.label}</strong>
            <small>${st.desc}</small>
          </div>
        </div>
      `;
    }).join("");

    const tlHtml = [...req.timeline].reverse().map((entry) => `
      <div class="tl-item">
        <strong>${esc(entry.stage)}</strong>
        <p>${esc(entry.note)}</p>
        <small>${esc(entry.time)}</small>
      </div>
    `).join("");

    const photosHtml = Array.isArray(req.photos) && req.photos.length
      ? `<div class="photo-strip">${req.photos.map((p) => `<img src="${p}" alt="Attached request photo">`).join("")}</div>`
      : "";

    card.innerHTML = `
      <div class="tracker-top">
        <div>
          <div class="id-strip">
            <span class="id-badge">ID: #${esc(req.id)}</span>
            <span class="code-badge">${esc(req.trackingCode)}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-copy="${esc(req.trackingCode)}">Copy Code</button>
          </div>
          <h2 class="tracker-title">${esc(req.title)}</h2>
          <div class="tracker-meta">
            <span class="badge badge-${statusClass(req.status)}">${esc(req.status)} (${progressPct}%)</span>
            <span class="badge badge-${req.priority.toLowerCase()}">${esc(req.priority)} Priority</span>
            <span>${esc(req.category)} &bull; ${esc(req.location)}</span>
          </div>
        </div>
        <div class="tracker-actions">
          ${isAdmin() ? `<button type="button" class="btn btn-primary btn-sm" data-advance="${esc(req.id)}">${nextLabel}</button>` : ""}
          <a href="edit-request.html?id=${encodeURIComponent(req.id)}" class="btn btn-ghost btn-sm">Edit / Add Info</a>
          <a href="messages.html" class="btn btn-ghost btn-sm">Message Team</a>
        </div>
      </div>

      <div class="stepper" role="list" aria-label="Request progress stages">
        <div class="stepper-progress" style="width:${pct}%"></div>
        ${stepsHtml}
      </div>

      <div class="detail-split">
        <div>
          <h3>Activity Timeline</h3>
          <div class="timeline">${tlHtml}</div>
        </div>
        <div>
          <h3>Request Summary</h3>
          <div class="info-box">
            <div class="info-row"><span>Unique ID</span><strong>#${esc(req.id)}</strong></div>
            <div class="info-row"><span>Tracking Code</span><strong>${esc(req.trackingCode)}</strong></div>
            <div class="info-row"><span>Submitted On</span><strong>${esc(req.date)}</strong></div>
            <div class="info-row"><span>Reported By</span><strong>${esc(req.reporter)}</strong></div>
            <div class="info-row"><span>Location</span><strong>${esc(req.location)}</strong></div>
            <div class="info-row"><span>Supporters</span><strong>${(req.supporters || []).length} neighbor(s)</strong></div>
            ${req.description ? `<p style="margin:6px 0 0;color:#475569;line-height:1.45">${esc(req.description)}</p>` : ""}
            ${photosHtml}
          </div>
        </div>
      </div>
    `;
  }

  function renderMiniGrid() {
    const grid = document.getElementById("miniGrid");
    grid.innerHTML = state.requests.map((r) => {
      const idx = stageIndexFor(r);
      const pct = Math.round(((idx + 1) / STAGES.length) * 100);
      return `
        <button type="button" class="mini-card${r.id === activeId ? " selected" : ""}" data-pick="${esc(r.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:0.74rem;font-weight:800;color:#1458B8">#${esc(r.id)}</span>
            <span class="badge badge-${statusClass(r.status)}">${esc(r.status)}</span>
          </div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.trackingCode)} &bull; ${pct}% complete</small>
          <div class="mini-bar"><span style="width:${pct}%"></span></div>
        </button>
      `;
    }).join("");
  }

  function render() {
    renderQuickIds();
    renderTracker();
    renderMiniGrid();
  }

  function lookup(query) {
    const q = String(query || "").trim().toLowerCase().replace(/^#/, "");
    if (!q) return;
    const found = state.requests.find((r) =>
      r.id.toLowerCase() === q ||
      String(r.trackingCode || "").toLowerCase() === q ||
      r.id.toLowerCase().includes(q) ||
      String(r.trackingCode || "").toLowerCase().includes(q)
    );
    if (found) {
      activeId = found.id;
      render();
      toast(`Loaded progress for #${found.id}`);
    } else {
      activeId = null;
      render();
      toast(`No ticket matched "${query}"`);
    }
  }

  // Role badge
  const pill = document.getElementById("rolePill");
  if (session) {
    pill.textContent = `${session.name} (${session.role === "administrator" ? "Admin" : "Resident"})`;
    pill.classList.toggle("admin", session.role === "administrator");
  } else {
    pill.textContent = "Sign In";
  }

  // Listeners
  document.getElementById("lookupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    lookup(document.getElementById("lookupInput").value);
  });

  document.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      activeId = pick.dataset.pick;
      document.getElementById("lookupInput").value = activeId;
      render();
      document.getElementById("trackerCard").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const code = copy.dataset.copy;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      toast(`Copied tracking code ${code}`);
      return;
    }
    const adv = e.target.closest("[data-advance]");
    if (adv) {
      advanceStage(adv.dataset.advance);
    }
  });

  // Initial selection from URL ?id=BZ-101 or first ticket
  const params = new URLSearchParams(window.location.search);
  const urlId = params.get("id");
  saveState();
  if (urlId) {
    document.getElementById("lookupInput").value = urlId;
    lookup(urlId);
  } else {
    activeId = state.requests[0]?.id || null;
    render();
  }
})();
