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

  let session = loadSession();
  let admins = loadAdmins();
  let state = loadState();
  let selectedIds = new Set();
  let filterAdminName = null;
  let activeReviewId = null;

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

  function loadAdmins() {
    try {
      const raw = localStorage.getItem(ADMINS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    try { localStorage.setItem(ADMINS_KEY, JSON.stringify(DEFAULT_ADMINS)); } catch (_) {}
    return structuredClone(DEFAULT_ADMINS);
  }

  function saveAdmins() {
    try { localStorage.setItem(ADMINS_KEY, JSON.stringify(admins)); } catch (_) {}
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
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", description: "LED lamp flickers continuously after 7 PM." },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", assignedTo: "Meera Nair", adminResponded: true, description: "Booster pump check in progress." },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-30", description: "Blind spot near bikes after rain." },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", date: "2026-12-29", assignedTo: "Suresh Babu", adminResponded: true, description: "Emergency buzzer tested." }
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

  function assigneeOptionsHtml(currentVal) {
    return `<option value="">Unassigned</option>` + admins.map((a) =>
      `<option value="${esc(a.name)}"${currentVal === a.name ? " selected" : ""}>${esc(a.name)} (${esc(a.dept)})</option>`
    ).join("");
  }

  function addTimelineEntry(req, stage, note) {
    if (!Array.isArray(req.timeline)) req.timeline = [];
    req.timeline.push({
      stage,
      note,
      time: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
    });
  }

  function getFiltered() {
    const q = document.getElementById("adminSearch").value.trim().toLowerCase();
    const af = document.getElementById("assignFilter").value;
    const sf = document.getElementById("statusFilter").value;

    return state.requests.filter((r) => {
      if (filterAdminName && r.assignedTo !== filterAdminName) return false;
      if (af === "unassigned" && r.assignedTo) return false;
      if (af === "assigned" && !r.assignedTo) return false;
      if (sf !== "all" && r.status !== sf) return false;
      if (q) {
        const hay = [r.id, r.title, r.category, r.location, r.assignedTo, r.reporter].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function render() {
    const all = state.requests;
    const unassigned = all.filter((r) => !r.assignedTo && r.status !== "Completed").length;
    const inProg = all.filter((r) => r.status === "In Progress").length;
    const completed = all.filter((r) => r.status === "Completed").length;
    const rate = all.length ? Math.round((completed / all.length) * 100) : 0;

    document.getElementById("kpiTotal").textContent = all.length;
    document.getElementById("kpiUnassigned").textContent = unassigned;
    document.getElementById("kpiInProgress").textContent = inProg;
    document.getElementById("kpiCompleted").textContent = completed;
    document.getElementById("kpiRate").textContent = `${rate}% resolution rate`;

    // Bulk assignee dropdown
    document.getElementById("bulkAssignee").innerHTML = assigneeOptionsHtml("");

    // Team Roster
    document.getElementById("teamCount").textContent = admins.length;
    document.getElementById("teamList").innerHTML = admins.map((a) => {
      const assigned = all.filter((r) => r.assignedTo === a.name);
      const active = assigned.filter((r) => r.status !== "Completed").length;
      const isSelected = filterAdminName === a.name;
      return `
        <button type="button" class="admin-card${isSelected ? " active" : ""}" data-filter-admin="${esc(a.name)}">
          <div class="avatar">${esc(a.initials || makeInitials(a.name))}</div>
          <div class="admin-info">
            <strong>${esc(a.name)}</strong>
            <small>${esc(a.dept)}</small>
          </div>
          <div class="admin-load">${active} open<br><small style="font-weight:600;color:#64748B">${assigned.length} total</small></div>
        </button>
      `;
    }).join("") + (filterAdminName ? `<button type="button" class="btn btn-ghost btn-sm" id="clearAdminFilterBtn">Clear Admin Filter</button>` : "");

    // Table
    const rows = getFiltered();
    const disabledAttr = isAdmin() ? "" : " disabled";
    const tbody = document.getElementById("adminTableBody");
    tbody.innerHTML = rows.length
      ? rows.map((r) => {
          const stCls = r.status === "Completed" ? "st-completed" : r.status === "In Progress" ? "st-progress" : "st-pending";
          const checked = selectedIds.has(r.id) ? " checked" : "";
          return `
            <tr>
              <td><input type="checkbox" data-select-id="${esc(r.id)}"${checked}${disabledAttr} aria-label="Select ${esc(r.id)}"></td>
              <td>
                <span class="ticket-id">#${esc(r.id)}</span>
                <div class="ticket-title">${esc(r.title)}</div>
                <div class="sub-meta">${esc(r.location)} &bull; By ${esc(r.reporter)}</div>
              </td>
              <td>
                <span class="badge badge-cat">${esc(r.category)}</span>
                <span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
              </td>
              <td>
                <select class="cell-select${r.assignedTo ? "" : " unassigned"}" data-assign-id="${esc(r.id)}"${disabledAttr}>
                  ${assigneeOptionsHtml(r.assignedTo || "")}
                </select>
              </td>
              <td>
                <select class="cell-select ${stCls}" data-status-id="${esc(r.id)}"${disabledAttr}>
                  <option value="Pending"${r.status === "Pending" ? " selected" : ""}>Pending</option>
                  <option value="In Progress"${r.status === "In Progress" ? " selected" : ""}>In Progress</option>
                  <option value="Completed"${r.status === "Completed" ? " selected" : ""}>Completed</option>
                </select>
              </td>
              <td><button type="button" class="btn btn-outline btn-sm" data-review-id="${esc(r.id)}">Review</button></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="6" class="empty-box">No requests match your current filters.</td></tr>`;

    // Bulk bar
    const bulkBar = document.getElementById("bulkBar");
    bulkBar.hidden = selectedIds.size === 0 || !isAdmin();
    document.getElementById("selectedCount").textContent = `${selectedIds.size} selected`;
  }

  function openReview(id) {
    const r = state.requests.find((x) => x.id === id);
    if (!r) return;
    activeReviewId = id;
    document.getElementById("reviewId").textContent = `#${r.id} ${r.trackingCode ? "• " + r.trackingCode : ""}`;
    document.getElementById("reviewTitle").textContent = r.title;
    document.getElementById("reviewDesc").textContent = r.description || "No detailed description provided.";
    document.getElementById("reviewMeta").innerHTML = `
      <div><small>Category</small><strong>${esc(r.category)}</strong></div>
      <div><small>Location</small><strong>${esc(r.location)}</strong></div>
      <div><small>Reported By</small><strong>${esc(r.reporter)}</strong></div>
      <div><small>Submitted</small><strong>${esc(r.date)}</strong></div>
    `;

    const photosEl = document.getElementById("reviewPhotos");
    if (Array.isArray(r.photos) && r.photos.length) {
      photosEl.hidden = false;
      photosEl.innerHTML = r.photos.map((p) => `<img src="${p}" alt="Ticket attachment">`).join("");
    } else {
      photosEl.hidden = true;
      photosEl.innerHTML = "";
    }

    document.getElementById("revAssignee").innerHTML = assigneeOptionsHtml(r.assignedTo || "");
    document.getElementById("revPriority").value = r.priority || "Medium";
    document.getElementById("revStatus").value = r.status || "Pending";
    document.getElementById("revDueDate").value = r.dueDate || "";
    document.getElementById("revNote").value = r.adminNote || "";
    document.getElementById("revTrackLink").href = `track.html?id=${encodeURIComponent(r.id)}`;
    document.getElementById("reviewModal").hidden = false;
  }

  function exportCSV() {
    const cols = ["ID", "Title", "Category", "Priority", "Status", "AssignedTo", "Location", "Reporter", "Date", "AdminNote"];
    const lines = [
      cols.join(","),
      ...state.requests.map((r) => [
        r.id, r.title, r.category, r.priority, r.status, r.assignedTo || "Unassigned",
        r.location, r.reporter, r.date, r.adminNote || ""
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bizora-admin-management-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Exported bizora-admin-management-report.csv");
  }

  // Role indicator
  const pill = document.getElementById("rolePill");
  if (!isAdmin()) {
    pill.textContent = `${session.name} (Resident)`;
    pill.classList.add("resident");
    document.getElementById("residentWarning").hidden = false;
    document.getElementById("addAdminBtn").disabled = true;
  } else {
    pill.textContent = session ? `${session.name} (Admin)` : "Demo Admin Mode";
  }

  document.getElementById("switchDemoAdminBtn").addEventListener("click", () => {
    const adminSession = { id: "USR-ADM-1", name: "Dharshana K.", email: "admin@bizora.app", role: "administrator", unitOrDept: "Community Admin", initials: "DK" };
    localStorage.setItem(SESSION_KEY, JSON.stringify(adminSession));
    window.location.reload();
  });

  // Search & filters
  ["adminSearch", "assignFilter", "statusFilter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", render);
    document.getElementById(id).addEventListener("change", render);
  });

  document.getElementById("selectAllChk").addEventListener("change", (e) => {
    const visible = getFiltered();
    if (e.target.checked) visible.forEach((r) => selectedIds.add(r.id));
    else visible.forEach((r) => selectedIds.delete(r.id));
    render();
  });

  document.addEventListener("change", (e) => {
    const chk = e.target.closest("[data-select-id]");
    if (chk) {
      if (chk.checked) selectedIds.add(chk.dataset.selectId);
      else selectedIds.delete(chk.dataset.selectId);
      render();
      return;
    }

    const assignSel = e.target.closest("[data-assign-id]");
    if (assignSel && isAdmin()) {
      const req = state.requests.find((r) => r.id === assignSel.dataset.assignId);
      if (!req) return;
      req.assignedTo = assignSel.value;
      req.adminResponded = Boolean(assignSel.value) || req.adminResponded;
      addTimelineEntry(req, "Assigned", assignSel.value ? `Assigned to ${assignSel.value}.` : "Marked unassigned.");
      if (!Array.isArray(state.notifications)) state.notifications = [];
      if (assignSel.value) {
        state.notifications.unshift({ title: `#${req.id} assigned to ${assignSel.value}`, time: "Just now", type: "status", unread: true });
        state.notifUnread = true;
      }
      saveState();
      render();
      toast(assignSel.value ? `#${req.id} assigned to ${assignSel.value}` : `#${req.id} unassigned`);
      return;
    }

    const stSel = e.target.closest("[data-status-id]");
    if (stSel && isAdmin()) {
      const req = state.requests.find((r) => r.id === stSel.dataset.statusId);
      if (!req) return;
      req.status = stSel.value;
      req.adminResponded = req.status !== "Pending" || req.adminResponded;
      addTimelineEntry(req, req.status, `Status updated to ${req.status} by administrator.`);
      saveState();
      render();
      toast(`#${req.id} moved to ${req.status}`);
    }
  });

  document.addEventListener("click", (e) => {
    const adminBtn = e.target.closest("[data-filter-admin]");
    if (adminBtn) {
      filterAdminName = filterAdminName === adminBtn.dataset.filterAdmin ? null : adminBtn.dataset.filterAdmin;
      render();
      return;
    }
    if (e.target.id === "clearAdminFilterBtn") {
      filterAdminName = null;
      render();
      return;
    }
    const revBtn = e.target.closest("[data-review-id]");
    if (revBtn) {
      openReview(revBtn.dataset.reviewId);
      return;
    }
    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.close).hidden = true;
      return;
    }
    if (e.target.classList.contains("modal-backdrop")) e.target.hidden = true;
  });

  // Bulk actions
  document.getElementById("bulkAssignBtn").addEventListener("click", () => {
    const assignee = document.getElementById("bulkAssignee").value;
    if (!assignee) return toast("Select an administrator first.");
    let count = 0;
    state.requests.forEach((r) => {
      if (selectedIds.has(r.id)) {
        r.assignedTo = assignee;
        r.adminResponded = true;
        addTimelineEntry(r, "Assigned", `Bulk assigned to ${assignee}.`);
        count++;
      }
    });
    selectedIds.clear();
    document.getElementById("selectAllChk").checked = false;
    saveState();
    render();
    toast(`Assigned ${count} request(s) to ${assignee}`);
  });

  document.getElementById("bulkCompleteBtn").addEventListener("click", () => {
    let count = 0;
    state.requests.forEach((r) => {
      if (selectedIds.has(r.id)) {
        r.status = "Completed";
        r.adminResponded = true;
        addTimelineEntry(r, "Completed", "Marked completed via admin bulk action.");
        count++;
      }
    });
    selectedIds.clear();
    document.getElementById("selectAllChk").checked = false;
    saveState();
    render();
    toast(`Marked ${count} request(s) as Completed`);
  });

  // Review form submit
  document.getElementById("reviewForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return toast("Administrator role required.");
    const req = state.requests.find((r) => r.id === activeReviewId);
    if (!req) return;
    req.assignedTo = document.getElementById("revAssignee").value;
    req.priority = document.getElementById("revPriority").value;
    req.status = document.getElementById("revStatus").value;
    req.dueDate = document.getElementById("revDueDate").value;
    req.adminNote = document.getElementById("revNote").value.trim();
    req.adminResponded = true;
    addTimelineEntry(req, "Reviewed", req.adminNote || `Updated to ${req.status} (${req.assignedTo || "Unassigned"}).`);
    saveState();
    document.getElementById("reviewModal").hidden = true;
    render();
    toast(`Saved review changes for #${req.id}`);
  });

  document.getElementById("deleteTicketBtn").addEventListener("click", () => {
    if (!isAdmin() || !activeReviewId) return;
    state.requests = state.requests.filter((r) => r.id !== activeReviewId);
    selectedIds.delete(activeReviewId);
    saveState();
    document.getElementById("reviewModal").hidden = true;
    render();
    toast(`Deleted ticket #${activeReviewId}`);
  });

  // Add Administrator
  document.getElementById("addAdminBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    document.getElementById("addAdminModal").hidden = false;
    document.getElementById("newAdminName").focus();
  });

  document.getElementById("addAdminForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("newAdminName").value.trim();
    const dept = document.getElementById("newAdminDept").value;
    const email = document.getElementById("newAdminEmail").value.trim();
    if (!name || !email) return;
    admins.push({ id: `ADM-${Date.now()}`, name, dept, email, initials: makeInitials(name) });
    saveAdmins();
    e.target.reset();
    document.getElementById("addAdminModal").hidden = true;
    render();
    toast(`Added ${name} (${dept}) to administrators team!`);
  });

  document.getElementById("exportReportBtn").addEventListener("click", exportCSV);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("reviewModal").hidden = true;
      document.getElementById("addAdminModal").hidden = true;
    }
  });

  render();
})();
