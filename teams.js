(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const TEAMS_KEY = "bizora_teams_v1";

  const DEFAULT_TEAMS = [
    { id: "TM-ROAD", name: "Road & Infrastructure Crew", code: "RI", lead: "Karthik Raj", category: "Road Access", slaHours: 12, members: 6, contact: "ext. 104" },
    { id: "TM-PED", name: "Pedestrian Safety Team", code: "PS", lead: "Priya Menon", category: "Pedestrian Paths", slaHours: 16, members: 4, contact: "ext. 108" },
    { id: "TM-FAC", name: "Public Facilities Team", code: "PF", lead: "Anitha S.", category: "Public Facilities", slaHours: 12, members: 5, contact: "ext. 112" },
    { id: "TM-TRN", name: "Transportation & Mobility Unit", code: "TM", lead: "Vikram Iyer", category: "Transportation", slaHours: 24, members: 4, contact: "ext. 116" },
    { id: "TM-MNT", name: "Electrical & Maintenance", code: "EM", lead: "Arun Prasad", category: "Maintenance", slaHours: 8, members: 7, contact: "ext. 101" },
    { id: "TM-SEC", name: "Security & Patrol Desk", code: "SP", lead: "Suresh Babu", category: "Security", slaHours: 4, members: 8, contact: "ext. 100" }
  ];

  const CATEGORY_TO_TEAM = {
    "Road Access": "Road & Infrastructure Crew",
    "Pedestrian Paths": "Pedestrian Safety Team",
    "Public Facilities": "Public Facilities Team",
    "Transportation": "Transportation & Mobility Unit",
    "Maintenance": "Electrical & Maintenance",
    "Utilities": "Electrical & Maintenance",
    "Security": "Security & Patrol Desk",
    "Parking": "Security & Patrol Desk",
    "Cleanliness": "Public Facilities Team",
    "Community": "Public Facilities Team"
  };

  let session = loadSession();
  let teams = loadTeams();
  let state = loadState();
  let qFilter = "all";
  let selectedTeam = null;
  let activeNoteId = null;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function loadTeams() {
    try {
      const raw = localStorage.getItem(TEAMS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    try { localStorage.setItem(TEAMS_KEY, JSON.stringify(DEFAULT_TEAMS)); } catch (_) {}
    return structuredClone(DEFAULT_TEAMS);
  }

  function saveTeams() {
    try { localStorage.setItem(TEAMS_KEY, JSON.stringify(teams)); } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) return parsed;
      }
    } catch (_) {}
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31" },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-30" },
        { id: "BZ-111", title: "Patch Pothole Near West Gate Road", category: "Road Access", priority: "High", status: "Pending", location: "Main Driveway", reporter: "Vikram Iyer", date: "2026-12-31" },
        { id: "BZ-112", title: "Repair Footpath Tiles", category: "Pedestrian Paths", priority: "Medium", status: "In Progress", location: "Central Park Trail", reporter: "Priya Menon", date: "2026-12-30", assignedTeam: "Pedestrian Safety Team" }
      ],
      notifications: [],
      notifUnread: false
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
    setTimeout(() => el.remove(), 3200);
  }

  function suggestTeamFor(category) {
    const matched = teams.find((t) => t.category === category);
    if (matched) return matched.name;
    return CATEGORY_TO_TEAM[category] || teams[0]?.name || "Public Facilities Team";
  }

  function statusClass(s) {
    if (s === "Completed") return "completed";
    if (s === "In Progress") return "progress";
    return "pending";
  }

  function teamOptionsHtml(val) {
    return `<option value="">Unassigned</option>` + teams.map((t) =>
      `<option value="${esc(t.name)}"${val === t.name ? " selected" : ""}>${esc(t.name)}</option>`
    ).join("");
  }

  function assignTeam(req, teamName, noteText) {
    req.assignedTeam = teamName;
    if (teamName) {
      req.adminResponded = true;
      if (req.status === "Pending") req.status = "In Progress";
    }
    if (noteText !== undefined) req.teamNote = noteText;

    if (!Array.isArray(req.timeline)) req.timeline = [];
    req.timeline.push({
      stage: teamName ? "Team Assigned" : "Team Unassigned",
      note: teamName
        ? `Dispatched to ${teamName}${noteText ? ` — "${noteText}"` : ""}.`
        : "Removed team assignment.",
      time: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
    });

    if (teamName) {
      if (!Array.isArray(state.notifications)) state.notifications = [];
      state.notifications.unshift({
        title: `#${req.id} dispatched to ${teamName}`,
        time: "Just now",
        type: "status",
        unread: true
      });
      state.notifUnread = true;
    }
  }

  function render() {
    // Team cards
    document.getElementById("teamsGrid").innerHTML = teams.map((t) => {
      const assigned = state.requests.filter((r) => r.assignedTeam === t.name);
      const open = assigned.filter((r) => r.status !== "Completed").length;
      const done = assigned.filter((r) => r.status === "Completed").length;
      const pct = Math.min(100, Math.round((open / Math.max(t.members || 4, 4)) * 100));
      const active = selectedTeam === t.name ? " active" : "";
      return `
        <button type="button" class="team-card${active}" data-team-filter="${esc(t.name)}">
          <div class="team-top">
            <div class="team-badge">${esc(t.code || t.name.slice(0, 2).toUpperCase())}</div>
            <span class="sla-pill">SLA ${t.slaHours}h</span>
          </div>
          <div>
            <h3>${esc(t.name)}</h3>
            <div class="team-meta">Lead: ${esc(t.lead)} &bull; ${t.members} members &bull; ${esc(t.contact || "Internal")}</div>
          </div>
          <div class="team-stats">
            <span class="st-open">${open} active</span>
            <span class="st-done">${done} completed</span>
          </div>
          <div class="load-bar"><span style="width:${pct}%"></span></div>
        </button>
      `;
    }).join("");

    // Filter queue
    let rows = state.requests;
    if (selectedTeam) rows = rows.filter((r) => r.assignedTeam === selectedTeam);
    if (qFilter === "unassigned") rows = rows.filter((r) => !r.assignedTeam);
    if (qFilter === "assigned") rows = rows.filter((r) => Boolean(r.assignedTeam));

    document.getElementById("queueHeading").textContent = selectedTeam ? `${selectedTeam} — Queue` : "All Requests Dispatch Queue";
    document.getElementById("clearTeamFilterBtn").hidden = !selectedTeam;

    const dis = isAdmin() ? "" : " disabled";
    const tbody = document.getElementById("dispatchBody");
    tbody.innerHTML = rows.length
      ? rows.map((r) => {
          const suggested = suggestTeamFor(r.category);
          return `
            <tr>
              <td>
                <span class="ticket-id">#${esc(r.id)}</span>
                <div class="ticket-title">${esc(r.title)}</div>
                <div class="sub-meta">${esc(r.location)}</div>
              </td>
              <td><span class="badge badge-cat">${esc(r.category)}</span></td>
              <td><span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span></td>
              <td><span class="suggest-pill">${esc(suggested)}</span></td>
              <td>
                <select class="team-select${r.assignedTeam ? "" : " unassigned"}" data-team-assign="${esc(r.id)}"${dis}>
                  ${teamOptionsHtml(r.assignedTeam || "")}
                </select>
              </td>
              <td>
                <button type="button" class="btn btn-ghost btn-sm" data-note-id="${esc(r.id)}">
                  ${r.teamNote ? "Edit Note" : "+ Note"}
                </button>
              </td>
              <td><span class="badge badge-${statusClass(r.status)}">${esc(r.status)}</span></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="7" class="empty-box">No requests match this team filter.</td></tr>`;
  }

  // Role setup
  const pill = document.getElementById("rolePill");
  if (!isAdmin()) {
    pill.textContent = `${session.name} (Resident)`;
    pill.classList.add("resident");
    document.getElementById("residentWarning").hidden = false;
    document.getElementById("autoAssignBtn").disabled = true;
    document.getElementById("addTeamBtn").disabled = true;
  } else {
    pill.textContent = session ? `${session.name} (Admin)` : "Demo Admin Mode";
  }

  document.getElementById("switchAdminBtn").addEventListener("click", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: "USR-ADM-1", name: "Dharshana K.", email: "admin@bizora.app", role: "administrator", unitOrDept: "Community Admin", initials: "DK" }));
    window.location.reload();
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-team-assign]");
    if (!sel || !isAdmin()) return;
    const req = state.requests.find((r) => r.id === sel.dataset.teamAssign);
    if (!req) return;
    assignTeam(req, sel.value);
    saveState();
    render();
    toast(sel.value ? `#${req.id} dispatched to ${sel.value}` : `#${req.id} unassigned`);
  });

  document.addEventListener("click", (e) => {
    const tc = e.target.closest("[data-team-filter]");
    if (tc) {
      selectedTeam = selectedTeam === tc.dataset.teamFilter ? null : tc.dataset.teamFilter;
      render();
      return;
    }
    const qf = e.target.closest("[data-qfilter]");
    if (qf) {
      qFilter = qf.dataset.qfilter;
      document.querySelectorAll("[data-qfilter]").forEach((c) => c.classList.toggle("active", c === qf));
      render();
      return;
    }
    const nb = e.target.closest("[data-note-id]");
    if (nb) {
      const req = state.requests.find((r) => r.id === nb.dataset.noteId);
      if (!req) return;
      activeNoteId = req.id;
      document.getElementById("noteTicketLabel").textContent = `#${req.id} — ${req.title}`;
      document.getElementById("noteTeamSelect").innerHTML = teamOptionsHtml(req.assignedTeam || suggestTeamFor(req.category));
      document.getElementById("noteText").value = req.teamNote || "";
      document.getElementById("noteModal").hidden = false;
      return;
    }
    const close = e.target.closest("[data-close]");
    if (close) document.getElementById(close.dataset.close).hidden = true;
    if (e.target.classList.contains("modal-backdrop")) e.target.hidden = true;
  });

  document.getElementById("clearTeamFilterBtn").addEventListener("click", () => {
    selectedTeam = null;
    render();
  });

  document.getElementById("autoAssignBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    let count = 0;
    state.requests.forEach((r) => {
      if (!r.assignedTeam && r.status !== "Completed") {
        assignTeam(r, suggestTeamFor(r.category), "Auto-matched by issue category.");
        count++;
      }
    });
    saveState();
    render();
    toast(count ? `Auto-dispatched ${count} unassigned request(s) to matching teams!` : "All open requests already have a team assigned.");
  });

  document.getElementById("addTeamBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    document.getElementById("addTeamModal").hidden = false;
    document.getElementById("teamName").focus();
  });

  document.getElementById("addTeamForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("teamName").value.trim();
    const lead = document.getElementById("teamLead").value.trim();
    const slaHours = Number(document.getElementById("teamSla").value) || 12;
    const category = document.getElementById("teamCategory").value;
    const members = Number(document.getElementById("teamMembers").value) || 4;
    const contact = document.getElementById("teamContact").value.trim() || "Internal";
    if (!name || !lead) return;
    const code = name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "TM";
    teams.push({ id: `TM-${Date.now()}`, name, code, lead, category, slaHours, members, contact });
    saveTeams();
    e.target.reset();
    document.getElementById("addTeamModal").hidden = true;
    render();
    toast(`Created team "${name}"`);
  });

  document.getElementById("noteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin() || !activeNoteId) return toast("Administrator role required.");
    const req = state.requests.find((r) => r.id === activeNoteId);
    if (!req) return;
    const team = document.getElementById("noteTeamSelect").value;
    const note = document.getElementById("noteText").value.trim();
    assignTeam(req, team, note);
    saveState();
    document.getElementById("noteModal").hidden = true;
    render();
    toast(`Dispatch note saved for #${req.id}`);
  });

  render();
})();
