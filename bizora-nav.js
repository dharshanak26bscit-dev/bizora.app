(() => {
  if (document.getElementById("bizoraQuickNavBtn")) return;

  const MODULES = [
    { group: "Core & Account", items: [
      { label: "Dashboard", href: "index.html", desc: "Overview & KPIs" },
      { label: "App Hub & DB", href: "bizora-hub.html", desc: "All modules & backup" },
      { label: "Sign In / Register", href: "auth.html", desc: "Resident & Admin login" }
    ]},
    { group: "Requests & Issues", items: [
      { label: "Submit Request", href: "request.html", desc: "Report with photo" },
      { label: "Edit Request", href: "edit-request.html", desc: "Update missing info" },
      { label: "All Requests", href: "requests.html", desc: "Search & filter" },
      { label: "Community Board", href: "board.html", desc: "Support & upvote" },
      { label: "Categories", href: "categories.html", desc: "Roads, paths & transit" },
      { label: "Unresolved Queue", href: "unresolved.html", desc: "Open tickets only" },
      { label: "Issue Highlights", href: "highlights.html", desc: "Urgent accessibility" },
      { label: "Duplicate Check", href: "duplicates.html", desc: "Detect & merge" },
      { label: "Track Request", href: "track.html", desc: "Unique ID progress" },
      { label: "Timeline History", href: "timeline.html", desc: "Full lifecycle log" }
    ]},
    { group: "Admin & Operations", items: [
      { label: "Admin Console", href: "admin.html", desc: "Review & manage" },
      { label: "Teams & Dispatch", href: "teams.html", desc: "Assign crews" },
      { label: "Workload Manager", href: "workload.html", desc: "Capacity & balance" },
      { label: "Daily Report", href: "daily-report.html", desc: "Printable summary" },
      { label: "Comm History", href: "comm-history.html", desc: "Saved transcripts" }
    ]},
    { group: "Communication & Alerts", items: [
      { label: "Message Hub", href: "messages.html", desc: "Resident ↔ Admin chat" },
      { label: "Community Comments", href: "comments.html", desc: "Discuss requests" },
      { label: "Admin Alerts", href: "notifications.html", desc: "Pending reminders" },
      { label: "Resident Inbox", href: "resident-notifications.html", desc: "Updates & replies" },
      { label: "Announcements", href: "announcements.html", desc: "Neighborhood board" },
      { label: "Feedback", href: "feedback.html", desc: "Accessibility ratings" }
    ]}
  ];

  const currentPage = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  let session = null;
  try {
    const raw = localStorage.getItem("bizora_session_v1") || sessionStorage.getItem("bizora_session_v1");
    session = raw ? JSON.parse(raw) : null;
  } catch (_) {}

  let alertCount = 0;
  try {
    const st = JSON.parse(localStorage.getItem("bizora_dashboard_state_v1") || "{}");
    if (Array.isArray(st.requests)) {
      alertCount = st.requests.filter((r) => !r.mergedInto && r.status === "Pending" && !r.adminResponded).length;
    }
  } catch (_) {}

  const style = document.createElement("style");
  style.textContent = `
    #bizoraQuickNavBtn {
      position: fixed;
      left: 16px;
      bottom: 18px;
      z-index: 9990;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.28);
      background: linear-gradient(135deg, #082252, #0092A0);
      color: #FFFFFF;
      font: 700 12.5px/1 "Inter", "Segoe UI", system-ui, sans-serif;
      box-shadow: 0 10px 26px rgba(8, 34, 82, 0.28);
      cursor: pointer;
    }
    #bizoraQuickNavBtn:hover { transform: translateY(-1px); }
    #bizoraQuickNavBtn .bz-nav-dot {
      background: #F59E0B;
      color: #082252;
      font-size: 10.5px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 999px;
    }
    #bizoraQuickNavBackdrop {
      position: fixed;
      inset: 0;
      z-index: 9995;
      background: rgba(8, 34, 82, 0.52);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    #bizoraQuickNavBackdrop.open { display: flex; }
    #bizoraQuickNavDrawer {
      width: min(860px, 100%);
      max-height: 86vh;
      overflow-y: auto;
      background: #FFFFFF;
      border-radius: 20px;
      padding: 20px 22px;
      box-shadow: 0 28px 65px rgba(8, 34, 82, 0.34);
      font-family: "Inter", "Segoe UI", system-ui, sans-serif;
      color: #0F213E;
    }
    .bz-nd-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid #E2E8F2;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }
    .bz-nd-brand { display: flex; align-items: center; gap: 10px; }
    .bz-nd-brand img { width: 36px; height: 36px; border-radius: 9px; }
    .bz-nd-brand strong { display: block; font-size: 15px; letter-spacing: 0.06em; color: #082252; }
    .bz-nd-brand small { font-size: 11.5px; color: #5B6B82; }
    .bz-nd-close {
      border: 1px solid #DCE4F0;
      background: #F4F7FC;
      border-radius: 9px;
      width: 34px;
      height: 34px;
      font-size: 20px;
      cursor: pointer;
    }
    .bz-nd-group { margin-bottom: 16px; }
    .bz-nd-group h4 {
      margin: 0 0 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #5B6B82;
    }
    .bz-nd-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
      gap: 8px;
    }
    .bz-nd-link {
      display: block;
      text-decoration: none;
      padding: 9px 11px;
      border-radius: 11px;
      border: 1px solid #E2E8F2;
      background: #F8FAFE;
      color: #0B2E70;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .bz-nd-link:hover { border-color: #00B8BC; background: #E0F8F7; }
    .bz-nd-link.active {
      background: linear-gradient(135deg, #0B2E70, #1458B8);
      color: #FFFFFF;
      border-color: transparent;
    }
    .bz-nd-link strong { display: block; font-size: 12.5px; }
    .bz-nd-link small { display: block; font-size: 10.5px; opacity: 0.78; margin-top: 2px; }
    @media (max-width: 900px) {
      #bizoraQuickNavBtn { bottom: 74px; left: 12px; padding: 8px 12px; font-size: 12px; }
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "bizoraQuickNavBtn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Open BIZORA all-modules navigation");
  btn.innerHTML = `<span>&#9776; BIZORA Hub</span>${alertCount ? `<span class="bz-nav-dot">${alertCount}</span>` : ""}`;

  const backdrop = document.createElement("div");
  backdrop.id = "bizoraQuickNavBackdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "BIZORA App Navigation");

  const userSummary = session
    ? `${session.name} • ${session.role === "administrator" ? "Administrator" : "Resident"}`
    : "Guest Preview (Demo Admin) — click Sign In to switch role";

  backdrop.innerHTML = `
    <div id="bizoraQuickNavDrawer">
      <div class="bz-nd-head">
        <div class="bz-nd-brand">
          <img src="bizora-logo.svg" alt="BIZORA">
          <div>
            <strong>BIZORA INTEGRATED APP</strong>
            <small>${userSummary}</small>
          </div>
        </div>
        <button type="button" class="bz-nd-close" id="bzNavCloseBtn" aria-label="Close">&times;</button>
      </div>
      ${MODULES.map((g) => `
        <div class="bz-nd-group">
          <h4>${g.group}</h4>
          <div class="bz-nd-grid">
            ${g.items.map((item) => `
              <a class="bz-nd-link${currentPage === item.href ? " active" : ""}" href="${item.href}">
                <strong>${item.label}</strong>
                <small>${item.desc}</small>
              </a>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  document.body.appendChild(btn);
  document.body.appendChild(backdrop);

  const open = () => backdrop.classList.add("open");
  const close = () => backdrop.classList.remove("open");

  btn.addEventListener("click", open);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
  document.getElementById("bzNavCloseBtn").addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
