(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";

  const ACCESS_KEYWORDS = /wheelchair|ramp|accessible|accessibility|tactile|blind|senior|footpath|crosswalk|elevator|lift|railing|curb|pedestrian/i;

  const SEED_ACCESSIBILITY = [
    {
      id: "BZ-115",
      trackingCode: "TRK-2026-115-AC01",
      title: "Wheelchair Ramp Handrail Loose at Block A Entry",
      category: "Pedestrian Paths",
      priority: "High",
      status: "Pending",
      location: "Block A, Accessible Ramp",
      reporter: "Divya Krishnan",
      date: "2026-12-31",
      isHighlighted: true,
      impactTag: "Accessibility Critical",
      description: "Right-side steel handrail bolts are loose on the wheelchair ramp, creating a slip risk for senior citizens and mobility-aid users."
    },
    {
      id: "BZ-116",
      trackingCode: "TRK-2026-116-AC02",
      title: "Elevator Voice Announcer & Braille Panel Fault",
      category: "Public Facilities",
      priority: "High",
      status: "In Progress",
      location: "Block C, Lift 1",
      reporter: "Meera Nair",
      date: "2026-12-30",
      isHighlighted: true,
      impactTag: "Accessibility Critical",
      adminResponded: true,
      description: "Floor voice announcements stopped working; critical for visually impaired residents."
    },
    {
      id: "BZ-117",
      trackingCode: "TRK-2026-117-AC03",
      title: "Blocked Accessible Parking Bay Near Clubhouse",
      category: "Transportation",
      priority: "High",
      status: "Pending",
      location: "Clubhouse Bay A1",
      reporter: "Arun Prasad",
      date: "2026-12-30",
      isHighlighted: true,
      impactTag: "Senior Citizen Priority",
      description: "Construction materials temporarily obstructing the reserved accessible drop-off zone."
    }
  ];

  let filterMode = "all";
  let state = loadAndSeedState();

  function loadAndSeedState() {
    let data = { requests: [], notifications: [], notifUnread: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) data = parsed;
      }
    } catch (_) {}

    const existing = new Set(data.requests.map((r) => r.id));
    let changed = false;
    SEED_ACCESSIBILITY.forEach((item) => {
      if (!existing.has(item.id)) {
        data.requests.unshift(item);
        changed = true;
      }
    });
    if (changed) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
    }
    return data;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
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

  function isAccessibility(r) {
    return Boolean(
      (r.impactTag && /access|senior/i.test(r.impactTag)) ||
      ACCESS_KEYWORDS.test(`${r.title} ${r.description || ""} ${r.category || ""}`)
    );
  }

  function isHighlightedItem(r) {
    return Boolean(r.isHighlighted || r.priority === "High" || isAccessibility(r));
  }

  function render() {
    const highlighted = state.requests.filter(isHighlightedItem);
    const criticalCount = highlighted.filter((r) => r.priority === "High" && r.status !== "Completed").length;
    const accessCount = highlighted.filter(isAccessibility).length;
    const pinnedCount = highlighted.filter((r) => r.isHighlighted).length;

    document.getElementById("kpiCritical").textContent = criticalCount;
    document.getElementById("kpiAccess").textContent = accessCount;
    document.getElementById("kpiPinned").textContent = pinnedCount;

    const list = highlighted.filter((r) => {
      if (filterMode === "accessibility") return isAccessibility(r);
      if (filterMode === "urgent") return r.priority === "High";
      if (filterMode === "pinned") return Boolean(r.isHighlighted);
      return true;
    }).sort((a, b) => {
      const score = (x) => (x.isHighlighted ? 4 : 0) + (x.priority === "High" ? 2 : 0) + (isAccessibility(x) ? 1 : 0);
      return score(b) - score(a);
    });

    const grid = document.getElementById("hlGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty-box">No highlighted issues in this filter. Click <strong>+ Highlight Existing Request</strong> to pin one.</div>`;
      return;
    }

    grid.innerHTML = list.map((r) => {
      const acc = isAccessibility(r);
      const urgent = r.priority === "High";
      const cls = urgent ? "level-critical" : "level-access";
      return `
        <article class="hl-card ${cls}">
          <div class="hl-card-top">
            <div class="badge-row">
              <span class="ticket-id">#${esc(r.id)}</span>
              ${r.isHighlighted ? `<span class="badge b-pinned">Pinned</span>` : ""}
              ${urgent ? `<span class="badge b-critical">Urgent</span>` : ""}
              ${acc ? `<span class="badge b-access">${esc(r.impactTag || "Accessibility")}</span>` : ""}
              <span class="badge b-cat">${esc(r.category)}</span>
            </div>
            <span class="badge b-status">${esc(r.status)}</span>
          </div>

          <h2>${esc(r.title)}</h2>
          <p>${esc(r.description || "High-priority community accessibility issue flagged for immediate visibility.")}</p>

          <div class="hl-meta">
            <span>Location: <strong>${esc(r.location)}</strong></span>
            <span>Reported by ${esc(r.reporter)}</span>
            <span>${esc(r.date)}</span>
          </div>

          <div class="hl-foot">
            <div class="hl-actions">
              <button type="button" class="btn btn-warn btn-sm" data-alert="${esc(r.id)}">Alert Admin</button>
              <a href="track.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Track</a>
              <a href="comments.html?id=${encodeURIComponent(r.id)}" class="btn btn-ghost btn-sm">Discuss</a>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-toggle-pin="${esc(r.id)}">
              ${r.isHighlighted ? "Unpin" : "Pin"}
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  document.getElementById("hlFilters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    filterMode = chip.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });

  document.addEventListener("click", (e) => {
    const alertBtn = e.target.closest("[data-alert]");
    if (alertBtn) {
      const req = state.requests.find((r) => r.id === alertBtn.dataset.alert);
      if (!req) return;
      if (!Array.isArray(state.notifications)) state.notifications = [];
      state.notifications.unshift({
        title: `URGENT ACCESSIBILITY ALERT: #${req.id} — ${req.title}`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        type: "reminder",
        unread: true
      });
      state.notifUnread = true;
      saveState();
      toast(`Priority alert sent to administrators for #${req.id}!`);
      return;
    }
    const pinBtn = e.target.closest("[data-toggle-pin]");
    if (pinBtn) {
      const req = state.requests.find((r) => r.id === pinBtn.dataset.togglePin);
      if (!req) return;
      req.isHighlighted = !req.isHighlighted;
      saveState();
      render();
      toast(req.isHighlighted ? `#${req.id} pinned to Highlights` : `#${req.id} unpinned`);
    }
  });

  // Pin existing modal
  document.getElementById("managePinBtn").addEventListener("click", () => {
    const sel = document.getElementById("pinRequestSelect");
    sel.innerHTML = state.requests.map((r) =>
      `<option value="${esc(r.id)}">#${esc(r.id)} — ${esc(r.title)}</option>`
    ).join("");
    document.getElementById("pinModal").hidden = false;
  });

  const closePin = () => { document.getElementById("pinModal").hidden = true; };
  document.getElementById("closePinBtn").addEventListener("click", closePin);
  document.getElementById("cancelPinBtn").addEventListener("click", closePin);
  document.getElementById("pinModal").addEventListener("click", (e) => { if (e.target.id === "pinModal") closePin(); });

  document.getElementById("pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("pinRequestSelect").value;
    const req = state.requests.find((r) => r.id === id);
    if (!req) return;
    req.isHighlighted = true;
    req.impactTag = document.getElementById("pinImpactTag").value;
    if (document.getElementById("pinEscalateChk").checked) req.priority = "High";
    saveState();
    closePin();
    render();
    toast(`#${req.id} highlighted as ${req.impactTag}!`);
  });

  render();
})();
