(() => {
  const FB_KEY = "bizora_feedback_v1";
  const SESSION_KEY = "bizora_session_v1";

  const SEED_FEEDBACK = [
    {
      id: "FB-1",
      area: "Pedestrian Paths",
      type: "Suggestion",
      rating: 4,
      title: "Install tactile paving stripes at Central Park crosswalk",
      message: "Adding raised yellow tactile tiles on both sides of the main walkway will significantly help visually impaired residents navigate safely.",
      author: "Meera Nair",
      date: "2026-12-30",
      status: "Planned",
      votes: 9,
      votedBy: ["Meera Nair", "Priya Menon"]
    },
    {
      id: "FB-2",
      area: "Wheelchair & Senior Access",
      type: "Suggestion",
      rating: 3,
      title: "Place shaded rest benches every 100m along driveway",
      message: "Senior citizens walking from Block D to the Main Gate would benefit greatly from two extra benches with armrests.",
      author: "Divya Krishnan",
      date: "2026-12-29",
      status: "Under Review",
      votes: 12,
      votedBy: ["Divya Krishnan", "Anitha S."]
    },
    {
      id: "FB-3",
      area: "Transportation",
      type: "Compliment",
      rating: 5,
      title: "New covered bench at Main Gate shuttle stop is wonderful",
      message: "Huge thank you to the team for adding shelter seating — mornings are much easier for elderly commuters now!",
      author: "Karthik Raj",
      date: "2026-12-28",
      status: "Implemented",
      votes: 7,
      votedBy: ["Karthik Raj"]
    },
    {
      id: "FB-4",
      area: "Road Access",
      type: "Concern",
      rating: 2,
      title: "Slope angle on Block B side ramp feels too steep",
      message: "Wheelchair users need assistance climbing the upper section. Extending the ramp by 1 meter would make the incline gentler.",
      author: "Neighbor",
      date: "2026-12-27",
      status: "Under Review",
      votes: 14,
      votedBy: ["Arun Prasad"]
    }
  ];

  let session = loadSession();
  let items = loadFeedback();
  let selectedRating = 4;

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function isAdmin() {
    return !session || session.role === "administrator";
  }

  function currentUserName() {
    return session ? session.name : "Community Resident";
  }

  function loadFeedback() {
    try {
      const raw = localStorage.getItem(FB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    try { localStorage.setItem(FB_KEY, JSON.stringify(SEED_FEEDBACK)); } catch (_) {}
    return structuredClone(SEED_FEEDBACK);
  }

  function saveFeedback() {
    try { localStorage.setItem(FB_KEY, JSON.stringify(items)); } catch (_) {}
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

  function renderStars(n) {
    return "★".repeat(Math.max(0, Math.min(5, Math.round(n)))) + "☆".repeat(Math.max(0, 5 - Math.round(n)));
  }

  function syncStarPicker() {
    document.querySelectorAll(".star-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.star) <= selectedRating);
    });
    document.getElementById("starLabel").textContent = `${selectedRating} / 5`;
  }

  function render() {
    const avg = items.length ? items.reduce((s, x) => s + Number(x.rating || 0), 0) / items.length : 0;
    document.getElementById("avgScore").textContent = avg.toFixed(1);
    document.getElementById("avgStars").textContent = renderStars(avg);
    document.getElementById("totalReviewsLabel").textContent = `${items.length} resident review${items.length === 1 ? "" : "s"}`;
    document.getElementById("implementedCount").textContent = `${items.filter((x) => x.status === "Implemented").length} implemented`;

    // Distribution bars
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      cnt: items.filter((x) => Number(x.rating) === star).length
    }));
    document.getElementById("distBars").innerHTML = counts.map(({ star, cnt }) => {
      const pct = items.length ? Math.round((cnt / items.length) * 100) : 0;
      return `
        <div class="dist-row">
          <span>${star} ★</span>
          <div class="dist-track"><span style="width:${pct}%"></span></div>
          <span>${cnt}</span>
        </div>
      `;
    }).join("");

    // Filter & sort list
    const areaFilter = document.getElementById("fbFilterArea").value;
    const sort = document.getElementById("fbSort").value;
    const me = currentUserName();

    let list = items.filter((x) => areaFilter === "all" || x.area === areaFilter);
    if (sort === "newest") list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    else list.sort((a, b) => (b.votes || 0) - (a.votes || 0));

    const el = document.getElementById("fbList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-box">No suggestions in this accessibility area yet. Be the first to share one!</div>`;
      return;
    }

    el.innerHTML = list.map((x) => {
      const voted = (x.votedBy || []).includes(me);
      const tCls = x.type === "Compliment" ? "b-compliment" : x.type === "Concern" ? "b-concern" : "b-suggestion";
      const sCls = x.status === "Implemented" ? "st-implemented" : x.status === "Planned" ? "st-planned" : "";
      const statusHtml = isAdmin()
        ? `<select class="st-select" data-fb-status="${esc(x.id)}" aria-label="Status for ${esc(x.title)}">
             <option value="Under Review"${x.status === "Under Review" ? " selected" : ""}>Under Review</option>
             <option value="Planned"${x.status === "Planned" ? " selected" : ""}>Planned</option>
             <option value="Implemented"${x.status === "Implemented" ? " selected" : ""}>Implemented</option>
           </select>`
        : `<span class="st-pill ${sCls}">${esc(x.status)}</span>`;

      return `
        <article class="fb-item">
          <button type="button" class="vote-btn${voted ? " voted" : ""}" data-vote-fb="${esc(x.id)}" aria-pressed="${voted}">
            <span>▲</span>
            <span>${x.votes || 0}</span>
            <small>${voted ? "Liked" : "Vote"}</small>
          </button>
          <div class="fb-main">
            <div class="fb-top">
              <div class="badge-row">
                <span class="badge b-area">${esc(x.area)}</span>
                <span class="badge ${tCls}">${esc(x.type)}</span>
              </div>
              <span class="stars-sm" title="${x.rating} out of 5">${renderStars(x.rating)}</span>
            </div>
            <h3>${esc(x.title)}</h3>
            <p>${esc(x.message)}</p>
            <div class="fb-foot">
              <span>By <strong>${esc(x.author)}</strong> &bull; ${esc(x.date)}</span>
              ${statusHtml}
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  document.getElementById("rolePill").textContent = session ? session.name : "Resident Feedback";

  document.getElementById("starPicker").addEventListener("click", (e) => {
    const btn = e.target.closest(".star-btn");
    if (!btn) return;
    selectedRating = Number(btn.dataset.star);
    syncStarPicker();
  });

  document.getElementById("fbFilterArea").addEventListener("change", render);
  document.getElementById("fbSort").addEventListener("change", render);

  document.getElementById("feedbackForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const area = document.getElementById("fbArea").value;
    const type = document.getElementById("fbType").value;
    const title = document.getElementById("fbTitle").value.trim();
    const message = document.getElementById("fbMessage").value.trim();
    const anon = document.getElementById("fbAnonymous").checked;
    if (!title || !message) return;

    items.unshift({
      id: `FB-${Date.now()}`,
      area,
      type,
      rating: selectedRating,
      title,
      message,
      author: anon ? "Neighbor" : currentUserName(),
      date: new Date().toISOString().slice(0, 10),
      status: "Under Review",
      votes: 1,
      votedBy: [currentUserName()]
    });
    saveFeedback();
    e.target.reset();
    selectedRating = 4;
    syncStarPicker();
    render();
    toast("Thank you! Your accessibility feedback has been shared.");
  });

  document.addEventListener("click", (e) => {
    const vBtn = e.target.closest("[data-vote-fb]");
    if (!vBtn) return;
    const item = items.find((x) => x.id === vBtn.dataset.voteFb);
    if (!item) return;
    if (!Array.isArray(item.votedBy)) item.votedBy = [];
    const me = currentUserName();
    const idx = item.votedBy.indexOf(me);
    if (idx >= 0) {
      item.votedBy.splice(idx, 1);
      item.votes = Math.max(0, (item.votes || 1) - 1);
    } else {
      item.votedBy.push(me);
      item.votes = (item.votes || 0) + 1;
    }
    saveFeedback();
    render();
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-fb-status]");
    if (!sel || !isAdmin()) return;
    const item = items.find((x) => x.id === sel.dataset.fbStatus);
    if (!item) return;
    item.status = sel.value;
    saveFeedback();
    render();
    toast(`Updated suggestion status to ${item.status}`);
  });

  syncStarPicker();
  render();
})();
