(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };
  const STATUS_RANK = { Pending: 1, "In Progress": 2, Completed: 3 };

  let session = loadSession();
  let state = loadState();
  let layout = "table";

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
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", description: "LED lamp flickers continuously after 7 PM near the pedestrian entry." },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", description: "Booster pump inspection assigned to technician Ravi." },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-30", description: "East lane camera shifted after windy rain; blind spot near bikes." },
        { id: "BZ-104", title: "Garden Walkway Sweeping & Waste Pickup", category: "Cleanliness", priority: "Medium", status: "In Progress", location: "Central Park Trail", reporter: "Priya Menon", date: "2026-12-30", description: "Extra fallen leaves and picnic bin clearance requested." },
        { id: "BZ-105", title: "Clubhouse Wi-Fi Router Reset", category: "Community", priority: "Low", status: "Pending", location: "Clubhouse Hall", reporter: "Karthik Raj", date: "2026-12-29", description: "Intermittent signal drops during evening study sessions." },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", date: "2026-12-29", description: "Emergency buzzer tested and connected to guard desk." }
      ],
      notifications: [],
      notifUnread: false
    };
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

  function statusControlMarkup(item) {
    const sc = statusClass(item.status);
    if (!isAdmin()) {
      return `<span class="badge badge-${sc}">${esc(item.status)}</span>`;
    }
    return `
      <select class="status-select st-${sc}" data-status-id="${esc(item.id)}" aria-label="Change status for ${esc(item.id)}">
        <option value="Pending"${item.status === "Pending" ? " selected" : ""}>Pending</option>
        <option value="In Progress"${item.status === "In Progress" ? " selected" : ""}>In Progress</option>
        <option value="Completed"${item.status === "Completed" ? " selected" : ""}>Completed</option>
      </select>
    `;
  }

  function getFilteredSorted() {
    const q = document.getElementById("searchBox").value.trim().toLowerCase();
    const st = document.getElementById("statusFilter").value;
    const cat = document.getElementById("categoryFilter").value;
    const prio = document.getElementById("priorityFilter").value;
    const sort = document.getElementById("sortFilter").value;

    let list = state.requests.filter((r) => {
      if (st !== "all" && r.status !== st) return false;
      if (cat !== "all" && r.category !== cat) return false;
      if (prio !== "all" && r.priority !== prio) return false;
      if (q) {
        const hay = [r.id, r.title, r.description, r.category, r.location, r.reporter, r.priority, r.status]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "oldest") {
      list.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
    } else if (sort === "priority") {
      list.sort((a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0));
    } else if (sort === "status") {
      list.sort((a, b) => (STATUS_RANK[a.status] || 0) - (STATUS_RANK[b.status] || 0));
    } else {
      list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    }
    return list;
  }

  function render() {
    const all = state.requests;
    const pending = all.filter((r) => r.status === "Pending").length;
    const inProg = all.filter((r) => r.status === "In Progress").length;
    const done = all.filter((r) => r.status === "Completed").length;

    document.getElementById("statTotal").textContent = all.length;
    document.getElementById("statPending").textContent = pending;
    document.getElementById("statProgress").textContent = inProg;
    document.getElementById("statCompleted").textContent = done;

    const currentStatus = document.getElementById("statusFilter").value;
    document.querySelectorAll("[data-quick-status]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.quickStatus === currentStatus);
    });

    const filtered = getFilteredSorted();
    document.getElementById("resultsCount").textContent = `Showing ${filtered.length} of ${all.length} requests`;

    // Table
    const tbody = document.getElementById("tableBody");
    tbody.innerHTML = filtered.length
      ? filtered.map((r) => {
          const photoTag = Array.isArray(r.photos) && r.photos.length
            ? `<span class="thumb-dot">${r.photos.length} photo${r.photos.length > 1 ? "s" : ""}</span>`
            : "";
          return `
            <tr>
              <td><span class="req-id">${esc(r.id)}</span></td>
              <td>
                <button type="button" class="req-title-btn" data-detail-id="${esc(r.id)}">${esc(r.title)}</button>${photoTag}
                <div class="sub-meta">${esc(r.reporter)} &bull; ${esc(r.date)}</div>
              </td>
              <td><span class="badge badge-cat">${esc(r.category)}</span></td>
              <td>${esc(r.location)}</td>
              <td><span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span></td>
              <td>${statusControlMarkup(r)}</td>
              <td><button type="button" class="btn btn-ghost btn-sm" data-detail-id="${esc(r.id)}">View</button></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="7" class="empty-box">No community requests match your search or filter criteria.</td></tr>`;

    // Cards
    const cards = document.getElementById("cardsView");
    cards.innerHTML = filtered.length
      ? filtered.map((r) => {
          const thumbs = Array.isArray(r.photos) && r.photos.length
            ? `<div class="req-card-thumbs">${r.photos.map((p) => `<img src="${p}" alt="Attached photo">`).join("")}</div>`
            : "";
          return `
            <article class="req-card">
              <div class="req-card-top">
                <span class="req-id">${esc(r.id)}</span>
                <span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
              </div>
              <h3>${esc(r.title)}</h3>
              <p>${esc(r.description || "No description provided.")}</p>
              ${thumbs}
              <div class="sub-meta"><span class="badge badge-cat">${esc(r.category)}</span> &bull; ${esc(r.location)}</div>
              <div class="req-card-foot">
                ${statusControlMarkup(r)}
                <button type="button" class="btn btn-ghost btn-sm" data-detail-id="${esc(r.id)}">Details</button>
              </div>
            </article>
          `;
        }).join("")
      : `<div class="card empty-box">No community requests match your search or filter criteria.</div>`;

    document.getElementById("tableView").hidden = layout !== "table";
    document.getElementById("cardsView").hidden = layout !== "cards";
  }

  function updateStatus(id, newStatus) {
    if (!isAdmin()) {
      toast("Only administrators can change request status.");
      render();
      return;
    }
    const item = state.requests.find((r) => r.id === id);
    if (!item || item.status === newStatus) return;
    item.status = newStatus;
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({ title: `${id} status changed to ${newStatus}`, time: "Just now" });
    state.notifUnread = true;
    saveState();
    toast(`${id} updated to ${newStatus}`);
    render();
  }

  function openDetail(id) {
    const item = state.requests.find((r) => r.id === id);
    if (!item) return;

    document.getElementById("detailId").textContent = `#${item.id}`;
    document.getElementById("detailTitle").textContent = item.title;
    document.getElementById("detailDesc").textContent = item.description || "No description provided.";
    document.getElementById("detailMeta").innerHTML = `
      <div><small>Category</small><strong>${esc(item.category)}</strong></div>
      <div><small>Priority</small><strong>${esc(item.priority)}</strong></div>
      <div><small>Location</small><strong>${esc(item.location)}</strong></div>
      <div><small>Reported By</small><strong>${esc(item.reporter)} (${esc(item.date)})</strong></div>
    `;

    const photosEl = document.getElementById("detailPhotos");
    if (Array.isArray(item.photos) && item.photos.length) {
      photosEl.hidden = false;
      photosEl.innerHTML = item.photos.map((p) => `<img src="${p}" alt="Request photo">`).join("");
    } else {
      photosEl.hidden = true;
      photosEl.innerHTML = "";
    }

    document.getElementById("detailStatusBar").innerHTML = `
      <span>Current Status</span>
      ${statusControlMarkup(item)}
    `;
    document.getElementById("detailModal").hidden = false;
  }

  // Role badge
  const rolePill = document.getElementById("rolePill");
  if (session) {
    rolePill.textContent = `${session.name} (${session.role === "administrator" ? "Admin" : "Resident"})`;
    rolePill.classList.toggle("admin", session.role === "administrator");
  } else {
    rolePill.textContent = "Sign In";
  }
  document.getElementById("roleHint").textContent = isAdmin()
    ? "Admin mode: inline status changes enabled"
    : "Resident mode: view & track status (read-only)";

  // Listeners
  ["searchBox", "statusFilter", "categoryFilter", "priorityFilter", "sortFilter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", render);
    document.getElementById(id).addEventListener("change", render);
  });

  document.querySelectorAll("[data-quick-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("statusFilter").value = btn.dataset.quickStatus;
      render();
    });
  });

  document.querySelectorAll("[data-layout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      layout = btn.dataset.layout;
      document.querySelectorAll("[data-layout]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      render();
    });
  });

  document.getElementById("resetFiltersBtn").addEventListener("click", () => {
    document.getElementById("searchBox").value = "";
    document.getElementById("statusFilter").value = "all";
    document.getElementById("categoryFilter").value = "all";
    document.getElementById("priorityFilter").value = "all";
    document.getElementById("sortFilter").value = "newest";
    render();
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-status-id]");
    if (sel) {
      updateStatus(sel.dataset.statusId, sel.value);
    }
  });

  document.addEventListener("click", (e) => {
    const detailBtn = e.target.closest("[data-detail-id]");
    if (detailBtn) {
      openDetail(detailBtn.dataset.detailId);
      return;
    }
    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.close).hidden = true;
      return;
    }
    if (e.target.classList.contains("modal-backdrop")) {
      e.target.hidden = true;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.getElementById("detailModal").hidden = true;
  });

  render();
})();
