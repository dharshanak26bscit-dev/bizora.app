(() => {
  const STORAGE_KEY = "bizora_dashboard_state_v1";

  let state = loadState();
  let selectedDate = pickInitialDate();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.requests) && parsed.requests.length) return parsed;
      }
    } catch (_) {}
    return {
      requests: [
        { id: "BZ-101", title: "Main Gate Streetlight Flickering", category: "Maintenance", priority: "High", status: "Pending", location: "Block A, Gate 1", reporter: "Arun Prasad", date: "2026-12-31" },
        { id: "BZ-102", title: "Low Water Pressure on 3rd Floor", category: "Utilities", priority: "High", status: "In Progress", location: "Block C, Floor 3", reporter: "Meera Nair", date: "2026-12-31" },
        { id: "BZ-103", title: "CCTV Camera Angle Misaligned", category: "Security", priority: "High", status: "Pending", location: "Block B, Parking Lot", reporter: "Suresh Babu", date: "2026-12-30" },
        { id: "BZ-106", title: "Lift Intercom Verification", category: "Security", priority: "Medium", status: "Completed", location: "Block A, Lift 2", reporter: "Anitha S.", date: "2026-12-29", resolvedBy: "Security Team" },
        { id: "BZ-107", title: "Overhead Tank Cleaning", category: "Utilities", priority: "High", status: "Completed", location: "Block D, Terrace", reporter: "Dharshana K.", date: "2026-12-28", resolvedBy: "AquaCare Team" }
      ]
    };
  }

  function pickInitialDate() {
    const dates = state.requests.map((r) => r.date).filter(Boolean).sort();
    return dates.length ? dates[dates.length - 1] : "2026-12-31";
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

  function formatReadableDate(iso) {
    if (iso === "all") return "All Recent Recorded Days";
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }

  function renderChart(valid) {
    const map = {};
    valid.forEach((r) => {
      const d = r.date || "2026-12-31";
      if (!map[d]) map[d] = { sub: 0, comp: 0 };
      map[d].sub++;
      if (r.status === "Completed") map[d].comp++;
    });

    const days = Object.keys(map).sort().slice(-7);
    const maxVal = Math.max(...days.flatMap((d) => [map[d].sub, map[d].comp]), 1);
    const W = 680, H = 210, pL = 36, pR = 20, pT = 18, pB = 34;
    const cW = W - pL - pR, cH = H - pT - pB;
    const gW = cW / Math.max(days.length, 1);
    const bW = Math.min(26, gW * 0.28);

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = pT + (cH / 4) * i;
      const val = Math.round(maxVal * (1 - i / 4));
      grid += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="#E6ECF5" stroke-dasharray="3 3"/>`;
      grid += `<text x="${pL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B7A90">${val}</text>`;
    }

    const bars = days.map((d, i) => {
      const cx = pL + gW * i + gW / 2;
      const hs = (map[d].sub / maxVal) * cH;
      const hc = (map[d].comp / maxVal) * cH;
      const label = d.slice(5);
      return `
        <rect x="${cx - bW - 3}" y="${pT + cH - hs}" width="${bW}" height="${hs}" rx="5" fill="#1458B8"><title>${d}: ${map[d].sub} submitted</title></rect>
        <rect x="${cx + 3}" y="${pT + cH - hc}" width="${bW}" height="${hc}" rx="5" fill="#00CFC5"><title>${d}: ${map[d].comp} completed</title></rect>
        <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="${d === selectedDate ? "#0B2E70" : "#64748B"}">${label}</text>
      `;
    }).join("");

    document.getElementById("trendChartWrap").innerHTML = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily submissions and completions chart">${grid}${bars}</svg>`;
  }

  function renderSection(elId, countId, items, emptyMsg) {
    document.getElementById(countId).textContent = items.length;
    document.getElementById(elId).innerHTML = items.length
      ? items.map((r) => `
        <article class="sec-item">
          <div class="sec-item-top">
            <span class="ticket-id">#${esc(r.id)}</span>
            <span class="badge">${esc(r.category)}</span>
          </div>
          <strong>${esc(r.title)}</strong>
          <small>${esc(r.location)} &bull; ${esc(r.reporter)} &bull; ${esc(r.date || "")}</small>
        </article>
      `).join("")
      : `<div class="empty-sec">${emptyMsg}</div>`;
  }

  function render() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    const submissions = selectedDate === "all" ? valid : valid.filter((r) => r.date === selectedDate);
    const pending = valid.filter((r) => r.status !== "Completed");
    const completed = (selectedDate === "all" ? valid : valid.filter((r) => r.date === selectedDate || selectedDate === "all")).filter((r) => r.status === "Completed");
    const allCompleted = valid.filter((r) => r.status === "Completed");
    const displayCompleted = completed.length ? completed : allCompleted;
    const rate = valid.length ? Math.round((allCompleted.length / valid.length) * 100) : 0;

    document.getElementById("reportDateLabel").textContent = `Showing activity for ${formatReadableDate(selectedDate)}`;
    document.getElementById("kpiSub").textContent = submissions.length;
    document.getElementById("kpiSubHint").textContent = selectedDate === "all" ? "Across all recorded dates" : `Submitted on ${selectedDate}`;
    document.getElementById("kpiPending").textContent = pending.length;
    document.getElementById("kpiCompleted").textContent = completed.length;
    document.getElementById("kpiRate").textContent = `${rate}%`;
    document.getElementById("kpiRateBar").style.width = `${rate}%`;

    // Quick date pills
    const uniqueDates = [...new Set(valid.map((r) => r.date).filter(Boolean))].sort().slice(-3).reverse();
    document.getElementById("quickDates").innerHTML =
      `<button type="button" class="qd-btn${selectedDate === "all" ? " active" : ""}" data-qdate="all">All Days</button>` +
      uniqueDates.map((d) => `<button type="button" class="qd-btn${selectedDate === d ? " active" : ""}" data-qdate="${d}">${d.slice(5)}</button>`).join("");

    renderChart(valid);
    renderSection("listSub", "cntSub", submissions, "No requests submitted on this date.");
    renderSection("listPend", "cntPend", pending, "Zero pending issues! Great job.");
    renderSection("listComp", "cntComp", displayCompleted, "No completed activities recorded yet.");

    document.getElementById("generatedAt").textContent = new Date().toLocaleString();
  }

  function exportCSV() {
    const valid = state.requests.filter((r) => !r.mergedInto);
    const lines = [
      ["Section", "ID", "Title", "Category", "Priority", "Status", "Location", "Date"].join(","),
      ...valid.map((r) => [
        r.status === "Completed" ? "Completed Activity" : "Pending Issue",
        r.id, r.title, r.category, r.priority, r.status, r.location, r.date || ""
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bizora-daily-report-${selectedDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(`Exported bizora-daily-report-${selectedDate}.csv`);
  }

  const dateInput = document.getElementById("reportDateInput");
  if (selectedDate !== "all") dateInput.value = selectedDate;

  dateInput.addEventListener("change", () => {
    selectedDate = dateInput.value || "all";
    render();
  });

  document.getElementById("quickDates").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qdate]");
    if (!btn) return;
    selectedDate = btn.dataset.qdate;
    if (selectedDate !== "all") dateInput.value = selectedDate;
    render();
  });

  document.getElementById("printReportBtn").addEventListener("click", () => window.print());
  document.getElementById("exportCsvBtn").addEventListener("click", exportCSV);

  render();
})();
