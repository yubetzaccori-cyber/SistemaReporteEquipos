(function (global) {
  "use strict";

  const app = global.MesaAyuda;
  const $ = app.$;

  function render() {
    const { tickets, assets } = app.data();
    const counts = ["Pendiente", "En proceso", "Resuelto"].map((status) => tickets.filter((ticket) => ticket.status === status).length);
    const ids = ["statPending", "statProgress", "statResolved"];
    $("statTotal").textContent = tickets.length;
    ids.forEach((id, index) => { $(id).textContent = counts[index]; });
    $("statAssets").textContent = assets.length;
    $("pendingBadge").textContent = counts[0];
    $("donutTotal").textContent = tickets.length;

    const colors = ["#d68a19", "#3478f6", "#1d9b70"];
    let offset = 0;
    const stops = counts.map((count, index) => {
      const start = offset;
      offset += tickets.length ? count / tickets.length * 100 : 0;
      return `${colors[index]} ${start}% ${offset}%`;
    });
    $("statusDonut").style.background = tickets.length ? `conic-gradient(${stops.join(",")})` : "#e8edf4";
    $("statusLegend").innerHTML = ["Pendientes", "En proceso", "Resueltas"].map((label, index) =>
      `<div class="legend-item"><span class="legend-dot" style="background:${colors[index]}"></span>${label}<b>${counts[index]}</b></div>`
    ).join("");

    $("recentList").innerHTML = tickets.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5).map((ticket) =>
      `<div class="recent-item"><div class="recent-symbol"><i data-lucide="life-buoy"></i></div><div class="recent-info"><b>${app.escape(ticket.subject)}</b><small>${app.escape(ticket.code)} · ${app.escape(ticket.requester)}</small></div><span class="status ${app.statusClass(ticket.status)}">${app.escape(ticket.status)}</span></div>`
    ).join("") || '<div class="empty-state">Todavía no hay incidencias registradas.</div>';
    app.icons();
  }

  app.modules.dashboard = { render };
})(window);
