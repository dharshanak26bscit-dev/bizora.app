(() => {
  const RN_KEY = "bizora_resident_notifications_v1";
  const PREFS_KEY = "bizora_resident_notif_prefs_v1";
  const STATE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  const DEFAULT_INBOX = [
    {
      id: "rn-1",
      kind: "update",
      title: "Request #BZ-102 moved to In Progress",
      body: "Low water pressure on Block C Floor 3 is now actively being inspected by the utilities team.",
      time: "18 minutes ago",
      unread: true,
      href: "track.html?id=BZ-102"
    },
    {
      id: "rn-2",
      kind: "response",
      title: "New Administrator Response on #BZ-101",
      body: "Dharshana K. replied: \"Electrician Ravi will inspect the Gate 1 relay box between 4:00 PM and 5:00 PM today.\"",
      time: "42 minutes ago",
      unread: true,
      href: "comments.html?id=BZ-101"
    },
    {
      id: "rn-3",
      kind: "announcement",
      title: "New Year Eve Community Gathering",
      body: "Join neighbors at the Amphitheatre from 7:30 PM onwards for music, snacks, and countdown!",
      time: "2 hours ago",
      unread: true,
      href: "index.html"
    },
    {
      id: "rn-4",
      kind: "update",
      title: "Request #BZ-106 Completed",
      body: "Lift Intercom Verification at Block A, Lift 2 has been resolved and verified by the Security Team.",
      time: "Yesterday",
      unread: false,
      href: "track.html?id=BZ-106"
    },
    {
      id: "rn-5",
      kind: "announcement",
      title: "Scheduled Generator Load Test — Jan 2",
      body: "Backup DG testing for Block A & B runs from 11:00 AM to 11:20 AM. Expect a brief 10-second flicker.",
      time: "2 days ago",
      unread: false,
      href: "index.html"
    }
  ];

  const DEFAULT_PREFS = { updates: true, responses: true, announcements: true };

  let session = loadJson(SESSION_KEY, null, true);
  let prefs = { ...DEFAULT_PREFS, ...loadJson(PREFS_KEY, DEFAULT_PREFS) };
  let inbox = loadInbox();
  let activeTab = "all";

  function loadJson(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function loadInbox() {
    let items = loadJson(RN_KEY, null);
    if (!Array.isArray(items) || !items.length) {
      items = structuredClone(DEFAULT_INBOX);
    }

    // Merge any new dashboard announcements or status updates not yet mirrored
    const state = loadJson(STATE_KEY, { announcements: [], notifications: [] });
    const existingTitles = new Set(items.map((x) => x.title));
    (state.announcements || []).slice(0, 2).forEach((a, i) => {
      if (a.title && !existingTitles.has(a.title)) {
        items.unshift({
          id: `ann-${i}-${a.title.slice(0, 8)}`,
          kind: "announcement",
          title: a.title,
          body: a.body || "New neighborhood announcement.",
          time: a.date || "Recent",
          unread: true,
          href: "index.html"
        });
        existingTitles.add(a.title);
      }
    });

    try { localStorage.setItem(RN_KEY, JSON.stringify(items)); } catch (_) {}
    return items;
  }

  function saveInbox() {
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

  function isAllowed(kind) {
    if (kind === "update") return prefs.updates;
    if (kind === "response") return prefs.responses;
    if (kind === "announcement") return prefs.announcements;
    return true;
  }

  function kindMeta(kind) {
    if (kind === "response") return { label: "New Response", badge: "b-response", ico: "ico-response", short: "RP" };
    if (kind === "announcement") return { label: "Announcement", badge: "b-announcement", ico: "ico-announcement", short: "AN" };
    return { label: "Request Update", badge: "b-update", ico: "ico-update", short: "UP" };
  }

  function render() {
    const allowed = inbox.filter((x) => isAllowed(x.kind));
    document.getElementById("kpiUnread").textContent = allowed.filter((x) => x.unread).length;
    document.getElementById("kpiUpdates").textContent = allowed.filter((x) => x.kind === "update").length;
    document.getElementById("kpiResponses").textContent = allowed.filter((x) => x.kind === "response").length;
    document.getElementById("kpiAnn").textContent = allowed.filter((x) => x.kind === "announcement").length;

    const q = document.getElementById("rnSearch").value.trim().toLowerCase();
    const list = allowed.filter((x) => {
      if (activeTab === "unread" && !x.unread) return false;
      if (activeTab !== "all" && activeTab !== "unread" && x.kind !== activeTab) return false;
      if (q) return `${x.title} ${x.body}`.toLowerCase().includes(q);
      return true;
    });

    const feed = document.getElementById("rnFeed");
    feed.innerHTML = list.length
      ? list.map((x) => {
          const m = kindMeta(x.kind);
          return `
            <article class="rn-item${x.unread ? " unread" : ""}">
              <div class="rn-icon ${m.ico}">${m.short}</div>
              <div class="rn-main">
                <div class="rn-top">
                  <span class="badge ${m.badge}">${m.label}</span>
                  <strong>${esc(x.title)}</strong>
                </div>
                <p>${esc(x.body)}</p>
                <div class="rn-meta">
                  <span>${esc(x.time)}</span>
                  ${x.unread ? `<span style="color:#0092A0;font-weight:700">&bull; Unread</span>` : ""}
                </div>
              </div>
              <div class="rn-actions">
                <a href="${esc(x.href || "index.html")}" class="link-btn">Open &rarr;</a>
                <button type="button" class="link-btn" data-toggle-read="${esc(x.id)}">${x.unread ? "Mark read" : "Mark unread"}</button>
              </div>
            </article>
          `;
        }).join("")
      : `<div class="empty-box">No resident notifications match this filter.</div>`;

    const latestAnn = inbox.find((x) => x.kind === "announcement");
    document.getElementById("latestAnnBox").innerHTML = latestAnn
      ? `<strong>${esc(latestAnn.title)}</strong><p>${esc(latestAnn.body)}</p><small>${esc(latestAnn.time)}</small>`
      : `<p>No announcements yet.</p>`;
  }

  // Role badge & prefs hydration
  const pill = document.getElementById("rolePill");
  pill.textContent = session ? `${session.name}` : "Resident Inbox";
  document.getElementById("prefUpdates").checked = Boolean(prefs.updates);
  document.getElementById("prefResponses").checked = Boolean(prefs.responses);
  document.getElementById("prefAnnouncements").checked = Boolean(prefs.announcements);

  // Listeners
  document.getElementById("rnTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  document.getElementById("rnSearch").addEventListener("input", render);

  document.addEventListener("click", (e) => {
    const tog = e.target.closest("[data-toggle-read]");
    if (!tog) return;
    const item = inbox.find((x) => x.id === tog.dataset.toggleRead);
    if (!item) return;
    item.unread = !item.unread;
    saveInbox();
    render();
  });

  document.getElementById("markAllReadBtn").addEventListener("click", () => {
    inbox.forEach((x) => { x.unread = false; });
    saveInbox();
    render();
    toast("All resident notifications marked as read");
  });

  document.getElementById("savePrefsBtn").addEventListener("click", () => {
    prefs = {
      updates: document.getElementById("prefUpdates").checked,
      responses: document.getElementById("prefResponses").checked,
      announcements: document.getElementById("prefAnnouncements").checked
    };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
    render();
    toast("Notification preferences saved!");
  });

  let sampleIdx = 0;
  const SAMPLES = [
    { kind: "update", title: "Request #BZ-111 Updated to In Progress", body: "Road & Infrastructure Crew scheduled pothole patching near West Gate tomorrow morning.", href: "track.html?id=BZ-111" },
    { kind: "response", title: "New Reply on #BZ-115 (Wheelchair Ramp)", body: "Maintenance Lead Arun Prasad confirmed handrail tightening parts have arrived.", href: "comments.html?id=BZ-115" },
    { kind: "announcement", title: "Weekend Community Clean-Up Drive", body: "Volunteers meet at Central Park Gate at 7:30 AM this Saturday. Gloves and bags provided!", href: "index.html" }
  ];
  document.getElementById("testAlertBtn").addEventListener("click", () => {
    const sample = SAMPLES[sampleIdx % SAMPLES.length];
    sampleIdx++;
    inbox.unshift({
      id: `rn-${Date.now()}`,
      ...sample,
      time: "Just now",
      unread: true
    });
    saveInbox();
    render();
    toast(`Preview alert added: ${sample.title}`);
  });

  render();
})();
