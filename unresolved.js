(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const PRIO_RANK = { High: 3, Medium: 2, Low: 1 };

  let session = loadSession();
  let state = loadState();
  let filterMode = "all";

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
        if (Array.isArray(parsed.requests)) return parsed;
      }
    } catch (_) {}
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-30" },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31" },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-29" }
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

  function daysOpen(dateStr) {
    const base = new Date(`${dateStr || "2026-12-31"}T08:00:00`).getTime();
    const diff = Math.max(0, Date.now() - base);
    const hrs = Math.round(diff / 3600000);
    if (hrs < 24) return `${Math.max(1, hrs)}h open`;
    return `${Math.floor(hrs / 24)}d open`;
  }

  function render() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    const unresolved = valid.filter((r) => r.status !== "Completed");
    const completed = valid.length - unresolved.length;
    const pct = valid.length ? Math.round((completed / valid.length) * 100) : 100;

    document.getElementById("resolutionPct").textContent = `${pct}% resolved`;
    document.getElementById("resolutionFill").style.width = `${pct}%`;
    document.getElementById("kpiOpen").textContent = unresolved.length;
    document.getElementById("kpiPending").textContent = unresolved.filter((r) => r.status === "Pending").length;
    document.getElementById("kpiProgress").textContent = unresolved.filter((r) => r.status === "In Progress").length;
    document.getElementById("kpiHigh").textContent = unresolved.filter((r) => r.priority === "High").length;

    const q = document.getElementById("unSearch").value.trim().toLowerCase();
    const sort = document.getElementById("unSort").value;

    let list = unresolved.filter((r) => {
      if (filterMode === "Pending" && r.status !== "Pending") return false;
      if (filterMode === "In Progress" && r.status !== "In Progress") return false;
      if (filterMode === "High" && r.priority !== "High") return false;
      if (filterMode === "unassigned" && (r.assignedTo || r.assignedTeam)) return false;
      if (q) {
        return [r.id, r.title, r.category, r.location, r.reporter, r.assignedTeam, r.assignedTo].join(" ").toLowerCase().includes(q);
      }
      return true;
    });

    if (sort === "oldest") list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    else if (sort === "newest") list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    else list.sort((a, b) => (PRIO_RANK[b.priority] || 0) - (PRIO_RANK[a.priority] || 0) || String(a.date).localeCompare(String(b.date)));

    const container = document.getElementById("unList");
    if (!list.length) {
      container.innerHTML = `<div class="empty-box"><strong>All Clear!</strong>No unresolved requests match this filter.</div>`;
      return;
    }

    container.innerHTML = list.map((r) => {
      const cls = r.priority === "High" ? "is-high" : r.status === "In Progress" ? "is-progress" : "";
      const stBadge = r.status === "In Progress" ? "b-progress" : "b-pending";
      return `
        <article class="un-card ${cls}">
          <div class="un-main">
            <div class="un-top">
              <span class="ticket-id">#${esc(r.id)}</span>
              <span class="badge b-cat">${esc(r.category)}</span>
              <span class="badge b-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
              <span class="badge ${stBadge}">${esc(r.status)}</span>
              <span class="badge b-age">${esc(daysOpen(r.date))}</span>
            </div>
            <h2>${esc(r.title)}</h2>
            <p>${esc(r.description || "This issue is still open and awaiting resolution.")}</p>
            <div class="un-meta">
              <span>${esc(r.location)}</span>
              <span>&bull; Reporter: ${esc(r.reporter)}</span>
              <span>&bull; Owner: ${esc(r.assignedTeam || r.assignedTo || "Unassigned")}</span>
            </div>
          </div>
          <div class="un-actions">
            ${isAdmin() && r.status === "Pending" ? `<button type="button" class="btn btn-start btn-sm" data-start="${esc(r.id)}">Start Work</button>` : ""}
            ${isAdmin() ? `<button type="button" class="btn btn-teal btn-sm" data-resolve="${esc(r.id)}">Mark Resolved</button>` : ""}
            <button type="button" class="btn btn-warn btn-sm" data-remind="${esc(r.id)}">Remind Admin</button>
            <a href="track.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Track &rarr;</a>
          </div>
        </article>
      `;
    }).join("");
  }

  document.getElementById("unSearch").addEventListener("input", render);
  document.getElementById("unSort").addEventListener("change", render);

  document.getElementById("unFilters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    filterMode = chip.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const startBtn = e.target.closest("[data-start]");
    if (startBtn) {
      const r = state.requests.find((x) => x.id === startBtn.dataset.start);
      if (!r) return;
      r.status = "In Progress";
      r.adminResponded = true;
      saveState();
      render();
      toast(`#${r.id} moved to In Progress`);
      return;
    }
    const resBtn = e.target.closest("[data-resolve]");
    if (resBtn) {
      const r = state.requests.find((x) => x.id === resBtn.dataset.resolve);
      if (!r) return;
      r.status = "Completed";
      r.adminResponded = true;
      r.resolvedBy = session ? session.name : "Community Admin";
      if (!Array.isArray(r.timeline)) r.timeline = [];
      r.timeline.push({ stage: "Completed", note: `Resolved from Unresolved Queue by ${r.resolvedBy}.`, time: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) });
      saveState();
      render();
      toast(`#${r.id} resolved and cleared from Unresolved Queue!`);
      return;
    }
    const remBtn = e.target.closest("[data-remind]");
    if (remBtn) {
      const r = state.requests.find((x) => x.id === remBtn.dataset.remind);
      if (!r) return;
      if (!Array.isArray(state.notifications)) state.notifications = [];
      state.notifications.unshift({ title: `Unresolved reminder: #${r.id} — ${r.title}`, time: "Just now", type: "reminder", unread: true });
      state.notifUnread = true;
      saveState();
      toast(`Reminder sent for unresolved #${r.id}`);
    }
  });

  render();
})();
