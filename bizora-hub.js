(() => {
  const DB = window.BizoraDB;

  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.getElementById("toastWrap").appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function render() {
    const session = DB.getSession();
    const st = DB.getAllStats();

    document.getElementById("activeSessionLabel").textContent = session
      ? `${session.name} (${session.role === "administrator" ? "Administrator" : "Resident"})`
      : "Guest Preview (Demo Admin)";
    document.getElementById("quickLogoutBtn").hidden = !session;
    document.getElementById("hubAuthBtn").textContent = session ? "Switch Account" : "Sign In / Register";

    document.getElementById("dbStatsGrid").innerHTML = `
      <div class="db-stat"><strong>${st.requests}</strong><span>Requests</span></div>
      <div class="db-stat"><strong>${st.waitingAdmin}</strong><span>Waiting Admin</span></div>
      <div class="db-stat"><strong>${st.completed}</strong><span>Completed</span></div>
      <div class="db-stat"><strong>${st.threads}</strong><span>Chat Threads</span></div>
      <div class="db-stat"><strong>${st.announcements}</strong><span>Broadcasts</span></div>
      <div class="db-stat"><strong>${st.storageKB} KB</strong><span>DB Used</span></div>
    `;

    const groups = [
      {
        title: "Core Platform & Login",
        modules: [
          { name: "Main Dashboard", file: "index.html", desc: "KPIs, request counts, quick-access actions, charts & live queues.", badge: `${st.requests} tickets` },
          { name: "Login & Registration", file: "auth.html", desc: "Separate Resident & Administrator roles with demo sign-in.", badge: session ? "Signed In" : "Guest" },
          { name: "App Hub & Database", file: "bizora-hub.html", desc: "All-module launchpad, DB health, backup & role switching.", badge: "Connected" }
        ]
      },
      {
        title: "Request Management & Tracking",
        modules: [
          { name: "Submit Request", file: "request.html", desc: "Issue title, description, category, location & compressed photo upload.", badge: "Live Form" },
          { name: "Edit Request", file: "edit-request.html", desc: "Resident self-service editor with completeness % & missing info tags.", badge: "Update" },
          { name: "All Requests Explorer", file: "requests.html", desc: "Search, filter, sort, table/cards toggle & inline status options.", badge: `${st.requests} total` },
          { name: "Community Board", file: "board.html", desc: "View & support/upvote existing neighborhood requests.", badge: "Upvote" },
          { name: "Issue Categories", file: "categories.html", desc: "Road Access, Pedestrian Paths, Public Facilities & Transportation.", badge: "4 Core" },
          { name: "Unresolved Queue", file: "unresolved.html", desc: "Dedicated list of open pending & in-progress requests.", badge: `${st.pending + st.inProgress} open`, warn: true },
          { name: "Issue Highlights", file: "highlights.html", desc: "Spotlights urgent & accessibility-critical community requests.", badge: "Priority", warn: true },
          { name: "Duplicate Detection", file: "duplicates.html", desc: "Find similar complaints, group & merge duplicates cleanly.", badge: `${st.merged} merged` },
          { name: "Request Tracker", file: "track.html", desc: "Unique request ID lookup, 4-stage stepper & live progress.", badge: "Unique ID" },
          { name: "Timeline History", file: "timeline.html", desc: "Full Submission → Review → Response → Completion audit log.", badge: "Lifecycle" }
        ]
      },
      {
        title: "Administration & Operations",
        modules: [
          { name: "Admin Console", file: "admin.html", desc: "Review, assign, prioritize & bulk-manage community requests.", badge: `${st.admins} admins` },
          { name: "Teams & Dispatch", file: "teams.html", desc: "Assign requests to responsible crews with SLAs & auto-match.", badge: `${st.teams} teams` },
          { name: "Workload Manager", file: "workload.html", desc: "Monitor admin load, capacity bars & one-click auto-balancing.", badge: "Balanced" },
          { name: "Daily Activity Report", file: "daily-report.html", desc: "Printable daily submissions, pending issues & completions report.", badge: "Print/CSV" },
          { name: "Comm History Archive", file: "comm-history.html", desc: "Unified transcript of past conversations & admin responses.", badge: "Archive" }
        ]
      },
      {
        title: "Communication, Alerts & Feedback",
        modules: [
          { name: "Message Hub", file: "messages.html", desc: "Centralized resident ↔ administrator chat with photo attachments.", badge: `${st.unreadMessages} unread`, warn: st.unreadMessages > 0 },
          { name: "Community Comments", file: "comments.html", desc: "Comment on requests with extra info, landmarks & helpful votes.", badge: "Discuss" },
          { name: "Admin Alert Center", file: "notifications.html", desc: "Notifications & reminders for requests waiting on admin response.", badge: `${st.waitingAdmin} waiting`, warn: st.waitingAdmin > 0 },
          { name: "Resident Inbox", file: "resident-notifications.html", desc: "Resident alerts for updates, new responses & announcements.", badge: `${st.residentUnread} new`, warn: st.residentUnread > 0 },
          { name: "Announcements Board", file: "announcements.html", desc: "Admin broadcast section with pinned notices & acknowledgements.", badge: `${st.announcements} notices` },
          { name: "Accessibility Feedback", file: "feedback.html", desc: "Star ratings & suggestions for neighborhood accessibility.", badge: `${st.feedback} ideas` }
        ]
      }
    ];

    document.getElementById("modulesContainer").innerHTML = groups.map((g) => `
      <div class="mod-group">
        <h2>${g.title} <span>${g.modules.length}</span></h2>
        <div class="mod-grid">
          ${g.modules.map((m) => `
            <a class="mod-card" href="${m.file}">
              <div class="mod-top">
                <strong>${m.name}</strong>
                <span class="mod-badge${m.warn ? " warn" : ""}">${m.badge}</span>
              </div>
              <p>${m.desc}</p>
              <span class="mod-file">${m.file}</span>
            </a>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  document.getElementById("quickResidentBtn").addEventListener("click", () => {
    DB.setDemoSession("resident");
    render();
    toast("Switched active session to Demo Resident (Ananya Verma)");
  });
  document.getElementById("quickAdminBtn").addEventListener("click", () => {
    DB.setDemoSession("administrator");
    render();
    toast("Switched active session to Demo Administrator (Dharshana K.)");
  });
  document.getElementById("quickLogoutBtn").addEventListener("click", () => {
    DB.logout();
    render();
    toast("Signed out. Returned to Guest Preview.");
  });

  document.getElementById("exportDbBtn").addEventListener("click", () => {
    const dump = DB.exportBackup();
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bizora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Exported full BIZORA database backup JSON!");
  });

  document.getElementById("importDbBtn").addEventListener("click", () => {
    document.getElementById("importDbInput").click();
  });

  document.getElementById("importDbInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        DB.importBackup(JSON.parse(reader.result));
        render();
        toast("Database backup restored successfully!");
      } catch (err) {
        toast(err.message || "Could not import backup JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("resetDbBtn").addEventListener("click", () => {
    if (!confirm("Reset all BIZORA demo collections back to default seed data?")) return;
    DB.resetAllData();
    DB.seedIfEmpty();
    render();
    toast("Demo database reset cleanly!");
  });

  window.addEventListener("storage", render);
  render();
})();
