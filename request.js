(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";
  const SESSION_KEY = "bizora_session_v1";
  const MAX_PHOTOS = 3;
  const MAX_DIM = 960;

  let uploadedPhotos = [];

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests)) return parsed;
      }
    } catch (_) {}
    return { requests: [], announcements: [], neighbors: [], messages: [], notifications: [], notifUnread: false };
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      showError("Storage is full. Try removing one photo or using smaller images.");
      return false;
    }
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

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("Please upload image files only (JPG, PNG, WebP)."));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error(`${file.name} exceeds 12 MB.`));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image format."));
        img.onload = () => {
          const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve({
            name: file.name,
            dataUrl: canvas.toDataURL("image/jpeg", 0.72)
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleFiles(fileList) {
    clearError();
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const remaining = MAX_PHOTOS - uploadedPhotos.length;
    if (remaining <= 0) {
      showError(`You can upload up to ${MAX_PHOTOS} photos per request.`);
      return;
    }

    for (const file of files.slice(0, remaining)) {
      try {
        const compressed = await compressImage(file);
        uploadedPhotos.push(compressed);
      } catch (err) {
        showError(err.message);
      }
    }
    if (files.length > remaining) {
      showError(`Added ${remaining} photo(s). Maximum is ${MAX_PHOTOS} photos per request.`);
    }
    renderPhotos();
    updatePreview();
  }

  function renderPhotos() {
    document.getElementById("photoCount").textContent = `${uploadedPhotos.length} / ${MAX_PHOTOS} added`;
    const grid = document.getElementById("photoPreviewGrid");
    grid.innerHTML = uploadedPhotos.map((p, idx) => `
      <div class="photo-thumb">
        <img src="${p.dataUrl}" alt="${p.name.replace(/"/g, "&quot;")}">
        <button type="button" class="photo-remove" data-remove="${idx}" aria-label="Remove photo">&times;</button>
        <div class="photo-caption">${p.name.replace(/[<>]/g, "")}</div>
      </div>
    `).join("");
  }

  function updatePreview() {
    const title = document.getElementById("issueTitle").value.trim();
    const desc = document.getElementById("issueDescription").value.trim();
    const cat = document.getElementById("issueCategory").value;
    const block = document.getElementById("issueBlock").value;
    const spot = document.getElementById("issueSpot").value.trim();
    const priority = document.getElementById("issuePriority").value;
    const reporter = document.getElementById("issueReporter").value.trim();

    document.getElementById("titleCount").textContent = `${document.getElementById("issueTitle").value.length} / 80`;
    document.getElementById("descCount").textContent = `${document.getElementById("issueDescription").value.length} / 500`;

    document.getElementById("prevTitle").textContent = title || "Your issue title will appear here";
    document.getElementById("prevDesc").textContent = desc || "Add a clear description to help the maintenance or community team respond faster.";
    document.getElementById("prevCategory").textContent = cat;
    document.getElementById("prevLocation").textContent = spot ? `${block}, ${spot}` : block;
    document.getElementById("prevReporter").textContent = reporter || "Resident";

    const badge = document.getElementById("prevPriority");
    badge.textContent = priority;
    badge.className = `priority-badge priority-${priority.toLowerCase()}`;

    const prevPhotos = document.getElementById("prevPhotos");
    if (uploadedPhotos.length) {
      prevPhotos.hidden = false;
      prevPhotos.innerHTML = uploadedPhotos.map((p) => `<img src="${p.dataUrl}" alt="Attached preview">`).join("");
    } else {
      prevPhotos.hidden = true;
      prevPhotos.innerHTML = "";
    }
  }

  // Init user info
  const session = loadSession();
  const userPill = document.getElementById("headerUserPill");
  if (session) {
    userPill.textContent = `${session.name} (${session.role === "administrator" ? "Admin" : "Resident"})`;
    document.getElementById("issueReporter").value = session.name;
    if (session.unitOrDept && session.role === "resident") {
      const m = session.unitOrDept.match(/Block\s+[A-D]/i);
      if (m) {
        const blockSelect = document.getElementById("issueBlock");
        const opt = Array.from(blockSelect.options).find((o) => o.value.toLowerCase() === m[0].toLowerCase());
        if (opt) blockSelect.value = opt.value;
      }
      document.getElementById("issueSpot").value = session.unitOrDept;
    }
  } else {
    document.getElementById("issueReporter").value = "Resident";
  }

  // Category selection
  document.getElementById("categoryGrid").addEventListener("click", (e) => {
    const card = e.target.closest(".cat-card");
    if (!card) return;
    document.querySelectorAll(".cat-card").forEach((c) => {
      const active = c === card;
      c.classList.toggle("active", active);
      c.setAttribute("aria-checked", String(active));
    });
    document.getElementById("issueCategory").value = card.dataset.category;
    updatePreview();
  });

  // Live preview inputs
  ["issueTitle", "issueDescription", "issueBlock", "issueSpot", "issuePriority", "issueReporter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updatePreview);
    document.getElementById(id).addEventListener("change", updatePreview);
  });

  // Photo controls
  const dropzone = document.getElementById("dropzone");
  const photoInput = document.getElementById("photoInput");
  const cameraInput = document.getElementById("cameraInput");

  document.getElementById("browseBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    photoInput.click();
  });
  document.getElementById("cameraBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    cameraInput.click();
  });
  dropzone.addEventListener("click", () => photoInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      photoInput.click();
    }
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    handleFiles(e.dataTransfer.files);
  });

  photoInput.addEventListener("change", (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  });
  cameraInput.addEventListener("change", (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  });

  document.getElementById("photoPreviewGrid").addEventListener("click", (e) => {
    const rm = e.target.closest("[data-remove]");
    if (!rm) return;
    uploadedPhotos.splice(Number(rm.dataset.remove), 1);
    renderPhotos();
    updatePreview();
  });

  // Submit
  document.getElementById("issueForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();

    const title = document.getElementById("issueTitle").value.trim();
    const category = document.getElementById("issueCategory").value;
    const block = document.getElementById("issueBlock").value;
    const spot = document.getElementById("issueSpot").value.trim();
    const priority = document.getElementById("issuePriority").value;
    const reporter = document.getElementById("issueReporter").value.trim();
    const description = document.getElementById("issueDescription").value.trim();

    if (title.length < 4) {
      showError("Please enter a clear issue title (at least 4 characters).");
      document.getElementById("issueTitle").focus();
      return;
    }
    if (!spot) {
      showError("Please enter the specific location (e.g., Floor 2, near Lift 1).");
      document.getElementById("issueSpot").focus();
      return;
    }
    if (description.length < 10) {
      showError("Please provide a brief description (at least 10 characters).");
      document.getElementById("issueDescription").focus();
      return;
    }

    const state = loadState();
    const nextNum = state.requests.reduce((max, r) => {
      const n = parseInt(String(r.id).replace(/\D/g, ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 100) + 1;

    const uniqueSuffix = Math.random().toString(36).slice(2, 6).toUpperCase().padStart(4, "0");
    const trackingCode = `TRK-2026-${nextNum}-${uniqueSuffix}`;
    const createdDate = new Date().toISOString().slice(0, 10);

    const newTicket = {
      id: `BZ-${nextNum}`,
      trackingCode,
      title,
      category,
      priority,
      status: "Pending",
      location: `${block}, ${spot}`,
      reporter: reporter || "Resident",
      date: createdDate,
      createdAt: new Date().toISOString(),
      description,
      photos: uploadedPhotos.map((p) => p.dataUrl),
      timeline: [
        { stage: "Submitted", note: `Request #BZ-${nextNum} logged with tracking code ${trackingCode}.`, time: createdDate }
      ]
    };

    state.requests.unshift(newTicket);
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      title: `New ${priority.toLowerCase()} request #${newTicket.id}: ${title}`,
      time: "Just now",
      type: "reminder",
      unread: true
    });
    state.notifUnread = true;

    if (!saveState(state)) return;

    document.getElementById("successTicketId").textContent = `#${newTicket.id} • ${trackingCode}`;
    const trackBtn = document.getElementById("trackNewBtn");
    if (trackBtn) trackBtn.href = `track.html?id=${encodeURIComponent(newTicket.id)}`;
    document.getElementById("successMsg").textContent = uploadedPhotos.length
      ? `Logged with ${uploadedPhotos.length} photo(s) under ${category} (${newTicket.location}). Save your unique ID to track progress.`
      : `Logged under ${category} (${newTicket.location}). Save your unique ID to track progress anytime.`;
    document.getElementById("successModal").hidden = false;
  });

  document.getElementById("resetFormBtn").addEventListener("click", () => {
    setTimeout(() => {
      uploadedPhotos = [];
      renderPhotos();
      clearError();
      updatePreview();
    }, 0);
  });

  document.getElementById("submitAnotherBtn").addEventListener("click", () => {
    document.getElementById("successModal").hidden = true;
    document.getElementById("issueForm").reset();
    uploadedPhotos = [];
    if (session) document.getElementById("issueReporter").value = session.name;
    renderPhotos();
    updatePreview();
  });

  // Pre-select category from ?category= query parameter
  const urlCat = new URLSearchParams(window.location.search).get("category");
  if (urlCat) {
    const targetCard = Array.from(document.querySelectorAll(".cat-card")).find(
      (c) => c.dataset.category.toLowerCase() === urlCat.toLowerCase()
    );
    if (targetCard) {
      document.querySelectorAll(".cat-card").forEach((c) => {
        const active = c === targetCard;
        c.classList.toggle("active", active);
        c.setAttribute("aria-checked", String(active));
      });
      document.getElementById("issueCategory").value = targetCard.dataset.category;
    }
  }

  // Live duplicate request check while typing title
  const STOP_WORDS = new Set(["the", "and", "for", "with", "near", "from", "that", "this", "not", "on", "in", "at", "to", "of", "by", "is"]);
  function checkDuplicateTitle() {
    const title = document.getElementById("issueTitle").value.trim().toLowerCase();
    const box = document.getElementById("dupWarning");
    if (!box || title.length < 6) {
      if (box) box.hidden = true;
      return;
    }
    const tokens = title.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    if (tokens.length < 2) {
      box.hidden = true;
      return;
    }
    const state = loadState();
    const matches = (state.requests || [])
      .filter((r) => !r.mergedInto)
      .map((r) => {
        const hay = `${r.title} ${r.location}`.toLowerCase();
        const hits = tokens.filter((t) => hay.includes(t));
        return { r, ratio: hits.length / tokens.length, hits };
      })
      .filter((x) => x.hits.length >= 2 && x.ratio >= 0.45)
      .sort((a, b) => b.ratio - a.ratio)
      .slice(0, 2);

    if (!matches.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = `<strong>Possible duplicate detected:</strong> ` + matches.map(({ r }) =>
      `#${r.id} "${r.title.replace(/[<>]/g, "")}" (<a href="board.html">support instead</a>)`
    ).join(" &bull; ");
  }
  document.getElementById("issueTitle").addEventListener("input", checkDuplicateTitle);

  updatePreview();
})();
