(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const DISMISSED_KEY = "bizora_dup_dismissed_v1";
  const STOP_WORDS = new Set(["the", "and", "for", "with", "near", "from", "that", "this", "are", "was", "not", "has", "have", "on", "in", "at", "to", "of", "by", "is", "it", "a", "an"]);

  const SEED_DUPES = [
    {
      id: "BZ-118",
      trackingCode: "TRK-2026-118-DP01",
      title: "Gate 1 Streetlight Flickering at Night",
      category: "Maintenance",
      priority: "High",
      status: "Pending",
      location: "Block A, Main Gate 1",
      reporter: "Ananya Verma",
      date: "2026-12-31",
      supporters: ["Ananya Verma"],
      description: "Main gate LED lamp keeps flickering after 7 PM near the pedestrian entry lane."
    },
    {
      id: "BZ-119",
      trackingCode: "TRK-2026-119-DP02",
      title: "Deep Pothole on West Gate Road Entry",
      category: "Road Access",
      priority: "High",
      status: "Pending",
      location: "West Gate Main Driveway",
      reporter: "Suresh Babu",
      date: "2026-12-31",
      supporters: ["Suresh Babu", "Divya Krishnan"],
      description: "Water logging and pothole slowing vehicles near West Gate road."
    }
  ];

  let state = loadAndSeedState();
  let dismissed = loadDismissed();
  let threshold = 0.38;

  function loadAndSeedState() {
    let data = { requests: [], notifications: [], notifUnread: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) data = parsed;
      }
    } catch (_) {}

    const existingIds = new Set(data.requests.map((r) => r.id));
    let changed = false;
    SEED_DUPES.forEach((d) => {
      if (!existingIds.has(d.id) && !data.requests.some((r) => r.mergedInto && r.id === d.id)) {
        data.requests.push(d);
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

  function loadDismissed() {
    try {
      const raw = localStorage.getItem(DISMISSED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }

  function saveDismissed() {
    try { localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissed)); } catch (_) {}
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

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  }

  function computeSimilarity(a, b) {
    const setA = new Set(tokenize(`${a.title} ${a.location} ${a.description || ""}`));
    const setB = new Set(tokenize(`${b.title} ${b.location} ${b.description || ""}`));
    if (!setA.size || !setB.size) return { score: 0, common: [] };

    const common = [...setA].filter((w) => setB.has(w));
    const unionSize = new Set([...setA, ...setB]).size;
    let score = common.length / unionSize;
    if (a.category && a.category === b.category) score += 0.14;
    return { score: Math.min(1, score), common };
  }

  function groupKey(ids) {
    return [...ids].sort().join("|");
  }

  function detectGroups() {
    const active = state.requests.filter((r) => !r.mergedInto);
    const parent = {};
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (a, b) => { parent[find(a)] = find(b); };
    active.forEach((r) => { parent[r.id] = r.id; });

    const edgeMeta = {};
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const { score, common } = computeSimilarity(a, b);
        if (score >= threshold && common.length >= 2) {
          union(a.id, b.id);
          const pairKey = [a.id, b.id].sort().join("|");
          edgeMeta[pairKey] = { score, common };
        }
      }
    }

    const clusters = {};
    active.forEach((r) => {
      const root = find(r.id);
      if (!clusters[root]) clusters[root] = [];
      clusters[root].push(r);
    });

    return Object.values(clusters)
      .filter((members) => members.length >= 2)
      .filter((members) => !dismissed.includes(groupKey(members.map((m) => m.id))))
      .map((members) => {
        members.sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const commonSet = new Set();
        let maxScore = 0;
        for (let i = 0; i < members.length; i++) {
          for (let j = i + 1; j < members.length; j++) {
            const sim = computeSimilarity(members[i], members[j]);
            if (sim.score > maxScore) maxScore = sim.score;
            sim.common.forEach((w) => commonSet.add(w));
          }
        }
        return {
          key: groupKey(members.map((m) => m.id)),
          members,
          score: Math.round(maxScore * 100),
          common: [...commonSet].slice(0, 6)
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  function mergeGroup(memberIds) {
    const members = memberIds.map((id) => state.requests.find((r) => r.id === id)).filter(Boolean);
    if (members.length < 2) return;
    members.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const primary = members[0];
    const dupes = members.slice(1);

    if (!Array.isArray(primary.supporters)) primary.supporters = [primary.reporter || "Resident"];
    if (!Array.isArray(primary.comments)) primary.comments = [];
    if (!Array.isArray(primary.photos)) primary.photos = [];
    if (!Array.isArray(primary.timeline)) primary.timeline = [];

    dupes.forEach((d) => {
      const sup = Array.isArray(d.supporters) && d.supporters.length ? d.supporters : [d.reporter || "Resident"];
      sup.forEach((name) => { if (!primary.supporters.includes(name)) primary.supporters.push(name); });
      if (Array.isArray(d.comments)) primary.comments.push(...d.comments);
      if (Array.isArray(d.photos)) primary.photos.push(...d.photos);
      d.mergedInto = primary.id;
      d.status = "Completed";
      primary.timeline.push({
        stage: "Duplicate Merged",
        note: `Merged duplicate #${d.id} ("${d.title}") into #${primary.id}.`,
        time: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
      });
    });

    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      title: `Grouped ${dupes.length} duplicate(s) into #${primary.id}`,
      time: "Just now",
      type: "status",
      unread: true
    });
    state.notifUnread = true;
    saveState();
    render();
    toast(`Merged ${dupes.length} duplicate request(s) into #${primary.id}!`);
  }

  function render() {
    const groups = detectGroups();
    const merged = state.requests.filter((r) => Boolean(r.mergedInto));
    const potentialDupes = groups.reduce((sum, g) => sum + (g.members.length - 1), 0);

    document.getElementById("kpiGroups").textContent = groups.length;
    document.getElementById("kpiPotential").textContent = potentialDupes;
    document.getElementById("kpiMerged").textContent = merged.length;

    const wrap = document.getElementById("groupsWrap");
    if (!groups.length) {
      wrap.innerHTML = `<div class="empty-box">No duplicate groups detected at <strong>${Math.round(threshold * 100)}%</strong> similarity. Your request queue is clean!</div>`;
    } else {
      wrap.innerHTML = groups.map((g) => {
        const idsJson = esc(JSON.stringify(g.members.map((m) => m.id)));
        return `
          <article class="group-card">
            <div class="group-head">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <span class="match-badge">${g.score}% Similarity Match</span>
                <span class="match-terms">Matched terms: ${g.common.map((w) => `<code>${esc(w)}</code>`).join("")}</span>
              </div>
              <span style="font-size:0.78rem;font-weight:700;color:#475569">${g.members.length} similar requests</span>
            </div>

            <div class="group-members">
              ${g.members.map((m, idx) => `
                <div class="member-card${idx === 0 ? " primary" : ""}">
                  <div class="member-top">
                    <span class="ticket-id">#${esc(m.id)}</span>
                    <span class="${idx === 0 ? "primary-tag" : "dup-tag"}">${idx === 0 ? "Primary Ticket" : "Possible Duplicate"}</span>
                  </div>
                  <strong>${esc(m.title)}</strong>
                  <p>${esc(m.description || "No description provided.")}</p>
                  <div class="member-meta">${esc(m.category)} &bull; ${esc(m.location)} &bull; By ${esc(m.reporter)}</div>
                </div>
              `).join("")}
            </div>

            <div class="group-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-dismiss="${esc(g.key)}">Not Duplicates</button>
              <button type="button" class="btn btn-teal btn-sm" data-merge="${idsJson}">Group &amp; Merge into #${esc(g.members[0].id)}</button>
            </div>
          </article>
        `;
      }).join("");
    }

    const mergedSec = document.getElementById("mergedSection");
    if (merged.length) {
      mergedSec.hidden = false;
      document.getElementById("mergedList").innerHTML = merged.map((r) => `
        <div class="merged-row">
          <span><strong>#${esc(r.id)}</strong> — ${esc(r.title)}</span>
          <span style="color:#0092A0;font-weight:700">Merged into #${esc(r.mergedInto)}</span>
        </div>
      `).join("");
    } else {
      mergedSec.hidden = true;
    }
  }

  document.getElementById("thresholdSlider").addEventListener("input", (e) => {
    threshold = Number(e.target.value) / 100;
    document.getElementById("thresholdVal").textContent = `${e.target.value}%`;
    render();
  });

  document.getElementById("rescanBtn").addEventListener("click", () => {
    render();
    toast("Re-scanned all requests for duplicates");
  });

  document.getElementById("resetDismissedBtn").addEventListener("click", () => {
    dismissed = [];
    saveDismissed();
    render();
    toast("Restored previously dismissed pairs");
  });

  document.addEventListener("click", (e) => {
    const mergeBtn = e.target.closest("[data-merge]");
    if (mergeBtn) {
      const ids = JSON.parse(mergeBtn.dataset.merge);
      mergeGroup(ids);
      return;
    }
    const disBtn = e.target.closest("[data-dismiss]");
    if (disBtn) {
      dismissed.push(disBtn.dataset.dismiss);
      saveDismissed();
      render();
      toast("Group dismissed as non-duplicate");
    }
  });

  render();
})();
