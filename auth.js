(() => {
  const USERS_KEY = "bizora_users_v1";
  const SESSION_KEY = "bizora_session_v1";
  const ADMIN_INVITE_CODE = "BIZORA-ADMIN";

  const SEED_USERS = [
    {
      id: "USR-RES-1",
      name: "Ananya Verma",
      email: "ananya@bizora.app",
      phone: "+91 98400 11223",
      role: "resident",
      unitOrDept: "Block B - 302",
      passwordHash: simpleHash("resident123"),
      initials: "AV"
    },
    {
      id: "USR-ADM-1",
      name: "Dharshana K.",
      email: "admin@bizora.app",
      phone: "+91 98400 99887",
      role: "administrator",
      unitOrDept: "Community Admin",
      passwordHash: simpleHash("admin123"),
      initials: "DK"
    }
  ];

  let selectedRole = "resident";
  let selectedMode = "login";

  function simpleHash(input) {
    // Deterministic lightweight client-side demo hash (works offline & on file://)
    let h1 = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      h1 ^= input.charCodeAt(i);
      h1 = Math.imul(h1, 0x01000193);
    }
    return "bz_" + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  function makeInitials(name) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ? p[0].toUpperCase() : "")
      .join("") || "BZ";
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    saveUsers(SEED_USERS);
    return structuredClone(SEED_USERS);
  }

  function saveUsers(users) {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (_) {}
  }

  function saveSession(user, remember = true) {
    const session = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      unitOrDept: user.unitOrDept,
      initials: user.initials || makeInitials(user.name),
      loginAt: new Date().toISOString()
    };
    try {
      if (remember) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (_) {}
  }

  function showAlert(msg, type = "error") {
    const el = document.getElementById("authAlert");
    el.textContent = msg;
    el.className = `alert-banner ${type}`;
    el.hidden = false;
  }

  function clearAlert() {
    const el = document.getElementById("authAlert");
    el.hidden = true;
    el.textContent = "";
  }

  function syncUI() {
    const isAdmin = selectedRole === "administrator";
    const isRegister = selectedMode === "register";
    const roleLabel = isAdmin ? "Administrator" : "Resident";

    document.querySelectorAll(".role-btn").forEach((btn) => {
      const active = btn.dataset.role === selectedRole;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });

    document.querySelectorAll(".mode-tab").forEach((tab) => {
      const active = tab.dataset.mode === selectedMode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    document.getElementById("loginForm").hidden = isRegister;
    document.getElementById("registerForm").hidden = !isRegister;
    document.getElementById("residentFields").hidden = isAdmin;
    document.getElementById("adminFields").hidden = !isAdmin;

    document.getElementById("authHeading").textContent = isRegister
      ? `Create ${roleLabel} Account`
      : "Welcome back";
    document.getElementById("authSub").textContent = isRegister
      ? (isAdmin
          ? "Register with your department and admin invite code."
          : "Join Greenview Heights to raise requests and get live updates.")
      : `Sign in to access your ${roleLabel.toLowerCase()} dashboard.`;

    const chip = document.getElementById("loginRoleChip");
    chip.textContent = `${roleLabel} Portal`;
    chip.classList.toggle("admin", isAdmin);

    const loginBtn = document.getElementById("loginSubmitBtn");
    loginBtn.textContent = `Sign In as ${roleLabel}`;
    loginBtn.classList.toggle("admin-theme", isAdmin);

    const regBtn = document.getElementById("regSubmitBtn");
    regBtn.textContent = `Create ${roleLabel} Account`;
    regBtn.classList.toggle("admin-theme", isAdmin);

    document.getElementById("regUnit").required = isRegister && !isAdmin;
    document.getElementById("regAdminCode").required = isRegister && isAdmin;
    clearAlert();
  }

  function updateStrength(pw) {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const fill = document.getElementById("pwStrengthFill");
    const text = document.getElementById("pwStrengthText");
    const states = [
      { w: "0%", bg: "transparent", msg: "Use at least 6 characters with numbers or symbols" },
      { w: "28%", bg: "#E05260", msg: "Weak — add numbers or extra characters" },
      { w: "55%", bg: "#F59E0B", msg: "Fair — good start, symbols make it stronger" },
      { w: "80%", bg: "#1458B8", msg: "Strong password" },
      { w: "100%", bg: "#00B8BC", msg: "Very strong password" }
    ];
    const st = pw ? states[Math.max(1, score)] : states[0];
    fill.style.width = st.w;
    fill.style.background = st.bg;
    text.textContent = st.msg;
  }

  // Event wiring
  document.querySelectorAll(".role-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRole = btn.dataset.role;
      syncUI();
    });
  });

  document.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      selectedMode = tab.dataset.mode;
      syncUI();
    });
  });

  document.querySelectorAll(".toggle-pw").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
    });
  });

  document.getElementById("regPassword").addEventListener("input", (e) => {
    updateStrength(e.target.value);
  });

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const remember = document.getElementById("rememberMe").checked;

    if (!email || !password) {
      showAlert("Please enter both your email and password.");
      return;
    }

    const users = loadUsers();
    const matched = users.find((u) => u.email.toLowerCase() === email);
    if (!matched || matched.passwordHash !== simpleHash(password)) {
      showAlert("Invalid email or password. Try the demo accounts below.");
      return;
    }

    if (matched.role !== selectedRole) {
      const expected = matched.role === "administrator" ? "Administrator" : "Resident";
      showAlert(`This account is registered as ${expected}. Switch the role tab to sign in.`);
      return;
    }

    saveSession(matched, remember);
    showAlert(`Signed in as ${matched.name}! Redirecting to dashboard...`, "success");
    setTimeout(() => { window.location.href = "index.html"; }, 450);
  });

  document.getElementById("registerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const phone = document.getElementById("regPhone").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirm = document.getElementById("regConfirm").value;
    const isAdmin = selectedRole === "administrator";
    const unit = document.getElementById("regUnit").value.trim();
    const dept = document.getElementById("regDept").value;
    const adminCode = document.getElementById("regAdminCode").value.trim();

    if (!name || !email) {
      showAlert("Please fill in your full name and email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      showAlert("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirm) {
      showAlert("Passwords do not match.");
      return;
    }
    if (!isAdmin && !unit) {
      showAlert("Please enter your Block / Apartment number.");
      return;
    }
    if (isAdmin && adminCode.toUpperCase() !== ADMIN_INVITE_CODE) {
      showAlert("Invalid Admin Access Code. Use BIZORA-ADMIN for demo registration.");
      return;
    }

    const users = loadUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      showAlert("An account with this email already exists. Please sign in instead.");
      return;
    }

    const newUser = {
      id: `USR-${Date.now().toString(36).toUpperCase()}`,
      name,
      email,
      phone,
      role: selectedRole,
      unitOrDept: isAdmin ? dept : unit,
      passwordHash: simpleHash(password),
      initials: makeInitials(name)
    };

    users.push(newUser);
    saveUsers(users);
    saveSession(newUser, true);
    showAlert(`Account created! Welcome to BIZORA, ${name}.`, "success");
    setTimeout(() => { window.location.href = "index.html"; }, 500);
  });

  document.getElementById("demoResidentBtn").addEventListener("click", () => {
    const users = loadUsers();
    const resident = users.find((u) => u.role === "resident") || SEED_USERS[0];
    saveSession(resident, true);
    showAlert(`Signing in as Resident (${resident.name})...`, "success");
    setTimeout(() => { window.location.href = "index.html"; }, 350);
  });

  document.getElementById("demoAdminBtn").addEventListener("click", () => {
    const users = loadUsers();
    const admin = users.find((u) => u.role === "administrator") || SEED_USERS[1];
    saveSession(admin, true);
    showAlert(`Signing in as Administrator (${admin.name})...`, "success");
    setTimeout(() => { window.location.href = "index.html"; }, 350);
  });

  // Pre-seed users & support query params like auth.html?mode=register&role=administrator
  loadUsers();
  const params = new URLSearchParams(window.location.search);
  if (params.get("role") === "administrator") selectedRole = "administrator";
  if (params.get("mode") === "register") selectedMode = "register";
  syncUI();
})();
