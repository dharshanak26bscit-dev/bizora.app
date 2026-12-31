(() => {
  const STATE_KEY = "bizora_dashboard_state_v1";
  const RN_KEY = "bizora_resident_notifications_v1";
  const SESSION_KEY = "bizora_session_v1";

  const SEED_ANNS = [
    {
      id: "ANN-1",
      title: "New Year Eve Community Gathering at Amphitheatre",
      category: "Community Event",
      audience: "All Blocks",
      effective: "Dec 31, 2026 • 7:30 PM",
      date: "Dec 31, 2026",
      author: "Dharshana K.",
      pinned: true,
      ackBy: ["Meera Nair", "Arun Prasad", "Priya Menon"],
      body: "Join neighbors at the Amphitheatre from 7:30 PM onwards for music, hot snacks, kids activities, and the countdown!"
    },
    {
      id: "ANN-2",
      title: "Scheduled Generator Load Test — Brief Flicker",
      category: "Urgent Alert",
      audience: "Block A & B",
      effective: "Jan 2, 2027 • 11:00 AM – 11:20 AM",
      date: "Dec 30, 2026",
      author: "Arun Prasad",
      pinned: true,
      ackBy: ["Suresh Babu"],
      body: "Backup DG load testing runs for 20 minutes. Please save computer work and avoid using lifts during the switchover."
    },
    {
      id: "ANN-3",
      title: "Updated Recycling Segregation Bins Placed in Lobbies",
      category: "Policy Update",
      audience: "All Blocks",
      effective: "Effective Immediately",
      date: "Dec 28, 2026",
      author: "Priya Menon",
      pinned: false,
      ackBy: ["Divya Krishnan", "Karthik Raj"],
      body: "Blue bins for dry recyclables and green bins for wet organic waste are now positioned near every lobby entrance."
    },
    {
      id: "ANN-4",
      title: "West Gate Evening Pedestrian Safety Advisory",
      category: "Safety Notice",
      audience: "All Blocks",
      effective: "Until Jan 5, 2027",
      date: "Dec 27, 2026",
      author: "Suresh Babu",
      pinned: false,
      ackBy: [],
      body: "Please use the illuminated central footpath after 7 PM while Gate 1 streetlight relay repairs are completed."
    }
  ];

  let session = loadJson(SESSION_KEY, null, true);
  let state = loadState();
  let catFilter = "all";
  let editingId = null;

  function loadJson(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function currentName() {
    return session ? session.name : "Community Member";
  }

  function loadState() {
    const parsed = loadJson(STATE_KEY, null);
    const data = (parsed && typeof parsed === "object") ? parsed : { requests: [], notifications: [], notifUnread: false };
    if (!Array.isArray(data.announcements) || !data.announcements.length) {
      data.announcements = structuredClone(SEED_ANNS);
    } else {
      data.announcements.forEach((a, idx) => {
        if (!a.id) a.id = `ANN-LEGACY-${idx}`;
        if (!a.category) a.category = "Community Event";
        if (!Array.isArray(a.ackBy)) a.ackBy = [];
      });
    }
    try { localStorage.setItem(STATE_KEY, JSON.stringify(data)); } catch (_) {}
    return data;
  }

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function mirrorToResidentInbox(ann) {
    const inbox = loadJson(RN_KEY, []);
    if (!Array.isArray(inbox)) return;
    inbox.unshift({
      id: `rn-ann-${Date.now()}`,
      kind: "announcement",
      title: ann.title,
      body: `${ann.audience}: ${ann.body}`,
      time: "Just now",
      unread: true,
      href: "announcements.html"
    });
    try { localStorage.setItem(RN_KEY, JSON.stringify(inbox)); } catch (_) {}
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

  function catBadgeClass(cat) {
    if (cat === "Urgent Alert") return "b-urgent";
    if (cat === "Maintenance") return "b-maint";
    if (cat === "Safety Notice") return "b-safety";
    if (cat === "Policy Update") return "b-policy";
    return "b-event";
  }

  function cardMarkup(a) {
    const me = currentName();
    const acked = (a.ackBy || []).includes(me);
    const isUrgent = a.category === "Urgent Alert";
    const adminBtns = isAdmin()
      ? `<div class="admin-btns">
           <button type="button" class="btn btn-ghost btn-sm" data-pin="${esc(a.id)}">${a.pinned ? "Unpin" : "Pin"}</button>
           <button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(a.id)}">Edit</button>
           <button type="button" class="btn btn-danger btn-sm" data-del="${esc(a.id)}">Delete</button>
         </div>`
      : "";

    return `
      <article class="ann-card${a.pinned ? " is-pinned" : ""}${isUrgent ? " is-urgent" : ""}">
        <div class="ann-top">
          <div class="badge-row">
            ${a.pinned ? `<span class="badge b-pin">Pinned</span>` : ""}
            <span class="badge ${catBadgeClass(a.category)}">${esc(a.category)}</span>
            <span class="badge b-aud">${esc(a.audience || "All Blocks")}</span>
          </div>
          <small style="color:#64748B;font-size:0.72rem">${esc(a.date || "Recent")}</small>
        </div>

        <h2>${esc(a.title)}</h2>
        ${a.effective ? `<div class="ann-effective">${esc(a.effective)}</div>` : ""}
        <p>${esc(a.body)}</p>

        <div class="ann-meta">
          <span>Posted by <strong>${esc(a.author || "Administrator")}</strong></span>
          ${a.expiry ? `<span>&bull; Valid until ${esc(a.expiry)}</span>` : ""}
        </div>

        <div class="ann-foot">
          <button type="button" class="btn btn-ack btn-sm${acked ? " done" : ""}" data-ack="${esc(a.id)}">
            ${acked ? "Acknowledged ✓" : "Got It"} (${(a.ackBy || []).length})
          </button>
          ${adminBtns}
        </div>
      </article>
    `;
  }

  function render() {
    const all = state.announcements;
    document.getElementById("kpiTotal").textContent = all.length;
    document.getElementById("kpiPinned").textContent = all.filter((a) => a.pinned).length;
    document.getElementById("kpiUrgent").textContent = all.filter((a) => a.category === "Urgent Alert").length;
    document.getElementById("kpiAck").textContent = all.reduce((sum, a) => sum + (a.ackBy?.length || 0), 0);

    const q = document.getElementById("annSearch").value.trim().toLowerCase();
    const aud = document.getElementById("audFilter").value;
    const pinnedOnly = document.getElementById("pinnedOnlyToggle").checked;

    const filtered = all.filter((a) => {
      if (catFilter !== "all" && a.category !== catFilter) return false;
      if (aud !== "all" && !String(a.audience || "").includes(aud) && a.audience !== "All Blocks") return false;
      if (pinnedOnly && !a.pinned) return false;
      if (q) return `${a.title} ${a.body} ${a.category} ${a.audience} ${a.author}`.toLowerCase().includes(q);
      return true;
    });

    const pinned = filtered.filter((a) => a.pinned);
    const regular = filtered.filter((a) => !a.pinned);

    const pinnedSec = document.getElementById("pinnedSection");
    if (pinned.length && !pinnedOnly) {
      pinnedSec.hidden = false;
      document.getElementById("pinnedGrid").innerHTML = pinned.map(cardMarkup).join("");
      document.getElementById("regularSecLabel").textContent = "More Announcements";
      document.getElementById("annGrid").innerHTML = regular.length
        ? regular.map(cardMarkup).join("")
        : `<div class="empty-box">No additional announcements match this filter.</div>`;
    } else {
      pinnedSec.hidden = true;
      document.getElementById("regularSecLabel").textContent = pinnedOnly ? "Pinned Announcements" : "All Announcements";
      document.getElementById("annGrid").innerHTML = filtered.length
        ? filtered.map(cardMarkup).join("")
        : `<div class="empty-box">No announcements match your filters.</div>`;
    }
  }

  function openModal(item = null) {
    if (!isAdmin()) return toast("Only administrators can publish or edit announcements.");
    editingId = item ? item.id : null;
    document.getElementById("annModalTitle").textContent = item ? "Edit Announcement" : "Publish Neighborhood Announcement";
    document.getElementById("annSubmitBtn").textContent = item ? "Save Changes" : "Publish Broadcast";
    document.getElementById("annTitle").value = item ? item.title : "";
    document.getElementById("annCategory").value = item ? item.category : "Urgent Alert";
    document.getElementById("annAudience").value = item ? (item.audience || "All Blocks") : "All Blocks";
    document.getElementById("annEffective").value = item ? (item.effective || "") : "";
    document.getElementById("annExpiry").value = item ? (item.expiry || "") : "";
    document.getElementById("annBody").value = item ? item.body : "";
    document.getElementById("annPinned").checked = item ? Boolean(item.pinned) : false;
    document.getElementById("annModal").hidden = false;
    document.getElementById("annTitle").focus();
  }

  // Role badge
  const pill = document.getElementById("rolePill");
  if (!isAdmin()) {
    pill.textContent = `${session.name} (Resident)`;
    pill.classList.add("resident");
    document.getElementById("newAnnBtn").style.display = "none";
  } else {
    pill.textContent = session ? `${session.name} (Admin)` : "Demo Admin Mode";
  }

  // Listeners
  document.getElementById("newAnnBtn").addEventListener("click", () => openModal(null));
  document.getElementById("closeAnnBtn").addEventListener("click", () => { document.getElementById("annModal").hidden = true; });
  document.getElementById("cancelAnnBtn").addEventListener("click", () => { document.getElementById("annModal").hidden = true; });
  document.getElementById("annModal").addEventListener("click", (e) => {
    if (e.target.id === "annModal") document.getElementById("annModal").hidden = true;
  });

  document.getElementById("annSearch").addEventListener("input", render);
  document.getElementById("audFilter").addEventListener("change", render);
  document.getElementById("pinnedOnlyToggle").addEventListener("change", render);

  document.getElementById("catChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    catFilter = chip.dataset.cat;
    document.querySelectorAll("[data-cat]").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const ack = e.target.closest("[data-ack]");
    if (ack) {
      const a = state.announcements.find((x) => x.id === ack.dataset.ack);
      if (!a) return;
      if (!Array.isArray(a.ackBy)) a.ackBy = [];
      const me = currentName();
      const idx = a.ackBy.indexOf(me);
      if (idx >= 0) a.ackBy.splice(idx, 1);
      else a.ackBy.push(me);
      saveState();
      render();
      return;
    }
    const pin = e.target.closest("[data-pin]");
    if (pin && isAdmin()) {
      const a = state.announcements.find((x) => x.id === pin.dataset.pin);
      if (!a) return;
      a.pinned = !a.pinned;
      saveState();
      render();
      toast(a.pinned ? "Announcement pinned to top" : "Announcement unpinned");
      return;
    }
    const ed = e.target.closest("[data-edit]");
    if (ed && isAdmin()) {
      const a = state.announcements.find((x) => x.id === ed.dataset.edit);
      if (a) openModal(a);
      return;
    }
    const del = e.target.closest("[data-del]");
    if (del && isAdmin()) {
      state.announcements = state.announcements.filter((x) => x.id !== del.dataset.del);
      saveState();
      render();
      toast("Announcement deleted");
    }
  });

  document.getElementById("annForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const payload = {
      title: document.getElementById("annTitle").value.trim(),
      category: document.getElementById("annCategory").value,
      audience: document.getElementById("annAudience").value,
      effective: document.getElementById("annEffective").value.trim(),
      expiry: document.getElementById("annExpiry").value,
      body: document.getElementById("annBody").value.trim(),
      pinned: document.getElementById("annPinned").checked
    };
    if (!payload.title || !payload.body) return;

    if (editingId) {
      const target = state.announcements.find((x) => x.id === editingId);
      if (target) Object.assign(target, payload);
      toast("Announcement updated!");
    } else {
      const newAnn = {
        id: `ANN-${Date.now()}`,
        ...payload,
        date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
        author: currentName(),
        ackBy: []
      };
      state.announcements.unshift(newAnn);
      if (!Array.isArray(state.notifications)) state.notifications = [];
      state.notifications.unshift({ title: `Announcement: ${newAnn.title}`, time: "Just now", type: "status", unread: true });
      state.notifUnread = true;
      mirrorToResidentInbox(newAnn);
      toast("Announcement published & broadcast to Resident Inbox!");
    }

    saveState();
    e.target.reset();
    document.getElementById("annModal").hidden = true;
    editingId = null;
    render();
  });

  render();
})();
