(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.role) return parsed;
      }
    } catch (_) {}
    return null;
  }

  let session = loadSession();
  function isAdmin() {
    // Default preview without session retains admin view; resident session enforces resident permissions
    return !session || session.role === "administrator";
  }

  const DEFAULT_DATA = {
    requests: [
      {
        id: "BZ-101",
        title: "Main Gate Streetlight Flickering",
        category: "Maintenance",
        priority: "High",
        status: "Pending",
        location: "Block A, Gate 1",
        reporter: "Arun Prasad",
        date: "2026-12-31",
        description: "LED lamp flickers continuously after 7 PM near the pedestrian entry."
      },
      {
        id: "BZ-102",
        title: "Low Water Pressure on 3rd Floor",
        category: "Utilities",
        priority: "High",
        status: "In Progress",
        location: "Block C, Floor 3",
        reporter: "Meera Nair",
        date: "2026-12-31",
        description: "Booster pump inspection assigned to technician Ravi."
      },
      {
        id: "BZ-103",
        title: "CCTV Camera Angle Misaligned",
        category: "Security",
        priority: "High",
        status: "Pending",
        location: "Block B, Parking Lot",
        reporter: "Suresh Babu",
        date: "2026-12-30",
        description: "East lane camera shifted after windy rain; blind spot near bikes."
      },
      {
        id: "BZ-104",
        title: "Garden Walkway Sweeping & Waste Pickup",
        category: "Cleanliness",
        priority: "Medium",
        status: "In Progress",
        location: "Central Park Trail",
        reporter: "Priya Menon",
        date: "2026-12-30",
        description: "Extra fallen leaves and picnic bin clearance requested."
      },
      {
        id: "BZ-105",
        title: "Clubhouse Wi-Fi Router Reset",
        category: "Community",
        priority: "Low",
        status: "Pending",
        location: "Clubhouse Hall",
        reporter: "Karthik Raj",
        date: "2026-12-29",
        description: "Intermittent signal drops during evening study sessions."
      },
      {
        id: "BZ-106",
        title: "Lift Intercom Verification",
        category: "Security",
        priority: "Medium",
        status: "Completed",
        location: "Block A, Lift 2",
        reporter: "Anitha S.",
        date: "2026-12-29",
        resolvedBy: "Security Team",
        description: "Emergency buzzer tested and connected to guard desk."
      },
      {
        id: "BZ-107",
        title: "Overhead Tank Cleaning",
        category: "Utilities",
        priority: "High",
        status: "Completed",
        location: "Block D, Terrace",
        reporter: "Dharshana K.",
        date: "2026-12-28",
        resolvedBy: "AquaCare Team",
        description: "Sanitized both potable and utility storage tanks."
      },
      {
        id: "BZ-108",
        title: "Visitor Parking Signboard Replaced",
        category: "Maintenance",
        priority: "Low",
        status: "Completed",
        location: "Main Driveway",
        reporter: "Vikram Iyer",
        date: "2026-12-28",
        resolvedBy: "Facilities Crew",
        description: "Installed reflective weatherproof board."
      },
      {
        id: "BZ-109",
        title: "Children's Swing Chain Tightening",
        category: "Maintenance",
        priority: "Medium",
        status: "Completed",
        location: "Play Zone",
        reporter: "Divya Krishnan",
        date: "2026-12-27",
        resolvedBy: "Facilities Crew",
        description: "Replaced worn bolts and lubricated bearings."
      },
      {
        id: "BZ-110",
        title: "New Year Community Potluck Sound Setup",
        category: "Community",
        priority: "Low",
        status: "Completed",
        location: "Amphitheatre",
        reporter: "Dharshana K.",
        date: "2026-12-26",
        resolvedBy: "Events Committee",
        description: "PA speakers and backup mic checked for Dec 31 event."
      }
    ],
    announcements: [
      {
        title: "New Year Eve Community Gathering",
        audience: "All Blocks",
        date: "Dec 31, 2026",
        body: "Join neighbors at the Amphitheatre from 7:30 PM onwards for music, snacks, and countdown!"
      },
      {
        title: "Scheduled Generator Load Test",
        audience: "Block A & B",
        date: "Jan 2, 2027",
        body: "Backup DG testing will run from 11:00 AM to 11:20 AM. Expect a brief 10-second flicker."
      },
      {
        title: "Updated Recycling Segregation Bins",
        audience: "All Blocks",
        date: "Dec 28, 2026",
        body: "Blue bins for dry recyclables and green bins for wet waste are now placed near each lobby."
      }
    ],
    neighbors: [
      { name: "Dharshana K.", role: "Community Admin • Block A", initials: "DK" },
      { name: "Arun Prasad", role: "Maintenance Lead • Block A", initials: "AP" },
      { name: "Meera Nair", role: "Secretary • Block C", initials: "MN" },
      { name: "Suresh Babu", role: "Security Rep • Block B", initials: "SB" },
      { name: "Priya Menon", role: "Green Club • Block D", initials: "PM" },
      { name: "Karthik Raj", role: "Tech Volunteer • Block B", initials: "KR" }
    ],
    messages: [
      { sender: "Maintenance Team", time: "10m ago", preview: "Technician Ravi is checking the Block C booster pump pressure right now." },
      { sender: "Block B Residents Group", time: "42m ago", preview: "Has the east parking lane CCTV angle been realigned yet?" },
      { sender: "Events Committee", time: "2h ago", preview: "All 6 tables and fairy lights are confirmed for tonight's community meetup!" }
    ],
    notifications: [
      { title: "High-priority issue #BZ-101 awaiting action", time: "12 minutes ago" },
      { title: "Ravi started work on #BZ-102 (Water Pressure)", time: "35 minutes ago" },
      { title: "Ticket #BZ-106 marked Completed", time: "Yesterday" }
    ],
    notifUnread: true
  };

  const VIEW_META = {
    dashboard: { title: "Dashboard Overview", sub: "Live community requests, pending issues & resolution metrics" },
    requests: { title: "All Requests", sub: "Search, track & manage every neighborhood service request" },
    pending: { title: "Pending Issues", sub: "Prioritize unresolved items and update status in one tap" },
    completed: { title: "Completed Requests", sub: "Track resolved requests and completion performance" },
    announcements: { title: "Announcements", sub: "Broadcast community updates and block-level alerts" },
    neighbors: { title: "Neighbors Directory", sub: "Connect with block representatives and volunteers" },
    messages: { title: "Message Hub", sub: "Recent threads across residents and maintenance teams" }
  };

  const CHART_DATA = {
    "7d": [
      { label: "Mon", incoming: 6, completed: 5 },
      { label: "Tue", incoming: 8, completed: 7 },
      { label: "Wed", incoming: 5, completed: 6 },
      { label: "Thu", incoming: 9, completed: 8 },
      { label: "Fri", incoming: 7, completed: 7 },
      { label: "Sat", incoming: 11, completed: 9 },
      { label: "Sun", incoming: 6, completed: 5 }
    ],
    "30d": [
      { label: "Wk 1", incoming: 28, completed: 24 },
      { label: "Wk 2", incoming: 34, completed: 31 },
      { label: "Wk 3", incoming: 25, completed: 27 },
      { label: "Wk 4", incoming: 38, completed: 33 }
    ]
  };

  let state = loadState();
  let currentView = "dashboard";
  let searchQuery = "";
  let pendingChip = "all";
  let allStatusChip = "all";
  let dashCategoryFilter = "all";
  let dashPriorityFilter = "all";
  let chartRange = "7d";

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) return parsed;
      }
    } catch (_) {}
    return structuredClone(DEFAULT_DATA);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }

  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function getFiltered(list) {
    if (!searchQuery) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((r) =>
      [r.id, r.title, r.category, r.location, r.reporter, r.priority, r.status]
        .some((v) => String(v || "").toLowerCase().includes(q))
    );
  }

  function badgeClassForPriority(p) {
    if (p === "High") return "badge-high";
    if (p === "Medium") return "badge-medium";
    return "badge-low";
  }

  function badgeClassForStatus(s) {
    if (s === "Completed") return "badge-completed";
    if (s === "In Progress") return "badge-progress";
    return "badge-pending";
  }

  function updateKPIs() {
    const total = state.requests.length;
    const pendingList = state.requests.filter((r) => r.status !== "Completed");
    const pending = pendingList.length;
    const inProgress = state.requests.filter((r) => r.status === "In Progress").length;
    const highPriority = pendingList.filter((r) => r.priority === "High").length;
    const completed = state.requests.filter((r) => r.status === "Completed").length;
    const rate = total ? Math.round((completed / total) * 100) : 0;

    document.getElementById("kpiTotal").textContent = total;
    document.getElementById("kpiPending").textContent = pending;
    document.getElementById("kpiCompleted").textContent = completed;
    document.getElementById("kpiHighPriorityPill").textContent = `${highPriority} high priority`;
    document.getElementById("kpiInProgressText").textContent = `${inProgress} currently in progress`;
    document.getElementById("kpiRatePill").textContent = `${rate}% rate`;
    document.getElementById("kpiProgressFill").style.width = `${rate}%`;

    document.getElementById("navTotalBadge").textContent = total;
    document.getElementById("navPendingBadge").textContent = pending;
    document.getElementById("navCompletedBadge").textContent = completed;

    const waitingAdmin = state.requests.filter((r) => r.status === "Pending" && !r.adminResponded);
    const alertBadge = document.getElementById("navAlertBadge");
    if (alertBadge) {
      alertBadge.textContent = waitingAdmin.length;
      alertBadge.style.display = waitingAdmin.length ? "" : "none";
    }
    const banner = document.getElementById("waitingAdminBanner");
    if (banner) {
      if (waitingAdmin.length) {
        const highWait = waitingAdmin.filter((r) => r.priority === "High").length;
        banner.hidden = false;
        document.getElementById("waitingAdminBannerText").textContent =
          `${waitingAdmin.length} request${waitingAdmin.length > 1 ? "s" : ""} waiting for administrator response${highWait ? ` (${highWait} high priority)` : ""}`;
      } else {
        banner.hidden = true;
      }
    }

    document.getElementById("notifDot").style.display = (state.notifUnread || waitingAdmin.length > 0) ? "block" : "none";
  }

  function renderBarChart() {
    const data = CHART_DATA[chartRange];
    const maxVal = Math.max(...data.flatMap((d) => [d.incoming, d.completed]), 1);
    const width = 520;
    const height = 220;
    const padL = 34;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const groupW = chartW / data.length;
    const barW = Math.min(22, groupW * 0.28);

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      const val = Math.round(maxVal * (1 - i / 4));
      grid += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#E6ECF5" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B7A90">${val}</text>`;
    }

    let bars = "";
    data.forEach((d, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const hIn = (d.incoming / maxVal) * chartH;
      const hCo = (d.completed / maxVal) * chartH;
      bars += `
        <rect x="${cx - barW - 3}" y="${padT + chartH - hIn}" width="${barW}" height="${hIn}" rx="5" fill="#1458B8">
          <title>${d.label}: ${d.incoming} incoming</title>
        </rect>
        <rect x="${cx + 3}" y="${padT + chartH - hCo}" width="${barW}" height="${hCo}" rx="5" fill="#00CFC5">
          <title>${d.label}: ${d.completed} completed</title>
        </rect>
        <text x="${cx}" y="${height - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#52627A">${d.label}</text>
      `;
    });

    document.getElementById("barChartContainer").innerHTML = `
      <svg class="bar-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Requests activity bar chart">
        ${grid}
        ${bars}
      </svg>
    `;
  }

  function renderDonutChart() {
    const pending = state.requests.filter((r) => r.status === "Pending").length;
    const inProg = state.requests.filter((r) => r.status === "In Progress").length;
    const completed = state.requests.filter((r) => r.status === "Completed").length;
    const total = pending + inProg + completed || 1;
    const r = 68;
    const c = 2 * Math.PI * r;

    const segments = [
      { label: "Completed", value: completed, color: "#00B8BC" },
      { label: "In Progress", value: inProg, color: "#1458B8" },
      { label: "Pending", value: pending, color: "#F59E0B" }
    ];

    let offset = 0;
    const circles = segments.map((s) => {
      const len = (s.value / total) * c;
      const el = `<circle cx="93" cy="93" r="${r}" fill="none" stroke="${s.color}" stroke-width="22"
        stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 93 93)"/>`;
      offset += len;
      return el;
    }).join("");

    document.getElementById("donutChartContainer").innerHTML = `
      <svg viewBox="0 0 186 186" width="186" height="186" role="img" aria-label="Request status donut chart">
        <circle cx="93" cy="93" r="${r}" fill="none" stroke="#EDF2F9" stroke-width="22"/>
        ${circles}
        <text x="93" y="88" text-anchor="middle" font-size="28" font-weight="800" fill="#0B2E70">${state.requests.length}</text>
        <text x="93" y="108" text-anchor="middle" font-size="11.5" font-weight="600" fill="#5B6B82">Total Tickets</text>
      </svg>
    `;

    document.getElementById("donutLegend").innerHTML = segments.map((s) => {
      const pct = Math.round((s.value / total) * 100);
      return `
        <div class="donut-legend-row">
          <span class="donut-legend-label"><i class="donut-dot" style="background:${s.color}"></i>${s.label}</span>
          <span class="donut-legend-val">${s.value} <small style="color:#6B7A90;font-weight:600">(${pct}%)</small></span>
        </div>
      `;
    }).join("");
  }

  function issueCardMarkup(item) {
    const isCompleted = item.status === "Completed";
    let actionBtns = "";
    if (isAdmin()) {
      actionBtns = isCompleted
        ? `<button type="button" class="btn btn-sm btn-ghost" data-action="reopen" data-id="${item.id}">Reopen</button>`
        : `${item.status === "Pending" ? `<button type="button" class="btn btn-sm btn-start" data-action="start" data-id="${item.id}">Start</button>` : ""}
           <button type="button" class="btn btn-sm btn-resolve" data-action="resolve" data-id="${item.id}">Resolve</button>`;
    } else {
      actionBtns = `<span class="admin-only-label" title="Switch to Administrator role to manage tickets">Admin only</span>`;
    }

    const photosMarkup = Array.isArray(item.photos) && item.photos.length
      ? `<div class="thumb-strip">${item.photos.map((src, i) => `<img src="${src}" alt="Issue photo ${i + 1}" class="issue-thumb" data-photo-src="${src}">`).join("")}</div>`
      : "";

    const isHl = Boolean(item.isHighlighted || (item.impactTag && /access|senior|urgent/i.test(item.impactTag)));
    return `
      <article class="issue-card${isHl ? " highlighted" : ""}">
        <div class="issue-main">
          <div class="issue-title-row">
            <span class="issue-id">${escapeHtml(item.id)}</span>
            <span class="issue-title">${escapeHtml(item.title)}</span>
            ${isHl ? `<span class="badge badge-access-hl">${escapeHtml(item.impactTag || "Priority Highlight")}</span>` : ""}
          </div>
          <div class="issue-meta">
            <span class="badge badge-cat">${escapeHtml(item.category)}</span>
            <span class="badge ${badgeClassForPriority(item.priority)}">${escapeHtml(item.priority)}</span>
            <span class="badge ${badgeClassForStatus(item.status)}">${escapeHtml(item.status)}</span>
            <span>${escapeHtml(item.location)}</span>
          </div>
          ${photosMarkup}
        </div>
        <div class="issue-actions">${actionBtns}</div>
      </article>
    `;
  }

  function renderLists() {
    const filtered = getFiltered(state.requests);

    // Dashboard Pending
    let dashPending = filtered.filter((r) => r.status !== "Completed");
    if (pendingChip === "High") dashPending = dashPending.filter((r) => r.priority === "High");
    if (pendingChip === "In Progress") dashPending = dashPending.filter((r) => r.status === "In Progress");
    document.getElementById("dashboardPendingList").innerHTML =
      dashPending.length ? dashPending.slice(0, 4).map(issueCardMarkup).join("") : `<div class="empty-state">No pending issues match this filter.</div>`;

    // Dashboard Completed
    const dashCompleted = filtered.filter((r) => r.status === "Completed");
    document.getElementById("dashboardCompletedList").innerHTML =
      dashCompleted.length ? dashCompleted.slice(0, 4).map(issueCardMarkup).join("") : `<div class="empty-state">No completed requests yet.</div>`;

    // Full Pending View
    const fullPending = filtered.filter((r) => r.status !== "Completed");
    document.getElementById("pendingFullList").innerHTML =
      fullPending.length ? fullPending.map(issueCardMarkup).join("") : `<div class="empty-state">All caught up! Zero pending issues.</div>`;

    // Full Completed View
    document.getElementById("completedFullList").innerHTML =
      dashCompleted.length ? dashCompleted.map(issueCardMarkup).join("") : `<div class="empty-state">No completed requests found.</div>`;

    // All Requests Table
    let tableRows = filtered;
    if (allStatusChip !== "all") tableRows = tableRows.filter((r) => r.status === allStatusChip);
    if (dashCategoryFilter !== "all") tableRows = tableRows.filter((r) => r.category === dashCategoryFilter);
    if (dashPriorityFilter !== "all") tableRows = tableRows.filter((r) => r.priority === dashPriorityFilter);
    document.getElementById("allRequestsBody").innerHTML = tableRows.length
      ? tableRows.map((r) => {
        const sc = r.status === "Completed" ? "completed" : r.status === "In Progress" ? "progress" : "pending";
        const statusCell = isAdmin()
          ? `<select class="inline-status-select st-${sc}" data-inline-status-id="${escapeHtml(r.id)}" aria-label="Status for ${escapeHtml(r.id)}">
               <option value="Pending"${r.status === "Pending" ? " selected" : ""}>Pending</option>
               <option value="In Progress"${r.status === "In Progress" ? " selected" : ""}>In Progress</option>
               <option value="Completed"${r.status === "Completed" ? " selected" : ""}>Completed</option>
             </select>`
          : `<span class="badge ${badgeClassForStatus(r.status)}">${escapeHtml(r.status)}</span>`;
        return `
        <tr>
          <td><strong class="issue-id">${escapeHtml(r.id)}</strong></td>
          <td><strong>${escapeHtml(r.title)}</strong><div style="font-size:0.75rem;color:#5B6B82">${escapeHtml(r.reporter)} &bull; ${escapeHtml(r.date)}</div></td>
          <td><span class="badge badge-cat">${escapeHtml(r.category)}</span></td>
          <td>${escapeHtml(r.location)}</td>
          <td><span class="badge ${badgeClassForPriority(r.priority)}">${escapeHtml(r.priority)}</span></td>
          <td>${statusCell}</td>
          <td>
            <div class="issue-actions">
              ${!isAdmin()
                ? `<span class="admin-only-label">Admin only</span>`
                : r.status === "Completed"
                ? `<button type="button" class="btn btn-sm btn-ghost" data-action="reopen" data-id="${r.id}">Reopen</button>`
                : `${r.status === "Pending" ? `<button type="button" class="btn btn-sm btn-start" data-action="start" data-id="${r.id}">Start</button>` : ""}
                   <button type="button" class="btn btn-sm btn-resolve" data-action="resolve" data-id="${r.id}">Resolve</button>`}
            </div>
          </td>
        </tr>
      `;
      }).join("")
      : `<tr><td colspan="7" class="empty-state">No matching requests found.</td></tr>`;

    // Announcements
    document.getElementById("announcementsList").innerHTML = state.announcements.map((a) => `
      <article class="info-card">
        <h3>${escapeHtml(a.title)}</h3>
        <p>${escapeHtml(a.body)}</p>
        <div class="info-card-meta">
          <span class="badge badge-completed">${escapeHtml(a.audience)}</span>
          <span>Posted ${escapeHtml(a.date)}</span>
        </div>
      </article>
    `).join("");

    // Neighbors
    document.getElementById("neighborsGrid").innerHTML = state.neighbors.map((n) => `
      <article class="neighbor-card">
        <div class="avatar avatar-blue">${escapeHtml(n.initials)}</div>
        <div>
          <div class="neighbor-name">${escapeHtml(n.name)}</div>
          <div class="neighbor-role">${escapeHtml(n.role)}</div>
        </div>
      </article>
    `).join("");

    // Messages (sync unread count from centralized messages hub if present)
    let displayThreads = state.messages;
    let totalUnread = 3;
    try {
      const rawThreads = localStorage.getItem("bizora_messages_v1");
      if (rawThreads) {
        const parsedThreads = JSON.parse(rawThreads);
        if (Array.isArray(parsedThreads) && parsedThreads.length) {
          totalUnread = parsedThreads.reduce((sum, t) => sum + (Number(t.unread) || 0), 0);
          displayThreads = parsedThreads.map((t) => {
            const last = t.messages?.[t.messages.length - 1];
            return {
              sender: `${t.name} (${t.roleLabel})`,
              time: last?.time || "",
              preview: last?.text || "Photo attachment"
            };
          });
        }
      }
    } catch (_) {}
    const msgBadge = document.getElementById("navMsgBadge");
    if (msgBadge) {
      msgBadge.textContent = totalUnread;
      msgBadge.style.display = totalUnread ? "" : "none";
    }
    document.getElementById("messagesList").innerHTML = displayThreads.map((m) => `
      <article class="info-card">
        <h3>${escapeHtml(m.sender)}</h3>
        <p>${escapeHtml(m.preview)}</p>
        <div class="info-card-meta"><span>${escapeHtml(m.time)}</span></div>
      </article>
    `).join("");

    // Notifications
    document.getElementById("notifList").innerHTML = state.notifications.map((n) => `
      <div class="notif-item">
        <strong>${escapeHtml(n.title)}</strong>
        <span>${escapeHtml(n.time)}</span>
      </div>
    `).join("");
  }

  function applyRoleUI() {
    const avatar = document.getElementById("sidebarAvatar");
    const nameEl = document.getElementById("sidebarUserName");
    const roleEl = document.getElementById("sidebarUserRole");
    const badge = document.getElementById("sidebarRoleBadge");
    const authBtn = document.getElementById("authActionBtn");
    const topBtn = document.getElementById("topbarAuthBtn");
    const admin = isAdmin();

    if (session) {
      avatar.textContent = session.initials || "BZ";
      nameEl.textContent = session.name;
      roleEl.textContent = session.unitOrDept || (admin ? "Administrator" : "Resident");
      badge.textContent = admin ? "Administrator" : "Resident";
      badge.className = `role-badge ${admin ? "role-badge-admin" : "role-badge-resident"}`;
      authBtn.textContent = "Sign Out";
      topBtn.textContent = `${admin ? "Admin" : "Resident"} • Out`;
    } else {
      avatar.textContent = "DK";
      nameEl.textContent = "Guest Preview";
      roleEl.textContent = "Not signed in";
      badge.textContent = "Demo Admin";
      badge.className = "role-badge role-badge-admin";
      authBtn.textContent = "Sign In / Register";
      topBtn.textContent = "Sign In";
    }

    document.getElementById("qaAnnouncement").style.display = admin ? "" : "none";
    document.getElementById("annViewPostBtn").style.display = admin ? "" : "none";
    document.getElementById("qaExport").style.display = admin ? "" : "none";
  }

  function renderAll() {
    applyRoleUI();
    updateKPIs();
    renderBarChart();
    renderDonutChart();
    renderLists();
  }

  function switchView(view) {
    if (!VIEW_META[view]) return;
    currentView = view;
    document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
    document.getElementById(`view-${view}`).classList.add("active");

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });

    document.getElementById("pageTitle").textContent = VIEW_META[view].title;
    document.getElementById("pageSubtitle").textContent = VIEW_META[view].sub;
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebarBackdrop").classList.add("open");
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarBackdrop").classList.remove("open");
  }

  function openRequestModal(presetPriority = "Medium", isIssue = false) {
    document.getElementById("requestModalTitle").textContent = isIssue ? "Report Pending Issue" : "New Community Request";
    document.getElementById("reqSubmitBtn").textContent = isIssue ? "Submit Issue" : "Submit Request";
    document.getElementById("reqPriority").value = presetPriority;
    document.getElementById("requestModal").hidden = false;
    document.getElementById("reqTitle").focus();
  }

  function openAnnModal() {
    document.getElementById("annModal").hidden = false;
    document.getElementById("annTitle").focus();
  }

  function exportCSV() {
    const headers = ["ID", "Title", "Category", "Priority", "Status", "Location", "Reporter", "Date"];
    const rows = state.requests.map((r) =>
      headers.map((h) => `"${String(r[h.toLowerCase()] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bizora-requests-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported bizora-requests-report.csv");
  }

  function handleItemAction(action, id) {
    if (!isAdmin()) {
      showToast("Administrator role is required to update ticket status.");
      return;
    }
    const item = state.requests.find((r) => r.id === id);
    if (!item) return;

    if (action === "start") {
      item.status = "In Progress";
      item.adminResponded = true;
      showToast(`${id} moved to In Progress`);
    } else if (action === "resolve") {
      item.status = "Completed";
      item.adminResponded = true;
      item.resolvedBy = "Dharshana K.";
      state.notifications.unshift({ title: `Ticket #${id} marked Completed`, time: "Just now", type: "status", unread: true });
      state.notifUnread = true;
      showToast(`${id} marked as Completed!`);
    } else if (action === "reopen") {
      item.status = "Pending";
      item.adminResponded = false;
      showToast(`${id} reopened and moved to Pending`);
    }
    saveState();
    renderAll();
  }

  // Event Wiring
  document.addEventListener("click", (e) => {
    const viewBtn = e.target.closest("[data-view]");
    if (viewBtn) {
      e.preventDefault();
      switchView(viewBtn.dataset.view);
      return;
    }

    const jumpEl = e.target.closest("[data-jump]");
    if (jumpEl) {
      switchView(jumpEl.dataset.jump);
      return;
    }

    const photoThumb = e.target.closest("[data-photo-src]");
    if (photoThumb) {
      document.getElementById("lightboxImg").src = photoThumb.dataset.photoSrc;
      document.getElementById("photoLightbox").hidden = false;
      return;
    }

    const actionBtn = e.target.closest("[data-action]");
    if (actionBtn) {
      handleItemAction(actionBtn.dataset.action, actionBtn.dataset.id);
      return;
    }

    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.close).hidden = true;
      return;
    }

    if (e.target.classList.contains("modal-backdrop")) {
      e.target.hidden = true;
      return;
    }

    const notifPanel = document.getElementById("notifPanel");
    if (!notifPanel.hidden && !e.target.closest("#notifPanel") && !e.target.closest("#notifBtn")) {
      notifPanel.hidden = true;
    }
  });

  document.getElementById("menuToggle").addEventListener("click", openMobileSidebar);
  document.getElementById("sidebarClose").addEventListener("click", closeMobileSidebar);
  document.getElementById("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

  document.getElementById("headerNewReqBtn").addEventListener("click", () => openRequestModal("Medium", false));
  document.getElementById("qaNewRequest").addEventListener("click", () => openRequestModal("Medium", false));
  document.getElementById("qaReportIssue").addEventListener("click", () => openRequestModal("High", true));
  document.getElementById("pendingViewReportBtn").addEventListener("click", () => openRequestModal("High", true));
  document.getElementById("qaAnnouncement").addEventListener("click", () => {
    if (!isAdmin()) return showToast("Only administrators can post alerts.");
    openAnnModal();
  });
  document.getElementById("annViewPostBtn").addEventListener("click", () => {
    if (!isAdmin()) return showToast("Only administrators can post alerts.");
    openAnnModal();
  });
  document.getElementById("qaMessages").addEventListener("click", () => switchView("messages"));
  document.getElementById("qaDirectory").addEventListener("click", () => switchView("neighbors"));
  document.getElementById("qaExport").addEventListener("click", () => {
    if (!isAdmin()) return showToast("Only administrators can export reports.");
    exportCSV();
  });

  function handleAuthNavClick(e) {
    if (session) {
      e.preventDefault();
      try {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
      } catch (_) {}
      window.location.href = "auth.html";
    }
  }
  document.getElementById("authActionBtn").addEventListener("click", handleAuthNavClick);
  document.getElementById("topbarAuthBtn").addEventListener("click", handleAuthNavClick);

  document.getElementById("quickRemindAdminBtn").addEventListener("click", () => {
    const waitingAdmin = state.requests.filter((r) => r.status === "Pending" && !r.adminResponded);
    if (!waitingAdmin.length) {
      showToast("No requests waiting for administrator response.");
      return;
    }
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    waitingAdmin.forEach((r) => {
      r.reminderCount = (r.reminderCount || 0) + 1;
      r.lastRemindedAt = timeStr;
      state.notifications.unshift({
        title: `Admin response reminder: #${r.id} — ${r.title}`,
        time: `Sent at ${timeStr}`,
        type: "reminder",
        unread: true,
        ticketId: r.id
      });
    });
    state.notifUnread = true;
    saveState();
    renderAll();
    showToast(`Notified administrators about ${waitingAdmin.length} pending request(s)!`);
  });

  document.getElementById("notifBtn").addEventListener("click", () => {
    const panel = document.getElementById("notifPanel");
    panel.hidden = !panel.hidden;
  });

  document.getElementById("markReadBtn").addEventListener("click", () => {
    state.notifUnread = false;
    saveState();
    updateKPIs();
    document.getElementById("notifPanel").hidden = true;
    showToast("All notifications marked as read");
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    renderLists();
  });

  document.getElementById("dashboardPendingFilters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    pendingChip = chip.dataset.filter;
    e.currentTarget.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderLists();
  });

  document.getElementById("allStatusFilters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    allStatusChip = chip.dataset.status;
    e.currentTarget.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderLists();
  });

  document.getElementById("dashCategoryFilter").addEventListener("change", (e) => {
    dashCategoryFilter = e.target.value;
    renderLists();
  });

  document.getElementById("dashPriorityFilter").addEventListener("change", (e) => {
    dashPriorityFilter = e.target.value;
    renderLists();
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-inline-status-id]");
    if (!sel) return;
    if (!isAdmin()) {
      showToast("Administrator role is required to update ticket status.");
      renderLists();
      return;
    }
    const item = state.requests.find((r) => r.id === sel.dataset.inlineStatusId);
    if (!item) return;
    item.status = sel.value;
    saveState();
    renderAll();
    showToast(`${item.id} updated to ${item.status}`);
  });

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      chartRange = btn.dataset.range;
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderBarChart();
    });
  });

  let modalPhotoDataUrl = "";
  const reqPhotoInput = document.getElementById("reqPhotoInput");
  const modalPhotoPreview = document.getElementById("modalPhotoPreview");
  reqPhotoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !file.type.startsWith("image/")) {
      modalPhotoDataUrl = "";
      modalPhotoPreview.hidden = true;
      modalPhotoPreview.innerHTML = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 800 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        modalPhotoDataUrl = canvas.toDataURL("image/jpeg", 0.72);
        modalPhotoPreview.innerHTML = `<img src="${modalPhotoDataUrl}" alt="Selected photo">`;
        modalPhotoPreview.hidden = false;
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("requestForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nextNum = state.requests.reduce((max, r) => {
      const m = parseInt(String(r.id).replace(/\D/g, ""), 10);
      return Number.isFinite(m) && m > max ? m : max;
    }, 100) + 1;

    const uniqueSuffix = Math.random().toString(36).slice(2, 6).toUpperCase().padStart(4, "0");
    const trackingCode = `TRK-2026-${nextNum}-${uniqueSuffix}`;
    const today = new Date().toISOString().slice(0, 10);

    const newItem = {
      id: `BZ-${nextNum}`,
      trackingCode,
      title: document.getElementById("reqTitle").value.trim(),
      category: document.getElementById("reqCategory").value,
      priority: document.getElementById("reqPriority").value,
      status: "Pending",
      location: document.getElementById("reqLocation").value.trim(),
      reporter: document.getElementById("reqReporter").value.trim(),
      date: today,
      createdAt: new Date().toISOString(),
      description: document.getElementById("reqDesc").value.trim(),
      photos: modalPhotoDataUrl ? [modalPhotoDataUrl] : [],
      timeline: [
        { stage: "Submitted", note: `Request #BZ-${nextNum} logged with code ${trackingCode}.`, time: today }
      ]
    };

    state.requests.unshift(newItem);
    state.notifications.unshift({ title: `New request #${newItem.id}: ${newItem.title}`, time: "Just now" });
    state.notifUnread = true;
    saveState();
    e.target.reset();
    modalPhotoDataUrl = "";
    modalPhotoPreview.hidden = true;
    modalPhotoPreview.innerHTML = "";
    document.getElementById("reqReporter").value = session ? session.name : "Dharshana K.";
    document.getElementById("requestModal").hidden = true;
    renderAll();
    showToast(`Created ${newItem.id} successfully!`);
  });

  document.getElementById("annForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const newAnn = {
      title: document.getElementById("annTitle").value.trim(),
      audience: document.getElementById("annAudience").value,
      date: "Just now",
      body: document.getElementById("annBody").value.trim()
    };
    state.announcements.unshift(newAnn);
    state.notifications.unshift({ title: `Alert posted: ${newAnn.title}`, time: "Just now" });
    state.notifUnread = true;
    saveState();
    e.target.reset();
    document.getElementById("annModal").hidden = true;
    renderAll();
    showToast("Neighborhood alert published!");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("requestModal").hidden = true;
      document.getElementById("annModal").hidden = true;
      document.getElementById("notifPanel").hidden = true;
      document.getElementById("photoLightbox").hidden = true;
      closeMobileSidebar();
    }
  });

  renderAll();
})();
