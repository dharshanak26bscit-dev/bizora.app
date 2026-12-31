(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const MAX_PHOTOS = 3;
  const MAX_DIM = 900;

  let session = loadJson(SESSION_KEY, null, true);
  let state = loadState();
  let filterMode = "all";
  let activeId = null;
  let draftPhotos = [];

  function loadJson(key, fallback, allowSession = false) {
    try {
      const raw = localStorage.getItem(key) || (allowSession ? sessionStorage.getItem(key) : null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function loadState() {
    const parsed = loadJson(STORAGE_KEY, null);
    if (parsed && Array.isArray(parsed.requests) && parsed.requests.length) return parsed;
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31", description: "LED lamp flickers continuously after 7 PM." },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31", description: "Booster pump inspection assigned to technician Ravi." },
        { id: "BZ-105", title: "Clubhouse Wi-Fi Router Reset", category: "Community", priority: "Low", status: "Pending", location: "Clubhouse Hall", reporter: "Karthik Raj", date: "2026-12-29", description: "Signal drops." }
      ],
      notifications: [],
      notifUnread: false
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      showError("Storage limit reached. Try removing a photo before saving.");
      return false;
    }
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

  function showError(msg) {
    const el = document.getElementById("formAlert");
    el.textContent = msg;
    el.hidden = false;
  }

  function clearError() {
    const el = document.getElementById("formAlert");
    el.hidden = true;
    el.textContent = "";
  }

  function evaluateCompleteness(obj) {
    const missing = [];
    const hasTitle = String(obj.title || "").trim().length >= 4;
    const hasLoc = String(obj.location || "").trim().length >= 5;
    const hasDesc = String(obj.description || "").trim().length >= 25;
    const hasLandmark = Boolean(String(obj.landmark || "").trim());
    const hasPhone = Boolean(String(obj.contactPhone || "").trim());
    const hasTime = Boolean(String(obj.bestTime || "").trim());
    const hasPhotos = Array.isArray(obj.photos) && obj.photos.length > 0;

    if (!hasLoc) missing.push("Location");
    if (!hasDesc) missing.push("Detailed Description");
    if (!hasLandmark) missing.push("Landmark");
    if (!hasPhone) missing.push("Contact Phone");
    if (!hasTime) missing.push("Preferred Time");
    if (!hasPhotos) missing.push("Photo");

    const score = [hasTitle, hasLoc, hasDesc, hasLandmark, hasPhone, hasTime, hasPhotos].filter(Boolean).length;
    return {
      pct: Math.round((score / 7) * 100),
      missing,
      flags: { hasLoc, hasDesc, hasLandmark, hasPhone, hasTime, hasPhotos }
    };
  }

  function renderDraftPhotos() {
    document.getElementById("photoCountLabel").textContent = `${draftPhotos.length} / ${MAX_PHOTOS} photos`;
    document.getElementById("edPhotoGrid").innerHTML = draftPhotos.map((src, i) => `
      <div class="photo-thumb">
        <img src="${src}" alt="Attached photo ${i + 1}">
        <button type="button" class="photo-rm" data-rm-photo="${i}" aria-label="Remove photo">&times;</button>
      </div>
    `).join("");
  }

  function syncLiveCompleteness() {
    const draft = {
      title: document.getElementById("edTitle").value,
      location: document.getElementById("edLocation").value,
      landmark: document.getElementById("edLandmark").value,
      contactPhone: document.getElementById("edPhone").value,
      bestTime: document.getElementById("edBestTime").value,
      description: document.getElementById("edDesc").value,
      photos: draftPhotos
    };
    const comp = evaluateCompleteness(draft);
    document.getElementById("compPct").textContent = `${comp.pct}%`;
    document.getElementById("compFill").style.width = `${comp.pct}%`;

    document.getElementById("missLocation").hidden = comp.flags.hasLoc;
    document.getElementById("missLandmark").hidden = comp.flags.hasLandmark;
    document.getElementById("missPhone").hidden = comp.flags.hasPhone;
    document.getElementById("missTime").hidden = comp.flags.hasTime;
    document.getElementById("missDesc").hidden = comp.flags.hasDesc;
    document.getElementById("missPhotos").hidden = comp.flags.hasPhotos;

    document.getElementById("missingPills").innerHTML = comp.missing.length
      ? comp.missing.map((m) => `<span class="m-pill">Missing: ${esc(m)}</span>`).join("")
      : `<span class="m-pill all-good">All details complete!</span>`;
  }

  function renderList() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    const missingCount = valid.filter((r) => evaluateCompleteness(r).missing.length > 0).length;
    const completeCount = valid.length - missingCount;

    document.getElementById("kpiTotal").textContent = valid.length;
    document.getElementById("kpiMissing").textContent = missingCount;
    document.getElementById("kpiComplete").textContent = completeCount;

    const q = document.getElementById("reqSearch").value.trim().toLowerCase();
    const myName = session ? session.name.toLowerCase() : "";

    const list = valid.filter((r) => {
      const comp = evaluateCompleteness(r);
      if (filterMode === "missing" && comp.missing.length === 0) return false;
      if (filterMode === "open" && r.status === "Completed") return false;
      if (filterMode === "mine" && myName && String(r.reporter || "").toLowerCase() !== myName) return false;
      if (q) {
        return [r.id, r.title, r.category, r.location, r.reporter].join(" ").toLowerCase().includes(q);
      }
      return true;
    });

    const el = document.getElementById("reqList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-box">No submitted requests match this filter.</div>`;
      return;
    }

    el.innerHTML = list.map((r) => {
      const comp = evaluateCompleteness(r);
      const isFull = comp.pct === 100;
      return `
        <button type="button" class="req-item${r.id === activeId ? " active" : ""}" data-pick-id="${esc(r.id)}">
          <div class="req-item-top">
            <span class="ticket-id">#${esc(r.id)}</span>
            <span class="pct-pill ${isFull ? "pct-full" : "pct-low"}">${comp.pct}% complete</span>
          </div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.category)} &bull; ${esc(r.status)} &bull; ${esc(r.reporter)}</small>
          ${comp.missing.length ? `<div class="mini-miss">Needs: ${esc(comp.missing.slice(0, 3).join(", "))}${comp.missing.length > 3 ? "…" : ""}</div>` : ""}
        </button>
      `;
    }).join("");
  }

  function loadIntoEditor(id) {
    const req = state.requests.find((r) => r.id === id);
    if (!req) {
      document.getElementById("emptySelect").hidden = false;
      document.getElementById("editorWrap").hidden = true;
      return;
    }
    activeId = req.id;
    document.getElementById("emptySelect").hidden = true;
    document.getElementById("editorWrap").hidden = false;
    clearError();

    document.getElementById("editTicketId").textContent = `#${req.id}`;
    document.getElementById("editStatusBadge").textContent = req.status;
    document.getElementById("editHeading").textContent = `Editing: ${req.title}`;
    document.getElementById("trackLink").href = `track.html?id=${encodeURIComponent(req.id)}`;
    document.getElementById("completedNotice").hidden = req.status !== "Completed";

    const edits = Array.isArray(req.editHistory) ? req.editHistory : [];
    const editBadge = document.getElementById("editCountBadge");
    if (edits.length) {
      editBadge.hidden = false;
      editBadge.textContent = `Edited ${edits.length}×`;
    } else {
      editBadge.hidden = true;
    }

    document.getElementById("edTitle").value = req.title || "";
    document.getElementById("edCategory").value = req.category || "Maintenance";
    document.getElementById("edPriority").value = req.priority || "Medium";
    document.getElementById("edLocation").value = req.location || "";
    document.getElementById("edLandmark").value = req.landmark || "";
    document.getElementById("edPhone").value = req.contactPhone || "";
    document.getElementById("edBestTime").value = req.bestTime || "";
    document.getElementById("edDesc").value = req.description || "";
    document.getElementById("edChangeNote").value = "";

    draftPhotos = Array.isArray(req.photos) ? [...req.photos] : [];
    renderDraftPhotos();
    syncLiveCompleteness();

    const revSec = document.getElementById("revSection");
    if (edits.length) {
      revSec.hidden = false;
      document.getElementById("revList").innerHTML = [...edits].reverse().map((ev) => `
        <div class="rev-item">
          <small>${esc(ev.time)}</small>
          <strong>Updated by ${esc(ev.by)}</strong>
          <p>${esc(ev.summary)}</p>
        </div>
      `).join("");
    } else {
      revSec.hidden = true;
    }
  }

  function compressFile(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) return reject(new Error("Only image files are allowed."));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Role pill
  document.getElementById("rolePill").textContent = session ? session.name : "Resident Editor";

  // Live completeness listeners
  ["edTitle", "edLocation", "edLandmark", "edPhone", "edBestTime", "edDesc"].forEach((id) => {
    document.getElementById(id).addEventListener("input", syncLiveCompleteness);
    document.getElementById(id).addEventListener("change", syncLiveCompleteness);
  });

  document.getElementById("reqSearch").addEventListener("input", renderList);

  document.getElementById("pickerFilters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    filterMode = chip.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
    renderList();
  });

  document.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick-id]");
    if (pick) {
      loadIntoEditor(pick.dataset.pickId);
      renderList();
      return;
    }
    const rm = e.target.closest("[data-rm-photo]");
    if (rm) {
      draftPhotos.splice(Number(rm.dataset.rmPhoto), 1);
      renderDraftPhotos();
      syncLiveCompleteness();
    }
  });

  document.getElementById("addPhotoBtn").addEventListener("click", () => {
    if (draftPhotos.length >= MAX_PHOTOS) return showError(`Maximum ${MAX_PHOTOS} photos allowed per request.`);
    document.getElementById("edPhotoInput").click();
  });

  document.getElementById("edPhotoInput").addEventListener("change", async (e) => {
    clearError();
    const files = Array.from(e.target.files || []);
    const room = MAX_PHOTOS - draftPhotos.length;
    for (const file of files.slice(0, room)) {
      try {
        draftPhotos.push(await compressFile(file));
      } catch (err) {
        showError(err.message);
      }
    }
    e.target.value = "";
    renderDraftPhotos();
    syncLiveCompleteness();
  });

  document.getElementById("revertBtn").addEventListener("click", () => {
    if (activeId) {
      loadIntoEditor(activeId);
      toast("Reverted unsaved changes");
    }
  });

  document.getElementById("editForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();
    const req = state.requests.find((r) => r.id === activeId);
    if (!req) return;

    const newTitle = document.getElementById("edTitle").value.trim();
    const newCat = document.getElementById("edCategory").value;
    const newPrio = document.getElementById("edPriority").value;
    const newLoc = document.getElementById("edLocation").value.trim();
    const newLandmark = document.getElementById("edLandmark").value.trim();
    const newPhone = document.getElementById("edPhone").value.trim();
    const newBestTime = document.getElementById("edBestTime").value;
    const newDesc = document.getElementById("edDesc").value.trim();
    const changeNote = document.getElementById("edChangeNote").value.trim();

    if (newTitle.length < 4) return showError("Issue Title must be at least 4 characters.");
    if (!newLoc) return showError("Location / Block cannot be empty.");
    if (newDesc.length < 10) return showError("Description must be at least 10 characters.");

    const changed = [];
    if (newTitle !== req.title) changed.push("Title");
    if (newCat !== req.category) changed.push("Category");
    if (newPrio !== req.priority) changed.push("Priority");
    if (newLoc !== req.location) changed.push("Location");
    if (newLandmark !== (req.landmark || "")) changed.push("Landmark");
    if (newPhone !== (req.contactPhone || "")) changed.push("Contact Phone");
    if (newBestTime !== (req.bestTime || "")) changed.push("Preferred Time");
    if (newDesc !== (req.description || "")) changed.push("Description");
    const oldPhotoCount = Array.isArray(req.photos) ? req.photos.length : 0;
    if (draftPhotos.length !== oldPhotoCount || draftPhotos.some((p, i) => p !== (req.photos || [])[i])) {
      changed.push("Photos");
    }

    if (!changed.length && !changeNote) {
      return showError("No changes detected. Update any field or add missing information before saving.");
    }

    req.title = newTitle;
    req.category = newCat;
    req.priority = newPrio;
    req.location = newLoc;
    req.landmark = newLandmark;
    req.contactPhone = newPhone;
    req.bestTime = newBestTime;
    req.description = newDesc;
    req.photos = [...draftPhotos];
    req.updatedAt = new Date().toISOString();

    const by = session ? session.name : (req.reporter || "Resident");
    const timeStr = new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    const summary = changeNote || `Updated: ${changed.join(", ")}.`;

    if (!Array.isArray(req.editHistory)) req.editHistory = [];
    req.editHistory.push({ by, time: timeStr, fields: changed, summary });

    if (!Array.isArray(req.timeline)) req.timeline = [];
    req.timeline.push({ stage: "Info Updated", note: `${summary} (edited by ${by})`, time: timeStr });

    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      title: `Resident updated #${req.id}: ${changed.join(", ") || "details"}`,
      time: "Just now",
      type: "status",
      unread: true
    });
    state.notifUnread = true;

    if (!saveState()) return;
    renderList();
    loadIntoEditor(req.id);
    toast(`Saved updates to #${req.id}!`);
  });

  // Initial pick from ?id= or first item with missing info
  const urlId = new URLSearchParams(window.location.search).get("id");
  const valid = state.requests.filter((r) => !r.mergedInto);
  if (urlId && valid.some((r) => r.id === urlId)) {
    activeId = urlId;
  } else {
    activeId = valid.find((r) => evaluateCompleteness(r).missing.length > 0)?.id || valid[0]?.id || null;
  }
  renderList();
  loadIntoEditor(activeId);
})();
