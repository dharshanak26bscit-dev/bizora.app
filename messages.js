(() => {
  const MSG_KEY = "bizora_messages_v1";
  const SESSION_KEY = "bizora_session_v1";

  const DEFAULT_THREADS = [
    {
      id: "THR-1",
      name: "Community Helpdesk",
      initials: "CH",
      type: "group",
      roleLabel: "Admin Team",
      avatarClass: "avatar-mix",
      ticketId: "BZ-101",
      unread: 1,
      messages: [
        {
          id: "m1",
          sender: "Arun Prasad",
          role: "resident",
          text: "Hi team, the main gate LED streetlight near Block A has been flickering since 7 PM.",
          time: "09:15 AM"
        },
        {
          id: "m2",
          sender: "Dharshana K.",
          role: "administrator",
          text: "Thanks for reporting Arun! I've logged this as #BZ-101 (High priority) and informed the electrician.",
          time: "09:24 AM"
        },
        {
          id: "m3",
          sender: "Dharshana K.",
          role: "administrator",
          text: "Technician Ravi will inspect the relay box between 4:00 PM and 5:00 PM today.",
          time: "10:05 AM"
        }
      ]
    },
    {
      id: "THR-2",
      name: "Block B Residents Group",
      initials: "BB",
      type: "group",
      roleLabel: "Resident Group",
      avatarClass: "avatar-teal",
      ticketId: "BZ-103",
      unread: 2,
      messages: [
        {
          id: "m4",
          sender: "Suresh Babu",
          role: "resident",
          text: "Has the east parking lane CCTV angle been realigned yet?",
          time: "11:10 AM"
        },
        {
          id: "m5",
          sender: "Meera Nair",
          role: "resident",
          text: "I noticed a slight blind spot near bays 12-15 last night as well.",
          time: "11:22 AM"
        }
      ]
    },
    {
      id: "THR-3",
      name: "Maintenance Lead",
      initials: "ML",
      type: "direct",
      roleLabel: "Administrator",
      avatarClass: "avatar-blue",
      ticketId: "BZ-102",
      unread: 0,
      messages: [
        {
          id: "m6",
          sender: "Maintenance Team",
          role: "administrator",
          text: "Pressure valve check on Block C floor 3 is underway. Water supply stays active.",
          time: "12:18 PM"
        },
        {
          id: "m7",
          sender: "Ananya Verma",
          role: "resident",
          text: "Awesome, pressure already feels better on floor 2. Thank you!",
          time: "12:25 PM"
        }
      ]
    },
    {
      id: "THR-4",
      name: "Events Committee",
      initials: "EC",
      type: "group",
      roleLabel: "Resident Group",
      avatarClass: "avatar-teal",
      ticketId: "",
      unread: 0,
      messages: [
        {
          id: "m8",
          sender: "Priya Menon",
          role: "resident",
          text: "All 6 tables and fairy lights are confirmed for tonight's community meetup at the Amphitheatre!",
          time: "Yesterday"
        }
      ]
    }
  ];

  let session = loadSession();
  let threads = loadThreads();
  let activeId = threads[0]?.id || null;
  let activeTab = "all";
  let pendingPhoto = "";

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function currentUser() {
    if (session) return session;
    return { name: "Dharshana K.", role: "administrator", initials: "DK" };
  }

  function loadThreads() {
    try {
      const raw = localStorage.getItem(MSG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    saveThreads(DEFAULT_THREADS);
    return structuredClone(DEFAULT_THREADS);
  }

  function saveThreads(data = threads) {
    try {
      localStorage.setItem(MSG_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function nowTime() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function getActiveThread() {
    return threads.find((t) => t.id === activeId) || threads[0];
  }

  function renderThreadList() {
    const q = document.getElementById("threadSearch").value.trim().toLowerCase();
    const list = threads.filter((t) => {
      if (activeTab === "direct" && t.type !== "direct") return false;
      if (activeTab === "group" && t.type !== "group") return false;
      if (activeTab === "unread" && !t.unread) return false;
      if (q) {
        const last = t.messages[t.messages.length - 1]?.text || "";
        return [t.name, t.roleLabel, t.ticketId, last].join(" ").toLowerCase().includes(q);
      }
      return true;
    });

    const el = document.getElementById("threadList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-thread">No conversations found.</div>`;
      return;
    }

    el.innerHTML = list.map((t) => {
      const lastMsg = t.messages[t.messages.length - 1];
      const preview = lastMsg ? (lastMsg.text || "Photo attachment") : "No messages yet";
      const time = lastMsg ? lastMsg.time : "";
      const isAdminTag = t.roleLabel.toLowerCase().includes("admin");
      return `
        <button type="button" class="thread-item${t.id === activeId ? " active" : ""}" data-thread-id="${esc(t.id)}">
          <div class="avatar ${esc(t.avatarClass)}">${esc(t.initials)}</div>
          <div class="thread-body">
            <div class="thread-row">
              <span class="thread-name">${esc(t.name)}</span>
              <span class="thread-time">${esc(time)}</span>
            </div>
            <div class="thread-preview">${esc(preview)}</div>
            <div class="thread-tags">
              <span class="badge-role ${isAdminTag ? "badge-admin" : "badge-resident"}">${esc(t.roleLabel)}</span>
              ${t.unread ? `<span class="unread-badge">${t.unread}</span>` : ""}
            </div>
          </div>
        </button>
      `;
    }).join("");
  }

  function renderActiveChat() {
    const t = getActiveThread();
    if (!t) return;
    activeId = t.id;

    document.getElementById("chatAvatar").textContent = t.initials;
    document.getElementById("chatAvatar").className = `avatar ${t.avatarClass}`;
    document.getElementById("chatTitle").textContent = t.name;

    const isAdminTag = t.roleLabel.toLowerCase().includes("admin");
    const roleBadge = document.getElementById("chatRoleBadge");
    roleBadge.textContent = t.roleLabel;
    roleBadge.className = `badge-role ${isAdminTag ? "badge-admin" : "badge-resident"}`;

    const ticketLink = document.getElementById("chatTicketLink");
    if (t.ticketId) {
      ticketLink.hidden = false;
      ticketLink.textContent = `#${t.ticketId}`;
    } else {
      ticketLink.hidden = true;
    }

    const me = currentUser();
    const box = document.getElementById("chatMessages");
    box.innerHTML = t.messages.map((m) => {
      const isMine = m.sender === me.name && m.role === me.role;
      const roleClass = m.role === "administrator" ? "badge-admin" : "badge-resident";
      const roleName = m.role === "administrator" ? "Admin" : "Resident";
      const photoHtml = m.photo ? `<img src="${m.photo}" alt="Shared attachment" class="msg-photo">` : "";
      return `
        <div class="msg-row ${isMine ? "mine" : "theirs"} role-${esc(m.role)}">
          <div class="msg-sender">
            <span>${esc(m.sender)}</span>
            <span class="badge-role ${roleClass}">${roleName}</span>
          </div>
          <div class="msg-bubble">${esc(m.text)}${photoHtml}</div>
          <div class="msg-time">${esc(m.time)}${isMine ? " &bull; Sent" : ""}</div>
        </div>
      `;
    }).join("");
    box.scrollTop = box.scrollHeight;

    // Role-aware quick replies
    const replies = me.role === "administrator"
      ? ["Technician assigned", "Issue is in progress", "Marked as resolved", "We'll inspect today"]
      : ["Thank you for the update!", "Still facing this issue", "Sharing photo details", "Confirmed, resolved!"];

    document.getElementById("quickReplies").innerHTML = replies
      .map((r) => `<button type="button" class="qr-chip" data-qr="${esc(r)}">${esc(r)}</button>`)
      .join("");
  }

  function sendMessage(text) {
    const t = getActiveThread();
    if (!t) return;
    const clean = text.trim();
    if (!clean && !pendingPhoto) return;
    const me = currentUser();

    t.messages.push({
      id: `m-${Date.now()}`,
      sender: me.name,
      role: me.role,
      text: clean,
      photo: pendingPhoto || "",
      time: nowTime()
    });
    t.unread = 0;

    // Move active thread to top for natural chat sorting
    threads = [t, ...threads.filter((x) => x.id !== t.id)];
    pendingPhoto = "";
    document.getElementById("pendingAttach").hidden = true;
    document.getElementById("pendingAttach").innerHTML = "";
    document.getElementById("msgInput").value = "";
    saveThreads();
    renderThreadList();
    renderActiveChat();
  }

  // Role pill in header
  const me = currentUser();
  const pill = document.getElementById("rolePill");
  pill.textContent = session
    ? `${me.name} (${me.role === "administrator" ? "Admin" : "Resident"})`
    : "Demo Admin • Sign In";
  pill.classList.toggle("admin", me.role === "administrator");

  // Listeners
  document.getElementById("threadSearch").addEventListener("input", renderThreadList);

  document.getElementById("threadTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    renderThreadList();
  });

  document.getElementById("threadList").addEventListener("click", (e) => {
    const item = e.target.closest("[data-thread-id]");
    if (!item) return;
    activeId = item.dataset.threadId;
    const t = getActiveThread();
    if (t && t.unread) {
      t.unread = 0;
      saveThreads();
    }
    document.getElementById("messengerShell").classList.add("chat-open");
    renderThreadList();
    renderActiveChat();
  });

  document.getElementById("backThreadsBtn").addEventListener("click", () => {
    document.getElementById("messengerShell").classList.remove("chat-open");
  });

  document.getElementById("quickReplies").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-qr]");
    if (!chip) return;
    document.getElementById("msgInput").value = chip.dataset.qr;
    document.getElementById("msgInput").focus();
  });

  document.getElementById("composerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(document.getElementById("msgInput").value);
  });

  document.getElementById("msgInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(e.target.value);
    }
  });

  // Photo attachment compression
  document.getElementById("attachBtn").addEventListener("click", () => {
    document.getElementById("attachInput").click();
  });
  document.getElementById("attachInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 720 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        pendingPhoto = c.toDataURL("image/jpeg", 0.72);
        const box = document.getElementById("pendingAttach");
        box.hidden = false;
        box.innerHTML = `<img src="${pendingPhoto}" alt="Preview"><span>Photo ready</span><button type="button" id="clearAttachBtn">&times;</button>`;
        document.getElementById("clearAttachBtn").addEventListener("click", () => {
          pendingPhoto = "";
          box.hidden = true;
          box.innerHTML = "";
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });

  // New conversation modal
  document.getElementById("newChatBtn").addEventListener("click", () => {
    document.getElementById("newChatModal").hidden = false;
    document.getElementById("newChatName").focus();
  });

  document.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close]");
    if (close) document.getElementById(close.dataset.close).hidden = true;
    if (e.target.classList.contains("modal-backdrop")) e.target.hidden = true;
  });

  document.getElementById("newChatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("newChatName").value.trim();
    const type = document.getElementById("newChatType").value;
    const roleLabel = document.getElementById("newChatRole").value;
    const ticketId = document.getElementById("newChatTicket").value.trim().replace(/^#/, "");
    const firstMsg = document.getElementById("newChatFirstMsg").value.trim();
    if (!name || !firstMsg) return;

    const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "BZ";
    const newThread = {
      id: `THR-${Date.now()}`,
      name,
      initials,
      type,
      roleLabel,
      avatarClass: roleLabel === "Administrator" ? "avatar-blue" : roleLabel === "Resident" ? "avatar-teal" : "avatar-mix",
      ticketId,
      unread: 0,
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: me.name,
          role: me.role,
          text: firstMsg,
          time: nowTime()
        }
      ]
    };

    threads.unshift(newThread);
    activeId = newThread.id;
    saveThreads();
    e.target.reset();
    document.getElementById("newChatModal").hidden = true;
    document.getElementById("messengerShell").classList.add("chat-open");
    renderThreadList();
    renderActiveChat();
  });

  // Mark initial thread read on open
  const first = getActiveThread();
  if (first && first.unread) {
    first.unread = 0;
    saveThreads();
  }
  renderThreadList();
  renderActiveChat();
})();
