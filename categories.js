(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";

  const PRIMARY_CATEGORIES = [
    {
      name: "Road Access",
      iconClass: "ico-road",
      description: "Potholes, blocked lanes, speed breakers, drainage gratings, gate access ramps, and driveway repairs.",
      tags: ["Potholes", "Speed Breakers", "Gate Lanes"],
      svg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 8 4M20 20 16 4M12 6v2M12 12v2M12 18v2"/></svg>`
    },
    {
      name: "Pedestrian Paths",
      iconClass: "ico-pedestrian",
      description: "Broken footpaths, missing tactile paving, overgrown walkways, crosswalk markings, and night path lighting.",
      tags: ["Footpaths", "Crosswalks", "Lighting"],
      svg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="5" r="2"/><path d="m10 21 2-6-2-3 4-3 3 3"/><path d="m7 14 3-2"/></svg>`
    },
    {
      name: "Public Facilities",
      iconClass: "ico-facilities",
      description: "Parks, benches, restrooms, drinking water stations, community halls, playgrounds, and shared utility kiosks.",
      tags: ["Parks", "Restrooms", "Water Points"],
      svg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>`
    },
    {
      name: "Transportation",
      iconClass: "ico-transport",
      description: "Shuttle stops, bus shelters, EV charging bays, bike stands, mobility transformation & safe transit signage.",
      tags: ["Transit Stops", "Bike Bays", "Mobility"],
      svg: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 17v3M16 17v3M8 14h.01M16 14h.01"/></svg>`
    }
  ];

  const EXTRA_CATEGORIES = ["Maintenance", "Utilities", "Security", "Cleanliness", "Parking", "Community"];

  const SEED_CIVIC_REQUESTS = [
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
      id: "BZ-112",
      trackingCode: "TRK-2026-112-PD02",
      title: "Repaint Zebra Crossing & Repair Footpath Tiles",
      category: "Pedestrian Paths",
      priority: "Medium",
      status: "In Progress",
      location: "Central Park Trail",
      reporter: "Priya Menon",
      date: "2026-12-30",
      description: "Loose paving slabs near the school bus pickup point need leveling."
    },
    {
      id: "BZ-113",
      trackingCode: "TRK-2026-113-PF03",
      title: "Clubhouse Drinking Water Fountain Filter Change",
      category: "Public Facilities",
      priority: "Medium",
      status: "Pending",
      location: "Clubhouse Ground Floor",
      reporter: "Anitha S.",
      date: "2026-12-30",
      description: "Flow is slow and filter replacement indicator light is amber."
    },
    {
      id: "BZ-114",
      trackingCode: "TRK-2026-114-TR04",
      title: "Add Weather Shelter Bench at Shuttle Stop",
      category: "Transportation",
      priority: "Low",
      status: "Completed",
      location: "Main Gate Transit Bay",
      reporter: "Karthik Raj",
      date: "2026-12-28",
      resolvedBy: "Civic Works Team",
      description: "Covered seating installed for senior residents waiting for the community shuttle."
    }
  ];

  let selectedCategory = "all";
  let state = loadAndSeedState();

  function loadAndSeedState() {
    let data = { requests: [], announcements: [], neighbors: [], messages: [], notifications: [], notifUnread: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) data = parsed;
      }
    } catch (_) {}

    const existingIds = new Set(data.requests.map((r) => r.id));
    const civicNames = new Set(PRIMARY_CATEGORIES.map((c) => c.name));
    const hasAnyCivic = data.requests.some((r) => civicNames.has(r.category));
    if (!hasAnyCivic) {
      SEED_CIVIC_REQUESTS.forEach((req) => {
        if (!existingIds.has(req.id)) data.requests.push(req);
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_) {}
    }
    return data;
  }

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function statusClass(s) {
    if (s === "Completed") return "completed";
    if (s === "In Progress") return "progress";
    return "pending";
  }

  function countFor(cat) {
    const items = state.requests.filter((r) => r.category === cat);
    const open = items.filter((r) => r.status !== "Completed").length;
    return { total: items.length, open };
  }

  function render() {
    document.getElementById("heroTotalIssues").textContent = state.requests.length;

    document.getElementById("primaryGrid").innerHTML = PRIMARY_CATEGORIES.map((c) => {
      const stats = countFor(c.name);
      const active = selectedCategory === c.name ? " active" : "";
      return `
        <button type="button" class="cat-feature-card${active}" data-cat="${esc(c.name)}">
          <div class="cat-icon ${c.iconClass}">${c.svg}</div>
          <h3>${esc(c.name)}</h3>
          <p>${esc(c.description)}</p>
          <div class="cat-tags">${c.tags.map((t) => `<span class="cat-tag">${esc(t)}</span>`).join("")}</div>
          <div class="cat-card-foot">
            <span class="cat-count">${stats.total} request${stats.total === 1 ? "" : "s"}</span>
            <span class="cat-open">${stats.open} open</span>
          </div>
        </button>
      `;
    }).join("");

    document.getElementById("moreChips").innerHTML = EXTRA_CATEGORIES.map((name) => {
      const stats = countFor(name);
      const active = selectedCategory === name ? " active" : "";
      return `<button type="button" class="more-chip${active}" data-cat="${esc(name)}">${esc(name)} <span>${stats.total}</span></button>`;
    }).join("");

    const filtered = selectedCategory === "all"
      ? state.requests
      : state.requests.filter((r) => r.category === selectedCategory);

    document.getElementById("selectedCatLabel").textContent = selectedCategory === "all" ? "All Categories" : selectedCategory;
    document.getElementById("selectedCatCount").textContent = `Showing ${filtered.length} request${filtered.length === 1 ? "" : "s"}`;

    const reportBtn = document.getElementById("reportInCatBtn");
    reportBtn.href = selectedCategory === "all"
      ? "request.html"
      : `request.html?category=${encodeURIComponent(selectedCategory)}`;

    const listEl = document.getElementById("catReqList");
    listEl.innerHTML = filtered.length
      ? filtered.map((r) => `
        <article class="req-row">
          <div>
            <span class="req-id">#${esc(r.id)}</span>
            <div class="req-title">${esc(r.title)}</div>
            <div class="req-meta">
              <span class="badge badge-cat">${esc(r.category)}</span>
              <span class="badge badge-${r.priority.toLowerCase()}">${esc(r.priority)}</span>
              <span class="badge badge-${statusClass(r.status)}">${esc(r.status)}</span>
              <span>${esc(r.location)}</span>
            </div>
          </div>
          <a href="track.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Track &rarr;</a>
        </article>
      `).join("")
      : `<div class="empty-box">No requests in <strong>${esc(selectedCategory)}</strong> yet. Click <strong>+ Report in Category</strong> to create the first one!</div>`;
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (btn) {
      selectedCategory = btn.dataset.cat;
      render();
    }
  });

  document.getElementById("showAllCatsBtn").addEventListener("click", () => {
    selectedCategory = "all";
    render();
  });

  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get("category");
  if (urlCat) selectedCategory = urlCat;
  render();
})();
