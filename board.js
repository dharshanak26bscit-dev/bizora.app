(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";

  const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

  const SEED_SUPPORT = {
    "BZ-101": { supporters: ["Arun Prasad", "Meera Nair", "Priya Menon", "Karthik Raj", "Anitha S."], comments: [{ author: "Meera Nair", time: "2h ago", text: "Yes, the gate corner is completely dark when walking back from evening bus." }] },
    "BZ-102": { supporters: ["Meera Nair", "Vikram Iyer", "Divya Krishnan", "Suresh Babu"], comments: [{ author: "Vikram Iyer", time: "1h ago", text: "Experiencing low flow in Block C 304 too. Thanks for logging!" }] },
    "BZ-103": { supporters: ["Suresh Babu", "Karthik Raj", "Arun Prasad", "Vikram Iyer", "Divya Krishnan", "Priya Menon"], comments: [{ author: "Karthik Raj", time: "3h ago", text: "Critical for two-wheeler safety near Block B bays." }] },
    "BZ-104": { supporters: ["Priya Menon", "Anitha S."], comments: [] },
    "BZ-105": { supporters: ["Karthik Raj", "Divya Krishnan", "Ananya Verma"], comments: [] }
  };

  let session = loadSession();
  let state = loadState();
  let currentSort = "votes";
  let currentCategory = "all";
  let activeDiscussId = null;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function currentUserName() {
    return session ? session.name : "Community Member";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) {
          hydrateSupport(parsed.requests);
          return parsed;
        }
      }
    } catch (_) {}
    const fallback = {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", description: "LED lamp flickers continuously after 7 PM near the pedestrian entry." },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", description: "Booster pump inspection assigned to technician Ravi." },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-30", description: "East lane camera shifted after windy rain; blind spot near bikes." },
        { id: "BZ-104", title: "Garden Walkway Sweeping & Waste Pickup", category: "Cleanliness", priority: "Medium", status: "In Progress", location: "Central Park Trail", reporter: "Priya Menon", date: "2026-12-30", description: "Extra fallen leaves and picnic bin clearance requested." },
        { id: "BZ-105", title: "Clubhouse Wi-Fi Router Reset", category: "Community", priority: "Low", status: "Pending", location: "Clubhouse Hall", reporter: "Karthik Raj", date: "2026-12-29", description: "Intermittent signal drops during evening study sessions." }
      ],
      notifications: [],
      notifUnread: false
    };
    hydrateSupport(fallback.requests);
    return fallback;
  }

  function hydrateSupport(requests) {
    requests.forEach((r) => {
      if (!Array.isArray(r.supporters)) {
        r.supporters = SEED_SUPPORT[r.id]?.supporters ? [...SEED_SUPPORT[r.id].supporters] : [r.reporter || "Resident"];
      }
      if (!Array.isArray(r.comments)) {
        r.comments = SEED_SUPPORT[r.id]?.comments ? structuredClone(SEED_SUPPORT[r.id].comments) : [];
      }
    });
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

  function statusClass(s) {
    if (s === "Completed") return "completed";
    if (s === "In Progress") return "progress";
    return "pending";
  }

  function toggleSupport(id) {
    const req = state.requests.find((r) => r.id === id);
    if (!req) return;
    const me = currentUserName();
    if (!Array.isArray(req.supporters)) req.supporters = [];
    const idx = req.supporters.indexOf(me);
    if (idx >= 0) {
      req.supporters.splice(idx, 1);
      toast(`Removed support from #${id}`);
    } else {
      req.supporters.push(me);
      toast(`You are now supporting #${id}! (${req.supporters.length} total)`);
    }
    saveState();
    render();
    if (activeDiscussId === id) renderDiscussModal(id);
  }

  function getFilteredPosts() {
    const q = document.getElementById("boardSearch").value.trim().toLowerCase();
    const onlyMine = document.getElementById("onlySupportedToggle").checked;
    const me = currentUserName();

    let list = state.requests.filter((r) => {
      if (currentCategory !== "all" && r.category !== currentCategory) return false;
      if (onlyMine && !(r.supporters || []).includes(me)) return false;
      if (q) {
        const hay = [r.id, r.title, r.description, r.category, r.location, r.reporter].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (currentSort === "newest") {
      list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    } else if (currentSort === "urgent") {
      list.sort((a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0) || (b.supporters?.length || 0) - (a.supporters?.length || 0));
    } else {
      list.sort((a, b) => (b.supporters?.length || 0) - (a.supporters?.length || 0));
    }
    return list;
  }

  function render() {
    const me = currentUserName();
    const openCount = state.requests.filter((r) => r.status !== "Completed").length;
    const totalVotes = state.requests.reduce((s, r) => s + (r.supporters?.length || 0), 0);
    const mineCount = state.requests.filter((r) => (r.supporters || []).includes(me)).length;

    document.getElementById("statOpen").textContent = openCount;
    document.getElementById("statVotes").textContent = totalVotes;
    document.getElementById("statMine").textContent = mineCount;

    const posts = getFilteredPosts();
    const grid = document.getElementById("boardGrid");

    if (!posts.length) {
      grid.innerHTML = `<div class="empty-box">No neighborhood requests match your current filters.</div>`;
      return;
    }

    grid.innerHTML = posts.map((r) => {
      const supporters = r.supporters || [];
      const supported = supporters.includes(me);
      const commentCount = (r.comments || []).length;
      const avatars = supporters.slice(0, 3).map((n) => `<span class="mini-av" title="${esc(n)}">${esc(initials(n))}</span>`).join("");
      const thumbs = Array.isArray(r.photos) && r.photos.length
        ? `<div class="post-thumbs">${r.photos.map((p) => `<img src="${p}" alt="Issue photo" data-lightbox="${p}">`).join("")}</div>`
        : "";

      return `
        <article class="post-card">
          <div class="vote-col">
            <button type="button" class="vote-btn${supported ? " supported" : ""}" data-support="${esc(r.id)}" aria-pressed="${supported}">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
              <span class="vote-count">${supporters.length}</span>
              <span class="vote-word">${supported ? "Backed" : "Support"}</span>
            </button>
          </div>
          <div class="post-body">
            <div class="post-top">
              <span class="ticket-id">#${esc(r.id)}</span>
              <div class="badges">
                <span class="badge badge-cat">${esc(r.category)}</span>
                <span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
                <span class="badge badge-${statusClass(r.status)}">${esc(r.status)}</span>
              </div>
            </div>
            <h2 class="post-title">${esc(r.title)}</h2>
            <p class="post-desc">${esc(r.description || "Shared neighborhood request open for community support.")}</p>
            ${thumbs}
            <div class="post-meta">${esc(r.location)} &bull; By ${esc(r.reporter)} &bull; ${esc(r.date)}</div>
            <div class="post-footer">
              <div class="supporters">
                <div class="avatar-stack">${avatars}</div>
                <span>${supporters.length} neighbor${supporters.length === 1 ? "" : "s"} supporting</span>
              </div>
              <div class="post-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-discuss="${esc(r.id)}">Comments (${commentCount})</button>
                <button type="button" class="btn btn-ghost btn-sm" data-share="${esc(r.id)}">Share</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderDiscussModal(id) {
    const r = state.requests.find((x) => x.id === id);
    if (!r) return;
    activeDiscussId = id;
    const me = currentUserName();
    const supporters = r.supporters || [];
    const supported = supporters.includes(me);

    document.getElementById("discussId").textContent = `#${r.id} • ${r.location}`;
    document.getElementById("discussTitle").textContent = r.title;
    document.getElementById("discussDesc").textContent = r.description || "No description provided.";

    const photosEl = document.getElementById("discussPhotos");
    if (Array.isArray(r.photos) && r.photos.length) {
      photosEl.hidden = false;
      photosEl.innerHTML = r.photos.map((p) => `<img src="${p}" alt="Attached photo" data-lightbox="${p}">`).join("");
    } else {
      photosEl.hidden = true;
      photosEl.innerHTML = "";
    }

    document.getElementById("discussSupportBar").innerHTML = `
      <span>${supporters.length} neighbor${supporters.length === 1 ? "" : "s"} back this request</span>
      <button type="button" class="btn btn-sm ${supported ? "btn-teal" : "btn-primary"}" data-support="${esc(r.id)}">
        ${supported ? "Supporting ✓" : "+ Support Request"}
      </button>
    `;

    const comments = r.comments || [];
    document.getElementById("commentCount").textContent = comments.length;
    const fullLink = document.getElementById("openFullCommentsLink");
    if (fullLink) fullLink.href = `comments.html?id=${encodeURIComponent(r.id)}`;
    document.getElementById("commentsList").innerHTML = comments.length
      ? comments.map((c) => `
        <div class="comment-item">
          <strong>${esc(c.author)}</strong><small>${esc(c.time)}</small>
          <p>${esc(c.text)}</p>
        </div>
      `).join("")
      : `<div style="font-size:0.82rem;color:#5B6B82;padding:8px 0">Be the first neighbor to comment on this request.</div>`;

    document.getElementById("discussModal").hidden = false;
  }

  // Role badge
  const pill = document.getElementById("rolePill");
  if (session) {
    pill.textContent = `${session.name} (${session.role === "administrator" ? "Admin" : "Resident"})`;
    pill.classList.toggle("admin", session.role === "administrator");
  } else {
    pill.textContent = "Sign In";
  }

  // Listeners
  document.getElementById("boardSearch").addEventListener("input", render);
  document.getElementById("onlySupportedToggle").addEventListener("change", render);

  document.getElementById("sortTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sort]");
    if (!btn) return;
    currentSort = btn.dataset.sort;
    document.querySelectorAll(".sort-btn").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  document.getElementById("categoryChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    currentCategory = chip.dataset.cat;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const sup = e.target.closest("[data-support]");
    if (sup) {
      toggleSupport(sup.dataset.support);
      return;
    }
    const disc = e.target.closest("[data-discuss]");
    if (disc) {
      renderDiscussModal(disc.dataset.discuss);
      return;
    }
    const share = e.target.closest("[data-share]");
    if (share) {
      const id = share.dataset.share;
      const text = `Support BIZORA community request #${id} on the Neighborhood Board!`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      toast(`Copied share note for #${id}`);
      return;
    }
    const lb = e.target.closest("[data-lightbox]");
    if (lb) {
      document.getElementById("lightboxImg").src = lb.dataset.lightbox;
      document.getElementById("lightboxModal").hidden = false;
      return;
    }
    const close = e.target.closest("[data-close]");
    if (close) {
      document.getElementById(close.dataset.close).hidden = true;
      return;
    }
    if (e.target.classList.contains("modal-backdrop")) {
      e.target.hidden = true;
    }
  });

  document.getElementById("commentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeDiscussId) return;
    const text = document.getElementById("commentInput").value.trim();
    if (!text) return;
    const req = state.requests.find((r) => r.id === activeDiscussId);
    if (!req) return;
    if (!Array.isArray(req.comments)) req.comments = [];
    req.comments.push({
      author: currentUserName(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text
    });
    saveState();
    document.getElementById("commentInput").value = "";
    renderDiscussModal(activeDiscussId);
    render();
    toast("Comment posted!");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("discussModal").hidden = true;
      document.getElementById("lightboxModal").hidden = true;
    }
  });

  saveState();
  render();
})();
