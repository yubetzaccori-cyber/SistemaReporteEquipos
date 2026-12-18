(function (global) {
  "use strict";

  const app = global.MesaAyuda;
  const $ = app.$;
  let monthlyChart;

  function renderBars(containerId, labels, values, colors) {
    const max = Math.max(...values, 1);
    $(containerId).innerHTML = labels.map((label, index) =>
      `<div><div class="bar-row-head"><span>${app.escape(label)}</span><b>${values[index]}</b></div><div class="bar-track"><div class="bar-fill" style="width:${values[index] / max * 100}%;background:${colors[index]}"></div></div></div>`
    ).join("");
  }

  function renderMonthly(tickets) {
    const labels = [];
    const values = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      labels.push(date.toLocaleDateString("es-PE", { month: "short", year: "2-digit" }));
      values.push(tickets.filter((ticket) => ticket.date.slice(0, 7) === key).length);
    }
    if (monthlyChart) {
      monthlyChart.data.labels = labels;
      monthlyChart.data.datasets[0].data = values;
      monthlyChart.update();
    } else if (global.Chart) {
      monthlyChart = new global.Chart($("monthlyChart"), {
        type: "bar",
        data: { labels, datasets: [{ label: "Incidencias", data: values, backgroundColor: "#3478f6", borderRadius: 6, maxBarThickness: 42 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
    } else {
      renderBars("monthlyFallback", labels, values, labels.map(() => "#3478f6"));
    }
  }

  function render() {
    const { tickets, assets, history } = app.data();
    const resolved = tickets.filter((ticket) => ticket.status === "Resuelto").length;
    $("reportTickets").textContent = tickets.length;
    $("resolutionRate").textContent = `${tickets.length ? Math.round(resolved / tickets.length * 100) : 0}%`;
    $("reportAssets").textContent = assets.length;
    $("reportHistoryCount").textContent = history.length;

    renderBars("reportStatusBars", ["Pendientes", "En proceso", "Resueltas"],
      ["Pendiente", "En proceso", "Resuelto"].map((status) => tickets.filter((ticket) => ticket.status === status).length),
      ["#d68a19", "#3478f6", "#1d9b70"]);
    renderBars("reportPriorityBars", ["Baja", "Media", "Alta", "Crítica"],
      ["Baja", "Media", "Alta", "Crítica"].map((priority) => tickets.filter((ticket) => ticket.priority === priority).length),
      ["#9aa6b6", "#3478f6", "#e08c35", "#d94c57"]);
    renderBars("reportCategoryBars", ["Hardware", "Software", "Redes", "Accesos", "Impresión", "Otro"],
      ["Hardware", "Software", "Redes", "Accesos", "Impresión", "Otro"].map((category) => tickets.filter((ticket) => ticket.category === category).length),
      ["#3478f6", "#8065d8", "#1d9b70", "#e08c35", "#d94c57", "#9aa6b6"]);
    renderBars("reportAssetBars", ["Operativos", "En mantenimiento", "Fuera de servicio"],
      ["Operativo", "En mantenimiento", "Fuera de servicio"].map((status) => assets.filter((asset) => asset.status === status).length),
      ["#1d9b70", "#d68a19", "#d94c57"]);
    renderBars("reportAssetCategoryBars", ["Computadoras", "Impresoras", "Proyectores", "Routers", "Otros"],
      ["Computadora", "Impresora", "Proyector", "Router", "Otro"].map((category) => assets.filter((asset) => asset.category === category).length),
      ["#3478f6", "#8065d8", "#1d9b70", "#e08c35", "#9aa6b6"]);
    renderMonthly(tickets);
    $("reportHistory").innerHTML = history.slice(0, 8).map((entry) =>
      `<div class="history-item"><span class="history-marker"></span><div><b>${app.escape(entry.action)} · ${app.escape(entry.code)}</b><small>${app.escape(entry.summary)} · ${app.dateTimeText(entry.createdAt)}</small></div></div>`
    ).join("") || '<div class="empty-state">Aún no hay cambios registrados.</div>';
  }

  function init() {
    $("downloadBackupBtn").addEventListener("click", () => {
      const data = app.data();
      app.download("respaldo_mesa_ayuda.json", JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2), "application/json");
    });
    $("importBackupBtn").addEventListener("click", () => $("backupFile").click());
    $("backupFile").addEventListener("change", async (event) => {
      const file = event.currentTarget.files[0];
      event.currentTarget.value = "";
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const validated = app.store.validate(parsed);
        const ticketLabel = validated.tickets.length === 1 ? "incidencia" : "incidencias";
        const assetLabel = validated.assets.length === 1 ? "equipo" : "equipos";
        if (!global.confirm(`El respaldo contiene ${validated.tickets.length} ${ticketLabel} y ${validated.assets.length} ${assetLabel}. Reemplazará los datos actuales. ¿Continuar?`)) return;
        app.store.replace(validated);
        app.storageRecovered();
        app.renderAll();
        app.toast("Respaldo restaurado correctamente.");
      } catch (error) {
        app.toast(`No se importó el respaldo: ${error.message}`, "error");
      }
    });
    $("exportReportBtn").addEventListener("click", () => {
      const { tickets } = app.data();
      app.download("reporte_incidencias.csv", app.csv([
        ["Métrica", "Categoría", "Cantidad"],
        ...["Pendiente", "En proceso", "Resuelto"].map((status) => ["Estado", status, tickets.filter((ticket) => ticket.status === status).length]),
        ...["Baja", "Media", "Alta", "Crítica"].map((priority) => ["Prioridad", priority, tickets.filter((ticket) => ticket.priority === priority).length]),
        ...["Hardware", "Software", "Redes", "Accesos", "Impresión", "Otro"].map((category) => ["Categoría", category, tickets.filter((ticket) => ticket.category === category).length])
      ]), "text/csv;charset=utf-8");
    });
  }

  app.modules.reports = { init, render };
})(window);
