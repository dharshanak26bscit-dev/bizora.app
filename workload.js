(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const ADMINS_KEY = "bizora_admins_v1";

  const DEFAULT_ADMINS = [
    { id: "ADM-1", name: "Dharshana K.", dept: "Community Admin", email: "admin@bizora.app", initials: "DK" },
    { id: "ADM-2", name: "Arun Prasad", dept: "Maintenance Lead", email: "arun@bizora.app", initials: "AP" },
    { id: "ADM-3", name: "Suresh Babu", dept: "Security Officer", email: "suresh@bizora.app", initials: "SB" },
    { id: "ADM-4", name: "Meera Nair", dept: "Utilities Manager", email: "meera@bizora.app", initials: "MN" },
    { id: "ADM-5", name: "Karthik Raj", dept: "Road & Civic Admin", email: "karthik@bizora.app", initials: "KR" }
  ];

  let session = loadJson(SESSION_KEY, null, true);
  let admins = loadAdmins();
  let state = loadState();
  let maxCapacity = 4;
  let filterAdmin = null;
  let queueFilter = "all";

  function loadJson(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function loadAdmins() {
    const parsed = loadJson(ADMINS_KEY, null);
    if (Array.isArray(parsed) && parsed.length) return parsed;
    try { localStorage.setItem(ADMINS_KEY, JSON.stringify(DEFAULT_ADMINS)); } catch (_) {}
    return structuredClone(DEFAULT_ADMINS);
  }

  function loadState() {
    const parsed = loadJson(STORAGE_KEY, null);
    if (parsed && Array.isArray(parsed.requests) && parsed.requests.length) return parsed;
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", assignedTo: "Arun Prasad", date: "2026-12-31" },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", assignedTo: "Meera Nair", date: "2026-12-31" },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", assignedTo: "Suresh Babu", date: "2026-12-30" },
        { id: "BZ-104", title: "Garden Walkway Sweeping", category: "Cleanliness", priority: "Medium", status: "In Progress", location: "Central Park", reporter: "Priya Menon", assignedTo: "Dharshana K.", date: "2026-12-30" },
        { id: "BZ-105", title: "Clubhouse Wi-Fi Router Reset", category: "Community", priority: "Low", status: "Pending", location: "Clubhouse", reporter: "Karthik Raj", date: "2026-12-29" },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", assignedTo: "Suresh Babu", date: "2026-12-29" }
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
    setTimeout(() => el.remove(), 3000);
  }

  function makeInitials(name) {
    return String(name || "A").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "A";
  }

  function adminMetrics() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    return admins.map((a) => {
      const assigned = valid.filter((r) => r.assignedTo === a.name);
      const pending = assigned.filter((r) => r.status === "Pending").length;
      const inProgress = assigned.filter((r) => r.status === "In Progress").length;
      const completed = assigned.filter((r) => r.status === "Completed").length;
      const highOpen = assigned.filter((r) => r.status !== "Completed" && r.priority === "High").length;
      const open = pending + inProgress;
      const utilPct = Math.round((open / Math.max(maxCapacity, 1)) * 100);
      const loadLevel = utilPct >= 100 ? "high" : utilPct >= 60 ? "mid" : "ok";
      const loadLabel = utilPct >= 100 ? "Overloaded" : utilPct >= 60 ? "Moderate" : "Balanced";
      return { admin: a, pending, inProgress, completed, highOpen, open, total: assigned.length, utilPct, loadLevel, loadLabel };
    });
  }

  function renderChart(metrics) {
    const maxVal = Math.max(...metrics.map((m) => Math.max(m.pending, m.inProgress, m.completed)), 1);
    const W = 680, H = 220, pL = 34, pR = 16, pT = 18, pB = 42;
    const cW = W - pL - pR, cH = H - pT - pB;
    const gW = cW / Math.max(metrics.length, 1);
    const bW = Math.min(18, gW * 0.22);

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = pT + (cH / 4) * i;
      const val = Math.round(maxVal * (1 - i / 4));
      grid += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="#E6ECF5" stroke-dasharray="3 3"/>`;
      grid += `<text x="${pL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B7A90">${val}</text>`;
    }

    const bars = metrics.map((m, i) => {
      const cx = pL + gW * i + gW / 2;
      const hp = (m.pending / maxVal) * cH;
      const hi = (m.inProgress / maxVal) * cH;
      const hc = (m.completed / maxVal) * cH;
      const firstName = m.admin.name.split(" ")[0];
      return `
        <rect x="${cx - bW * 1.5 - 2}" y="${pT + cH - hp}" width="${bW}" height="${hp}" rx="4" fill="#F59E0B"><title>${m.admin.name}: ${m.pending} pending</title></rect>
        <rect x="${cx - bW * 0.5}" y="${pT + cH - hi}" width="${bW}" height="${hi}" rx="4" fill="#1458B8"><title>${m.admin.name}: ${m.inProgress} in progress</title></rect>
        <rect x="${cx + bW * 0.5 + 2}" y="${pT + cH - hc}" width="${bW}" height="${hc}" rx="4" fill="#00CFC5"><title>${m.admin.name}: ${m.completed} completed</title></rect>
        <text x="${cx}" y="${H - 16}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${esc(firstName)}</text>
        <text x="${cx}" y="${H - 3}" text-anchor="middle" font-size="9.5" fill="#64748B">${m.open} open</text>
      `;
    }).join("");

    document.getElementById("workloadChartWrap").innerHTML = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Administrator workload distribution chart">${grid}${bars}</svg>`;
  }

  function render() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    const pendingTotal = valid.filter((r) => r.status === "Pending").length;
    const progressTotal = valid.filter((r) => r.status === "In Progress").length;
    const highOpen = valid.filter((r) => r.status !== "Completed" && r.priority === "High").length;
    const unassignedOpen = valid.filter((r) => !r.assignedTo && r.status !== "Completed").length;
    const openTotal = pendingTotal + progressTotal;
    const avgOpen = admins.length ? (openTotal / admins.length).toFixed(1) : "0";

    document.getElementById("kpiAdmins").textContent = admins.length;
    document.getElementById("kpiPending").textContent = pendingTotal;
    document.getElementById("kpiHighHint").textContent = `${highOpen} high priority open`;
    document.getElementById("kpiProgress").textContent = progressTotal;
    document.getElementById("kpiUnassigned").textContent = unassignedOpen;
    document.getElementById("kpiAvgHint").textContent = `Avg ${avgOpen} open / admin`;

    const metrics = adminMetrics();
    renderChart(metrics);

    // Admin Cards
    document.getElementById("adminsGrid").innerHTML = metrics.map((m) => {
      const a = m.admin;
      const activeCls = filterAdmin === a.name ? " active" : "";
      const overCls = m.loadLevel === "high" ? " overloaded" : "";
      return `
        <button type="button" class="admin-card${activeCls}${overCls}" data-admin-filter="${esc(a.name)}">
          <div class="ac-top">
            <div class="avatar">${esc(a.initials || makeInitials(a.name))}</div>
            <div class="ac-info">
              <strong>${esc(a.name)}</strong>
              <small>${esc(a.dept)}</small>
            </div>
            <span class="load-tag tag-${m.loadLevel}">${m.loadLabel}</span>
          </div>
          <div class="ac-metrics">
            <div class="m-box m-pend"><strong>${m.pending}</strong><span>Pending</span></div>
            <div class="m-box m-prog"><strong>${m.inProgress}</strong><span>Active</span></div>
            <div class="m-box m-done"><strong>${m.completed}</strong><span>Done</span></div>
          </div>
          <div class="cap-bar-wrap">
            <div class="cap-bar-meta">
              <span>${m.open} / ${maxCapacity} open capacity</span>
              <span>${m.highOpen ? `${m.highOpen} urgent` : `${m.utilPct}% load`}</span>
            </div>
            <div class="cap-track"><span class="cap-fill fill-${m.loadLevel}" style="width:${Math.min(100, m.utilPct)}%"></span></div>
          </div>
        </button>
      `;
    }).join("");

    // Assignment Queue Table
    const q = document.getElementById("wlSearch").value.trim().toLowerCase();
    const rows = valid.filter((r) => {
      if (filterAdmin && r.assignedTo !== filterAdmin) return false;
      if (queueFilter === "pending" && r.status !== "Pending") return false;
      if (queueFilter === "open" && r.status === "Completed") return false;
      if (queueFilter === "unassigned" && r.assignedTo) return false;
      if (q) {
        return [r.id, r.title, r.category, r.location, r.assignedTo, r.reporter].join(" ").toLowerCase().includes(q);
      }
      return true;
    });

    document.getElementById("queueTitle").textContent = filterAdmin ? `${filterAdmin} — Assigned Workload` : "All Administrator Assignments";
    document.getElementById("clearAdminFilterBtn").hidden = !filterAdmin;

    const dis = isAdmin() ? "" : " disabled";
    const opts = (val) => `<option value="">Unassigned</option>` + admins.map((a) =>
      `<option value="${esc(a.name)}"${val === a.name ? " selected" : ""}>${esc(a.name)}</option>`
    ).join("");

    document.getElementById("wlTableBody").innerHTML = rows.length
      ? rows.map((r) => {
          const stCls = r.status === "Completed" ? "b-completed" : r.status === "In Progress" ? "b-progress" : "b-pending";
          return `
            <tr>
              <td>
                <span class="ticket-id">#${esc(r.id)}</span>
                <div class="ticket-title">${esc(r.title)}</div>
                <div class="sub-meta">By ${esc(r.reporter)} &bull; ${esc(r.date || "")}</div>
              </td>
              <td><span class="badge b-${r.priority.toLowerCase()}">${esc(r.priority)}</span></td>
              <td><span class="badge ${stCls}">${esc(r.status)}</span></td>
              <td>
                <select class="cell-select${r.assignedTo ? "" : " unassigned"}" data-reassign="${esc(r.id)}"${dis}>
                  ${opts(r.assignedTo || "")}
                </select>
              </td>
              <td><div style="font-weight:700;font-size:0.8rem">${esc(r.category)}</div><div class="sub-meta">${esc(r.location)}</div></td>
              <td><a href="track.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Track &rarr;</a></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6" class="empty-box">No requests match the selected workload filter.</td></tr>`;
  }

  function autoBalanceUnassigned() {
    if (!isAdmin()) return toast("Only administrators can auto-balance workloads.");
    const openUnassigned = state.requests.filter((r) => !r.mergedInto && !r.assignedTo && r.status !== "Completed");
    if (!openUnassigned.length) return toast("All open requests are already assigned!");

    openUnassigned.forEach((req) => {
      const currentLoads = adminMetrics().sort((a, b) => a.open - b.open || a.pending - b.pending);
      const target = currentLoads[0]?.admin;
      if (!target) return;
      req.assignedTo = target.name;
      req.adminResponded = true;
      if (!Array.isArray(req.timeline)) req.timeline = [];
      req.timeline.push({
        stage: "Workload Assigned",
        note: `Auto-balanced to ${target.name} (lowest active load).`,
        time: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
      });
    });
    saveState();
    render();
    toast(`Auto-balanced ${openUnassigned.length} unassigned request(s) across least-loaded admins!`);
  }

  function exportCSV() {
    const metrics = adminMetrics();
    const lines = [
      ["Administrator", "Department", "Pending", "InProgress", "Completed", "OpenTotal", "HighPriorityOpen", "CapacityPct", "LoadStatus"].join(","),
      ...metrics.map((m) => [
        m.admin.name, m.admin.dept, m.pending, m.inProgress, m.completed, m.open, m.highOpen, `${m.utilPct}%`, m.loadLabel
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bizora-admin-workload.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Exported bizora-admin-workload.csv");
  }

  // RBAC indicator
  const pill = document.getElementById("rolePill");
  if (!isAdmin()) {
    pill.textContent = `${session.name} (Resident)`;
    pill.classList.add("resident");
    document.getElementById("residentWarning").hidden = false;
    document.getElementById("autoBalanceBtn").disabled = true;
  } else {
    pill.textContent = session ? `${session.name} (Admin)` : "Demo Admin Mode";
  }

  document.getElementById("switchAdminBtn").addEventListener("click", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: "USR-ADM-1", name: "Dharshana K.", email: "admin@bizora.app", role: "administrator", unitOrDept: "Community Admin", initials: "DK" }));
    window.location.reload();
  });

  document.getElementById("capacitySlider").addEventListener("input", (e) => {
    maxCapacity = Number(e.target.value);
    document.getElementById("capacityVal").textContent = maxCapacity;
    render();
  });

  document.getElementById("wlSearch").addEventListener("input", render);
  document.getElementById("autoBalanceBtn").addEventListener("click", autoBalanceUnassigned);
  document.getElementById("exportWorkloadBtn").addEventListener("click", exportCSV);

  document.getElementById("wlChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    queueFilter = chip.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-admin-filter]");
    if (card) {
      filterAdmin = filterAdmin === card.dataset.adminFilter ? null : card.dataset.adminFilter;
      render();
      return;
    }
    if (e.target.id === "clearAdminFilterBtn") {
      filterAdmin = null;
      render();
    }
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-reassign]");
    if (!sel || !isAdmin()) return;
    const req = state.requests.find((r) => r.id === sel.dataset.reassign);
    if (!req) return;
    req.assignedTo = sel.value;
    req.adminResponded = Boolean(sel.value) || req.adminResponded;
    saveState();
    render();
    toast(sel.value ? `Reassigned #${req.id} to ${sel.value}` : `#${req.id} marked unassigned`);
  });

  render();
})();
