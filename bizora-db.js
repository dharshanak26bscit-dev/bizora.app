(() => {
  const KEYS = {
    state: "bizora_dashboard_state_v1",
    users: "bizora_users_v1",
    session: "bizora_session_v1",
    messages: "bizora_messages_v1",
    admins: "bizora_admins_v1",
    teams: "bizora_teams_v1",
    residentInbox: "bizora_resident_notifications_v1",
    feedback: "bizora_feedback_v1",
    dupDismissed: "bizora_dup_dismissed_v1"
  };

  function safeRead(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getSession() {
    const s = safeRead(KEYS.session, null, true);
    return (s && s.role) ? s : null;
  }

  function isAdmin() {
    const s = getSession();
    return !s || s.role === "administrator";
  }

  function setDemoSession(role) {
    const demo = role === "resident"
      ? { id: "USR-RES-1", name: "Ananya Verma", email: "ananya@bizora.app", role: "resident", unitOrDept: "Block B - 302", initials: "AV", loginAt: new Date().toISOString() }
      : { id: "USR-ADM-1", name: "Dharshana K.", email: "admin@bizora.app", role: "administrator", unitOrDept: "Community Admin", initials: "DK", loginAt: new Date().toISOString() };
    safeWrite(KEYS.session, demo);
    return demo;
  }

  function logout() {
    try {
      localStorage.removeItem(KEYS.session);
      sessionStorage.removeItem(KEYS.session);
    } catch (_) {}
  }

  function getState() {
    const s = safeRead(KEYS.state, null);
    if (s && typeof s === "object") {
      if (!Array.isArray(s.requests)) s.requests = [];
      if (!Array.isArray(s.announcements)) s.announcements = [];
      if (!Array.isArray(s.notifications)) s.notifications = [];
      if (!Array.isArray(s.neighbors)) s.neighbors = [];
      if (!Array.isArray(s.messages)) s.messages = [];
      return s;
    }
    return { requests: [], announcements: [], notifications: [], neighbors: [], messages: [], notifUnread: false };
  }

  function saveState(state) {
    return safeWrite(KEYS.state, state);
  }

  function getStorageBytes() {
    let total = 0;
    try {
      Object.values(KEYS).forEach((k) => {
        const val = localStorage.getItem(k);
        if (val) total += k.length + val.length;
      });
    } catch (_) {}
    return total;
  }

  function getAllStats() {
    const state = getState();
    const validReqs = state.requests.filter((r) => !r.mergedInto);
    const pending = validReqs.filter((r) => r.status === "Pending").length;
    const inProgress = validReqs.filter((r) => r.status === "In Progress").length;
    const completed = validReqs.filter((r) => r.status === "Completed").length;
    const waitingAdmin = validReqs.filter((r) => r.status === "Pending" && !r.adminResponded).length;
    const users = safeRead(KEYS.users, []);
    const threads = safeRead(KEYS.messages, []);
    const admins = safeRead(KEYS.admins, []);
    const teams = safeRead(KEYS.teams, []);
    const inbox = safeRead(KEYS.residentInbox, []);
    const feedback = safeRead(KEYS.feedback, []);

    return {
      requests: validReqs.length,
      merged: state.requests.length - validReqs.length,
      pending,
      inProgress,
      completed,
      waitingAdmin,
      announcements: state.announcements.length,
      notifications: state.notifications.length,
      unreadAlerts: state.notifications.filter((n) => n.unread === true).length || (state.notifUnread ? state.notifications.length : 0),
      users: Array.isArray(users) ? users.length : 0,
      threads: Array.isArray(threads) ? threads.length : 0,
      unreadMessages: Array.isArray(threads) ? threads.reduce((sum, t) => sum + (Number(t.unread) || 0), 0) : 0,
      admins: Array.isArray(admins) ? admins.length : 0,
      teams: Array.isArray(teams) ? teams.length : 0,
      residentInbox: Array.isArray(inbox) ? inbox.length : 0,
      residentUnread: Array.isArray(inbox) ? inbox.filter((i) => i.unread).length : 0,
      feedback: Array.isArray(feedback) ? feedback.length : 0,
      storageKB: (getStorageBytes() / 1024).toFixed(1)
    };
  }

  function exportBackup() {
    const dump = { app: "BIZORA", exportedAt: new Date().toISOString(), collections: {} };
    Object.entries(KEYS).forEach(([name, key]) => {
      if (name === "session") return;
      dump.collections[key] = safeRead(key, null);
    });
    return dump;
  }

  function importBackup(dump) {
    if (!dump || typeof dump !== "object" || !dump.collections) {
      throw new Error("Invalid BIZORA backup JSON file.");
    }
    const allowed = new Set(Object.values(KEYS));
    Object.entries(dump.collections).forEach(([key, val]) => {
      if (allowed.has(key) && val !== null && val !== undefined) {
        safeWrite(key, val);
      }
    });
    return true;
  }

  function resetAllData() {
    Object.values(KEYS).forEach((k) => {
      if (k === KEYS.session) return;
      try { localStorage.removeItem(k); } catch (_) {}
    });
  }

  function seedIfEmpty() {
    // Ensure baseline records exist across core collections on fresh app launch
    const existingState = safeRead(KEYS.state, null);
    if (!existingState || !Array.isArray(existingState.requests) || !existingState.requests.length) {
      safeWrite(KEYS.state, {
        requests: [
          {
            id: "BZ-101",
            trackingCode: "TRK-2026-101-G1ST",
            title: "Main Gate Streetlight Flickering",
            category: "Maintenance",
            priority: "High",
            status: "Pending",
            location: "Block A, Gate 1",
            reporter: "Arun Prasad",
            date: "2026-12-31",
            description: "LED lamp flickers continuously after 7 PM near the pedestrian entry.",
            supporters: ["Arun Prasad", "Meera Nair", "Priya Menon"]
          },
          {
            id: "BZ-102",
            trackingCode: "TRK-2026-102-WP03",
            title: "Low Water Pressure on 3rd Floor",
            category: "Utilities",
            priority: "High",
            status: "In Progress",
            location: "Block C, Floor 3",
            reporter: "Meera Nair",
            assignedTo: "Meera Nair",
            adminResponded: true,
            date: "2026-12-31",
            description: "Booster pump inspection assigned to technician Ravi.",
            supporters: ["Meera Nair", "Vikram Iyer"]
          },
          {
            id: "BZ-111",
            trackingCode: "TRK-2026-111-RD01",
            title: "Patch Pothole Near West Gate Road",
            category: "Road Access",
            priority: "High",
            status: "Pending",
            location: "Main Driveway, West Entry",
            reporter: "Vikram Iyer",
            date: "2026-12-31",
            description: "Two deep potholes causing slow entry and water logging during rain."
          },
          {
            id: "BZ-115",
            trackingCode: "TRK-2026-115-AC01",
            title: "Wheelchair Ramp Handrail Loose at Block A Entry",
            category: "Pedestrian Paths",
            priority: "High",
            status: "Pending",
            location: "Block A, Accessible Ramp",
            reporter: "Divya Krishnan",
            isHighlighted: true,
            impactTag: "Accessibility Critical",
            date: "2026-12-31",
            description: "Right-side steel handrail bolts are loose on the wheelchair ramp."
          },
          {
            id: "BZ-106",
            trackingCode: "TRK-2026-106-LF02",
            title: "Lift Intercom Verification",
            category: "Security",
            priority: "Medium",
            status: "Completed",
            location: "Block A, Lift 2",
            reporter: "Anitha S.",
            assignedTo: "Suresh Babu",
            adminResponded: true,
            resolvedBy: "Security Team",
            date: "2026-12-29",
            description: "Emergency buzzer tested and connected to guard desk."
          }
        ],
        announcements: [
          {
            id: "ANN-1",
            title: "New Year Eve Community Gathering at Amphitheatre",
            category: "Community Event",
            audience: "All Blocks",
            effective: "Dec 31, 2026 • 7:30 PM",
            date: "Dec 31, 2026",
            author: "Dharshana K.",
            pinned: true,
            ackBy: ["Meera Nair", "Arun Prasad"],
            body: "Join neighbors at the Amphitheatre from 7:30 PM onwards for music, snacks, and countdown!"
          }
        ],
        neighbors: [
          { name: "Dharshana K.", role: "Community Admin • Block A", initials: "DK" },
          { name: "Arun Prasad", role: "Maintenance Lead • Block A", initials: "AP" },
          { name: "Meera Nair", role: "Secretary • Block C", initials: "MN" },
          { name: "Suresh Babu", role: "Security Rep • Block B", initials: "SB" }
        ],
        messages: [
          { sender: "Maintenance Team", time: "10m ago", preview: "Technician Ravi is checking the Block C booster pump pressure right now." }
        ],
        notifications: [
          { title: "High-priority issue #BZ-101 awaiting admin response", time: "12 minutes ago", type: "reminder", unread: true }
        ],
        notifUnread: true
      });
    }
  }

  seedIfEmpty();

  window.BizoraDB = {
    KEYS,
    safeRead,
    safeWrite,
    getSession,
    isAdmin,
    setDemoSession,
    logout,
    getState,
    saveState,
    getAllStats,
    exportBackup,
    importBackup,
    resetAllData,
    seedIfEmpty
  };
})();
