(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  let session = loadSession();
  let state = loadState();
  let phaseFilter = "all";
  let activeEventId = null;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests) && parsed.requests.length) return parsed;
      }
    } catch (_) {}
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31" },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", assignedTo: "Meera Nair", adminResponded: true },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", date: "2026-12-29", resolvedBy: "Security Team", adminResponded: true }
      ]
    };
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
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

  function derivePhases(r) {
    const tl = Array.isArray(r.timeline) ? r.timeline : [];
    const findStage = (rx) => tl.find((e) => rx.test(String(e.stage || "")));

    const subEntry = findStage(/submit/i);
    const revEntry = findStage(/review|acknowledge/i);
    const resEntry = findStage(/response|progress|assign|dispatch/i);
    const comEntry = findStage(/complet|resolv/i);

    const hasReview = Boolean(revEntry || r.adminResponded || r.adminNote || r.assignedTo || r.status !== "Pending");
    const hasResponse = Boolean(resEntry || r.assignedTeam || r.teamNote || r.status === "In Progress" || r.status === "Completed");
    const hasCompletion = Boolean(comEntry || r.status === "Completed");

    return {
      submission: {
        done: true,
        actor: r.reporter || "Resident",
        note: subEntry?.note || `Submitted under ${r.category} at ${r.location}.`,
        time: subEntry?.time || r.date || "Recorded"
      },
      review: {
        done: hasReview,
        actor: r.assignedTo || (hasReview ? "Administrator" : ""),
        note: revEntry?.note || r.adminNote || (hasReview ? `Triaged as ${r.priority} priority.` : "Waiting for administrator review."),
        time: revEntry?.time || (hasReview ? r.date : "Pending")
      },
      response: {
        done: hasResponse,
        actor: r.assignedTeam || r.assignedTo || (hasResponse ? "Action Team" : ""),
        note: resEntry?.note || r.teamNote || (hasResponse ? `Work underway (${r.assignedTeam || "team assigned"}).` : "No response dispatched yet."),
        time: resEntry?.time || (hasResponse ? r.date : "Pending")
      },
      completion: {
        done: hasCompletion,
        actor: r.resolvedBy || r.assignedTeam || (hasCompletion ? "Administrator" : ""),
        note: comEntry?.note || (hasCompletion ? "Issue resolved and verified closed." : "Completion pending."),
        time: comEntry?.time || (hasCompletion ? r.date : "Open")
      },
      rawLog: tl
    };
  }

  function render() {
    const allWithPhases = state.requests.map((r) => ({ r, p: derivePhases(r) }));

    document.getElementById("kpiSubmitted").textContent = allWithPhases.length;
    document.getElementById("kpiReviewed").textContent = allWithPhases.filter((x) => x.p.review.done).length;
    document.getElementById("kpiResponded").textContent = allWithPhases.filter((x) => x.p.response.done).length;
    document.getElementById("kpiCompleted").textContent = allWithPhases.filter((x) => x.p.completion.done).length;

    const q = document.getElementById("tlSearch").value.trim().toLowerCase();
    const list = allWithPhases.filter(({ r, p }) => {
      if (phaseFilter === "submission" && p.review.done) return false;
      if (phaseFilter === "review" && (!p.review.done || p.completion.done)) return false;
      if (phaseFilter === "response" && (!p.response.done || p.completion.done)) return false;
      if (phaseFilter === "completion" && !p.completion.done) return false;
      if (q) {
        const hay = [
          r.id, r.title, r.category, r.location, r.reporter, r.assignedTeam, r.assignedTo,
          p.submission.note, p.review.note, p.response.note, p.completion.note
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const container = document.getElementById("timelineCards");
    if (!list.length) {
      container.innerHTML = `<div class="empty-box">No request history entries match your filter.</div>`;
      return;
    }

    container.innerHTML = list.map(({ r, p }) => {
      const box = (key, title, data) => `
        <div class="phase-box p-${key} ${data.done ? "done" : "waiting"}">
          <div class="phase-label">
            <span>${title}</span>
            <span class="phase-check">${data.done ? "✓" : "○"}</span>
          </div>
          <strong>${data.done ? esc(data.actor || "Updated") : "Awaiting"}</strong>
          <p>${esc(data.note)}</p>
          <small>${esc(data.time)}</small>
        </div>
      `;

      const extraLogHtml = p.rawLog.length
        ? `<div class="extra-log">${p.rawLog.map((ev) => `
            <div class="log-row">
              <strong>${esc(ev.stage)}</strong>
              <span>${esc(ev.note)}</span>
              <span style="margin-left:auto">${esc(ev.time)}</span>
            </div>
          `).join("")}</div>`
        : "";

      return `
        <article class="req-tl-card">
          <div class="req-tl-head">
            <div>
              <div class="meta-line">
                <span class="ticket-id">#${esc(r.id)}</span>
                <span class="badge badge-cat">${esc(r.category)}</span>
                <span class="badge badge-${statusClass(r.status)}">${esc(r.status)}</span>
                ${r.trackingCode ? `<span style="font-family:monospace;font-size:0.74rem;color:#475569">${esc(r.trackingCode)}</span>` : ""}
              </div>
              <h2>${esc(r.title)}</h2>
              <div class="meta-line">
                <span>${esc(r.location)}</span>
                <span>&bull; Reporter: ${esc(r.reporter)}</span>
                ${r.assignedTeam ? `<span>&bull; Team: ${esc(r.assignedTeam)}</span>` : ""}
              </div>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              ${isAdmin() ? `<button type="button" class="btn btn-outline btn-sm" data-log-ev="${esc(r.id)}">+ Log Event</button>` : ""}
              <a href="track.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Open Tracker &rarr;</a>
            </div>
          </div>

          <div class="phase-track">
            ${box("submission", "1. Submission", p.submission)}
            ${box("review", "2. Review", p.review)}
            ${box("response", "3. Response", p.response)}
            ${box("completion", "4. Completion", p.completion)}
          </div>

          ${extraLogHtml}
        </article>
      `;
    }).join("");
  }

  function exportHistoryCSV() {
    const header = ["ID", "Title", "Status", "Submitted", "Reviewed", "Responded", "Completed", "EventsCount"];
    const lines = [
      header.join(","),
      ...state.requests.map((r) => {
        const p = derivePhases(r);
        return [
          r.id, r.title, r.status,
          p.submission.time,
          p.review.done ? p.review.time : "Pending",
          p.response.done ? p.response.time : "Pending",
          p.completion.done ? p.completion.time : "Open",
          p.rawLog.length
        ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",");
      })
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bizora-request-history.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Exported bizora-request-history.csv");
  }

  document.getElementById("tlSearch").addEventListener("input", render);

  document.getElementById("phaseFilters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-phase]");
    if (!chip) return;
    phaseFilter = chip.dataset.phase;
    document.querySelectorAll("[data-phase]").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-log-ev]");
    if (btn) {
      activeEventId = btn.dataset.logEv;
      document.getElementById("evTicketId").textContent = `#${activeEventId}`;
      document.getElementById("evActor").value = session ? session.name : "Community Admin";
      document.getElementById("eventModal").hidden = false;
    }
  });

  document.getElementById("closeEvBtn").addEventListener("click", () => { document.getElementById("eventModal").hidden = true; });
  document.getElementById("cancelEvBtn").addEventListener("click", () => { document.getElementById("eventModal").hidden = true; });
  document.getElementById("eventModal").addEventListener("click", (e) => {
    if (e.target.id === "eventModal") document.getElementById("eventModal").hidden = true;
  });

  document.getElementById("eventForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeEventId) return;
    const req = state.requests.find((r) => r.id === activeEventId);
    if (!req) return;
    const phase = document.getElementById("evPhase").value;
    const actor = document.getElementById("evActor").value.trim();
    const note = document.getElementById("evNote").value.trim();
    const timeStr = new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

    if (!Array.isArray(req.timeline)) req.timeline = [];
    req.timeline.push({ stage: phase, note: `${note} (by ${actor})`, time: timeStr });

    if (phase === "Review") req.adminResponded = true;
    if (phase === "Response") {
      req.adminResponded = true;
      if (req.status === "Pending") req.status = "In Progress";
    }
    if (phase === "Completion") {
      req.adminResponded = true;
      req.status = "Completed";
      req.resolvedBy = actor;
    }

    saveState();
    e.target.reset();
    document.getElementById("eventModal").hidden = true;
    render();
    toast(`Logged ${phase} event for #${req.id}`);
  });

  document.getElementById("exportHistoryBtn").addEventListener("click", exportHistoryCSV);

  render();
})();
