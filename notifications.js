(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const SETTINGS_KEY = "bizora_notif_settings_v1";

  const DEFAULT_SETTINGS = {
    thresholdHours: 0,
    browserPush: false,
    urgentOnly: false,
    msgAlerts: true
  };

  let session = loadSession();
  let state = loadState();
  let settings = loadSettings();
  let feedTab = "all";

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

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_SETTINGS };
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) {
          if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
          return parsed;
        }
      }
    } catch (_) {}
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-30" },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-29" },
        { id: "BZ-105", title: "Clubhouse Wi-Fi Router Reset", category: "Community", priority: "Low", status: "Pending", location: "Clubhouse Hall", reporter: "Karthik Raj", date: "2026-12-31" }
      ],
      notifications: [
        { title: "High-priority issue #BZ-101 awaiting admin response", time: "12 minutes ago", type: "reminder", unread: true },
        { title: "Ticket #BZ-103 waiting for administrator action", time: "1 hour ago", type: "reminder", unread: true }
      ],
      notifUnread: true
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
    setTimeout(() => el.remove(), 3200);
  }

  function hoursWaiting(req) {
    const base = req.createdAt ? new Date(req.createdAt) : new Date(`${req.date || "2026-12-31"}T08:00:00`);
    const diffMs = Math.max(0, Date.now() - base.getTime());
    return Math.round(diffMs / (1000 * 60 * 60));
  }

  function formatWait(hours) {
    if (hours < 1) return "Just submitted";
    if (hours < 24) return `Waiting ${hours}h`;
    const days = Math.floor(hours / 24);
    const rem = hours % 24;
    return `Waiting ${days}d ${rem}h`;
  }

  function getWaitingRequests() {
    return state.requests
      .filter((r) => r.status === "Pending" && !r.adminResponded)
      .map((r) => {
        const hrs = hoursWaiting(r);
        const urgent = r.priority === "High" || hrs >= Math.max(24, settings.thresholdHours || 24);
        return { ...r, waitHours: hrs, urgent };
      })
      .filter((r) => r.waitHours >= settings.thresholdHours || r.priority === "High")
      .sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.waitHours - a.waitHours);
  }

  function sendBrowserNotification(title, body) {
    if (!settings.browserPush) return;
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon: "bizora-logo.svg" });
      } catch (_) {}
    }
  }

  function updatePermissionText() {
    const el = document.getElementById("permStatus");
    if (!("Notification" in window)) {
      el.textContent = "Browser notifications are not supported in this viewer.";
      return;
    }
    el.textContent = `Browser notification permission: ${Notification.permission}`;
  }

  function dispatchReminder(reqId, silent = false) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    req.reminderCount = (req.reminderCount || 0) + 1;
    req.lastRemindedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const noteTitle = `Admin response reminder: #${req.id} — ${req.title}`;
    state.notifications.unshift({
      title: noteTitle,
      time: `Sent at ${req.lastRemindedAt}`,
      type: "reminder",
      unread: true,
      ticketId: req.id
    });
    state.notifUnread = true;
    saveState();
    sendBrowserNotification("BIZORA Admin Alert", `#${req.id} (${req.priority}) is waiting for administrator response.`);
    if (!silent) toast(`Reminder sent to administrators for #${req.id}`);
  }

  function acknowledgeTicket(reqId) {
    if (!isAdmin()) {
      toast("Only administrators can acknowledge and respond to requests.");
      return;
    }
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    req.adminResponded = true;
    req.status = "In Progress";
    state.notifications.unshift({
      title: `Admin acknowledged #${req.id} (${req.title}) — moved to In Progress`,
      time: "Just now",
      type: "status",
      unread: true,
      ticketId: req.id
    });
    state.notifUnread = true;
    saveState();
    toast(`#${req.id} acknowledged & waiting alert cleared`);
    render();
  }

  function render() {
    const waiting = getWaitingRequests();
    const urgent = waiting.filter((r) => r.urgent).length;
    const sent = state.notifications.filter((n) => n.type === "reminder" || /reminder|awaiting|waiting/i.test(n.title)).length;
    const unread = state.notifications.filter((n) => n.unread !== false && state.notifUnread).length;

    document.getElementById("kpiWaiting").textContent = waiting.length;
    document.getElementById("kpiUrgent").textContent = urgent;
    document.getElementById("kpiSent").textContent = sent;
    document.getElementById("kpiUnread").textContent = state.notifications.filter((n) => n.unread === true).length || (state.notifUnread ? state.notifications.length : 0);

    // Waiting List
    const waitEl = document.getElementById("waitingList");
    waitEl.innerHTML = waiting.length
      ? waiting.map((r) => `
        <article class="wait-item${r.urgent ? " urgent" : ""}">
          <div class="wait-main">
            <div class="wait-title-row">
              <span class="ticket-id">${esc(r.id)}</span>
              <span class="wait-title">${esc(r.title)}</span>
              <span class="badge ${r.urgent ? "badge-overdue" : "badge-wait"}">${esc(formatWait(r.waitHours))}</span>
            </div>
            <div class="wait-meta">
              <span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
              <span>${esc(r.category)} &bull; ${esc(r.location)}</span>
              <span>By ${esc(r.reporter)}</span>
              ${r.reminderCount ? `<span class="badge badge-reminded">Reminded ${r.reminderCount}&times; (${esc(r.lastRemindedAt || "")})</span>` : ""}
            </div>
          </div>
          <div class="wait-actions">
            <button type="button" class="btn btn-warn btn-sm" data-remind="${esc(r.id)}">Send Reminder</button>
            <a href="messages.html" class="btn btn-ghost btn-sm">Message</a>
            ${isAdmin() ? `<button type="button" class="btn btn-resolve btn-sm" data-ack="${esc(r.id)}">Acknowledge</button>` : ""}
          </div>
        </article>
      `).join("")
      : `<div class="empty-box">No requests are currently waiting for an administrator response.</div>`;

    // Notification Feed
    let feed = state.notifications.map((n, i) => ({ ...n, _idx: i }));
    if (feedTab === "reminder") {
      feed = feed.filter((n) => n.type === "reminder" || /reminder|awaiting|waiting/i.test(n.title));
    } else if (feedTab === "unread") {
      feed = feed.filter((n) => n.unread === true);
    }

    const feedEl = document.getElementById("feedList");
    feedEl.innerHTML = feed.length
      ? feed.map((n) => `
        <article class="feed-item${n.unread === true ? " unread" : ""}">
          <div>
            <strong>${esc(n.title)}</strong>
            <small>${esc(n.time)}</small>
          </div>
          ${n.unread === true ? `<button type="button" class="link-btn" data-read-idx="${n._idx}">Mark read</button>` : ""}
        </article>
      `).join("")
      : `<div class="empty-box">No notifications in this tab.</div>`;
  }

  // Role badge
  const pill = document.getElementById("rolePill");
  if (session) {
    pill.textContent = `${session.name} (${session.role === "administrator" ? "Admin" : "Resident"})`;
    pill.classList.toggle("admin", session.role === "administrator");
  } else {
    pill.textContent = "Demo Admin • Sign In";
    pill.classList.add("admin");
  }

  // Settings hydration
  document.getElementById("thresholdSelect").value = String(settings.thresholdHours);
  document.getElementById("toggleBrowserPush").checked = Boolean(settings.browserPush);
  document.getElementById("toggleUrgentOnly").checked = Boolean(settings.urgentOnly);
  document.getElementById("toggleMsgAlerts").checked = Boolean(settings.msgAlerts);
  updatePermissionText();

  // Listeners
  document.addEventListener("click", (e) => {
    const remind = e.target.closest("[data-remind]");
    if (remind) {
      dispatchReminder(remind.dataset.remind);
      render();
      return;
    }
    const ack = e.target.closest("[data-ack]");
    if (ack) {
      acknowledgeTicket(ack.dataset.ack);
      return;
    }
    const read = e.target.closest("[data-read-idx]");
    if (read) {
      const idx = Number(read.dataset.readIdx);
      if (state.notifications[idx]) {
        state.notifications[idx].unread = false;
        state.notifUnread = state.notifications.some((n) => n.unread === true);
        saveState();
        render();
      }
    }
  });

  document.getElementById("notifyAllBtn").addEventListener("click", () => {
    let targets = getWaitingRequests();
    if (settings.urgentOnly) targets = targets.filter((r) => r.urgent);
    if (!targets.length) {
      toast("No matching pending requests need reminders right now.");
      return;
    }
    targets.forEach((r) => dispatchReminder(r.id, true));
    toast(`Dispatched ${targets.length} reminder notification(s) to administrators!`);
    render();
  });

  document.getElementById("enablePushBtn").addEventListener("click", async () => {
    if (!("Notification" in window)) {
      toast("Browser notifications are not supported here.");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      updatePermissionText();
      if (perm === "granted") {
        settings.browserPush = true;
        document.getElementById("toggleBrowserPush").checked = true;
        saveSettings();
        sendBrowserNotification("BIZORA Alerts Enabled", "You'll now receive notifications for pending requests.");
        toast("Browser push alerts enabled!");
      } else {
        toast(`Notification permission: ${perm}`);
      }
    } catch (_) {
      toast("Could not request browser permission in this context.");
    }
  });

  document.getElementById("saveSettingsBtn").addEventListener("click", () => {
    settings = {
      thresholdHours: Number(document.getElementById("thresholdSelect").value),
      browserPush: document.getElementById("toggleBrowserPush").checked,
      urgentOnly: document.getElementById("toggleUrgentOnly").checked,
      msgAlerts: document.getElementById("toggleMsgAlerts").checked
    };
    saveSettings();
    render();
    toast("Auto-reminder rules saved!");
  });

  document.getElementById("markAllReadBtn").addEventListener("click", () => {
    state.notifications.forEach((n) => { n.unread = false; });
    state.notifUnread = false;
    saveState();
    render();
    toast("All notifications marked as read");
  });

  document.getElementById("feedTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    feedTab = btn.dataset.tab;
    document.querySelectorAll("#feedTabs .tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  render();
})();
