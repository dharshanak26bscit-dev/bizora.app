(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  let session = loadSession();
  let state = loadState();
  let filterMode = "all";
  let activeId = state.requests[0]?.id || null;
  let pendingPhoto = "";

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function currentUser() {
    return session || { name: "Community Resident", role: "resident", initials: "CR" };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests) && parsed.requests.length) {
          parsed.requests.forEach((r) => {
            if (!Array.isArray(r.comments)) r.comments = [];
          });
          return parsed;
        }
      }
    } catch (_) {}
    return {
      requests: [
        {
          id: "BZ-101",
          title: "Main Gate Streetlight Flickering",
          category: "Maintenance",
          priority: "High",
          status: "Pending",
          location: "Block A, Gate 1",
          reporter: "Arun Prasad",
          date: "2026-12-31",
          description: "LED lamp flickers continuously after 7 PM near the pedestrian entry.",
          comments: [
            { id: "c1", author: "Meera Nair", role: "resident", tag: "Confirmation (+1)", time: "2h ago", locationNote: "Right next to security cabin", text: "Yes, noticed this again yesterday at 8:15 PM. Very dim for walkers.", likes: 3 },
            { id: "c2", author: "Dharshana K.", role: "administrator", tag: "General Update", time: "45m ago", text: "Electrician scheduled to inspect the relay panel this evening.", likes: 2 }
          ]
        },
        {
          id: "BZ-111",
          title: "Patch Pothole Near West Gate Road",
          category: "Road Access",
          priority: "High",
          status: "Pending",
          location: "Main Driveway, West Entry",
          reporter: "Vikram Iyer",
          date: "2026-12-31",
          description: "Two deep potholes causing slow entry and water logging.",
          comments: []
        }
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

  function initials(name) {
    return String(name || "R").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "R";
  }

  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.getElementById("toastWrap").appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function tagBadgeClass(tag) {
    if (tag === "Safety Tip") return "badge-safety";
    if (tag === "Confirmation (+1)") return "badge-confirm";
    if (tag === "Additional Info") return "badge-info";
    return "badge-general";
  }

  function renderRequestList() {
    const q = document.getElementById("reqSearch").value.trim().toLowerCase();
    const list = state.requests.filter((r) => {
      const cnt = (r.comments || []).length;
      if (filterMode === "discussed" && cnt === 0) return false;
      if (filterMode === "quiet" && cnt > 0) return false;
      if (q) {
        return [r.id, r.title, r.category, r.location].join(" ").toLowerCase().includes(q);
      }
      return true;
    });

    const el = document.getElementById("reqList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-box">No requests match your filter.</div>`;
      return;
    }

    el.innerHTML = list.map((r) => {
      const cnt = (r.comments || []).length;
      return `
        <button type="button" class="req-item${r.id === activeId ? " active" : ""}" data-req-id="${esc(r.id)}">
          <div class="req-item-top">
            <span class="req-id">#${esc(r.id)}</span>
            <span class="cmt-count">${cnt} comment${cnt === 1 ? "" : "s"}</span>
          </div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.category)} &bull; ${esc(r.location)}</small>
        </button>
      `;
    }).join("");
  }

  function renderThread() {
    const req = state.requests.find((r) => r.id === activeId) || state.requests[0];
    if (!req) return;
    activeId = req.id;
    const me = currentUser();

    document.getElementById("threadHeader").innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <button type="button" class="btn btn-ghost btn-sm back-btn" id="backToListBtn">&larr; List</button>
          <span class="req-id">#${esc(req.id)}</span>
          <span class="badge badge-cat">${esc(req.category)}</span>
        </div>
        <h2 class="thread-title">${esc(req.title)}</h2>
        <div class="thread-meta">
          <span>${esc(req.location)}</span>
          <span>&bull; Reported by ${esc(req.reporter)}</span>
          <span>&bull; ${(req.comments || []).length} update(s)</span>
        </div>
      </div>
      <a href="track.html?id=${encodeURIComponent(req.id)}" class="btn btn-outline btn-sm">Track Status &rarr;</a>
    `;

    const comments = req.comments || [];
    const contextCard = `
      <div class="issue-context-card">
        <strong>Original Request Description</strong>
        ${esc(req.description || "Residents can share extra details, photos, or confirmations below.")}
      </div>
    `;

    const listHtml = comments.length
      ? comments.map((c, idx) => {
          const isAdminRole = c.role === "administrator";
          const likedBy = Array.isArray(c.likedBy) ? c.likedBy : [];
          const hasLiked = likedBy.includes(me.name);
          const likesCount = typeof c.likes === "number" ? c.likes : likedBy.length;
          const canDelete = me.role === "administrator" || c.author === me.name;
          return `
            <article class="comment-card">
              <div class="avatar${isAdminRole ? " admin" : ""}">${esc(initials(c.author))}</div>
              <div class="comment-main">
                <div class="comment-head">
                  <strong>${esc(c.author)}</strong>
                  <span class="badge ${isAdminRole ? "badge-admin" : "badge-resident"}">${isAdminRole ? "Admin" : "Resident"}</span>
                  ${c.tag ? `<span class="badge ${tagBadgeClass(c.tag)}">${esc(c.tag)}</span>` : ""}
                  <span class="comment-time">${esc(c.time)}</span>
                </div>
                <p class="comment-text">${esc(c.text)}</p>
                ${c.locationNote ? `<div class="comment-spot">Spot note: ${esc(c.locationNote)}</div>` : ""}
                ${c.photo ? `<img src="${c.photo}" alt="Shared photo" class="comment-photo" data-lightbox="${c.photo}">` : ""}
                <div class="comment-actions">
                  <button type="button" class="act-btn${hasLiked ? " liked" : ""}" data-like-idx="${idx}">
                    ${hasLiked ? "Helpful ✓" : "Helpful"} (${likesCount})
                  </button>
                  ${canDelete ? `<button type="button" class="act-btn del" data-del-idx="${idx}">Delete</button>` : ""}
                </div>
              </div>
            </article>
          `;
        }).join("")
      : `<div class="empty-box">No comments yet. Be the first resident to share extra details or confirm this issue!</div>`;

    const stream = document.getElementById("commentsStream");
    stream.innerHTML = contextCard + listHtml;
    stream.scrollTop = stream.scrollHeight;
  }

  // Header role badge
  const me = currentUser();
  const pill = document.getElementById("rolePill");
  pill.textContent = session
    ? `${me.name} (${me.role === "administrator" ? "Admin" : "Resident"})`
    : "Resident Mode • Sign In";
  pill.classList.toggle("admin", me.role === "administrator");

  // Listeners
  document.getElementById("reqSearch").addEventListener("input", renderRequestList);

  document.getElementById("reqFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filterMode = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === btn));
    renderRequestList();
  });

  document.addEventListener("click", (e) => {
    const item = e.target.closest("[data-req-id]");
    if (item) {
      activeId = item.dataset.reqId;
      document.getElementById("commentShell").classList.add("thread-open");
      renderRequestList();
      renderThread();
      return;
    }
    if (e.target.id === "backToListBtn") {
      document.getElementById("commentShell").classList.remove("thread-open");
      return;
    }
    const likeBtn = e.target.closest("[data-like-idx]");
    if (likeBtn) {
      const req = state.requests.find((r) => r.id === activeId);
      const c = req?.comments?.[Number(likeBtn.dataset.likeIdx)];
      if (!c) return;
      if (!Array.isArray(c.likedBy)) c.likedBy = [];
      const idx = c.likedBy.indexOf(me.name);
      if (idx >= 0) {
        c.likedBy.splice(idx, 1);
        c.likes = Math.max(0, (c.likes ?? 1) - 1);
      } else {
        c.likedBy.push(me.name);
        c.likes = (c.likes ?? 0) + 1;
      }
      saveState();
      renderThread();
      return;
    }
    const delBtn = e.target.closest("[data-del-idx]");
    if (delBtn) {
      const req = state.requests.find((r) => r.id === activeId);
      if (!req) return;
      req.comments.splice(Number(delBtn.dataset.delIdx), 1);
      saveState();
      renderRequestList();
      renderThread();
      toast("Comment removed");
      return;
    }
    const lb = e.target.closest("[data-lightbox]");
    if (lb) {
      document.getElementById("lightboxImg").src = lb.dataset.lightbox;
      document.getElementById("lightboxModal").hidden = false;
      return;
    }
    if (e.target.id === "closeLightboxBtn" || e.target.id === "lightboxModal") {
      document.getElementById("lightboxModal").hidden = true;
    }
  });

  // Photo attachment
  document.getElementById("attachPhotoBtn").addEventListener("click", () => {
    document.getElementById("commentPhotoInput").click();
  });
  document.getElementById("commentPhotoInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 720 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        pendingPhoto = canvas.toDataURL("image/jpeg", 0.72);
        const box = document.getElementById("pendingPhotoBox");
        box.hidden = false;
        box.innerHTML = `<img src="${pendingPhoto}" alt="Attachment preview"><span>Photo attached</span><button type="button" id="rmPhotoBtn">&times;</button>`;
        document.getElementById("rmPhotoBtn").addEventListener("click", () => {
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

  // Post comment
  document.getElementById("commentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const req = state.requests.find((r) => r.id === activeId);
    if (!req) return;
    const text = document.getElementById("commentText").value.trim();
    if (!text) return;

    if (!Array.isArray(req.comments)) req.comments = [];
    req.comments.push({
      id: `c-${Date.now()}`,
      author: me.name,
      role: me.role,
      tag: document.getElementById("commentTag").value,
      locationNote: document.getElementById("commentLocationNote").value.trim(),
      photo: pendingPhoto || "",
      time: new Date().toLocaleString([], { dateStyle: "short", timeStyle: "short" }),
      text,
      likes: 0,
      likedBy: []
    });

    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      title: `New community comment on #${req.id} by ${me.name}`,
      time: "Just now",
      type: "comment",
      unread: true
    });
    state.notifUnread = true;

    pendingPhoto = "";
    document.getElementById("pendingPhotoBox").hidden = true;
    document.getElementById("pendingPhotoBox").innerHTML = "";
    document.getElementById("commentText").value = "";
    document.getElementById("commentLocationNote").value = "";
    saveState();
    renderRequestList();
    renderThread();
    toast("Your comment & update were posted!");
  });

  // Support ?id=BZ-101 deep link
  const urlId = new URLSearchParams(window.location.search).get("id");
  if (urlId && state.requests.some((r) => r.id === urlId)) {
    activeId = urlId;
    document.getElementById("commentShell").classList.add("thread-open");
  }

  renderRequestList();
  renderThread();
})();
