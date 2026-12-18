(function (global) {
  "use strict";

  const modules = {};
  const emptyData = { schemaVersion: 2, tickets: [], assets: [], history: [] };
  let storageIssue = "";
  let toastTimer;

  function $(id) {
    return document.getElementById(id);
  }

  function escape(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function id() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") return global.crypto.randomUUID();
    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function todayISO() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dateText(value) {
    if (!value) return "—";
    const date = new Date(`${value.slice(0, 10)}T12:00:00`);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
  }

  function dateTimeText(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Fecha desconocida" : date.toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });
  }

  function slug(value) {
    return String(value).toLocaleLowerCase("es").replace(/\s+/g, "-");
  }

  function nextCode(prefix, records) {
    const historicalRecords = data().history || [];
    const max = [...records, ...historicalRecords].reduce((highest, record) => {
      const match = String(record.code || "").match(new RegExp(`^${prefix}-(\\d+)$`));
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return `${prefix}-${String(max + 1).padStart(4, "0")}`;
  }

  function statusClass(status) {
    return `status-${slug(status)}`;
  }

  function assetStatusClass(status) {
    if (status === "Operativo") return "status-resuelto";
    if (status === "En mantenimiento") return "status-pendiente";
    return "priority priority-crítica";
  }

  function toast(message, kind) {
    const element = $("toast");
    element.textContent = message;
    element.classList.toggle("toast-error", kind === "error");
    element.classList.add("show");
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(() => element.classList.remove("show"), 4200);
  }

  function openModal(id) {
    $(id).classList.add("open");
    document.body.classList.add("modal-open");
  }

  function closeModal(id) {
    $(id).classList.remove("open");
    if (!document.querySelector(".modal-backdrop.open")) document.body.classList.remove("modal-open");
  }

  function historyMarkup(entries) {
    if (!entries.length) return '<p class="history-empty">Sin cambios registrados para este elemento.</p>';
    return `<div class="history-list">${entries.map((entry) =>
      `<div class="history-item"><span class="history-marker"></span><div><b>${escape(entry.action)} · ${escape(entry.code)}</b><small>${escape(entry.summary)} · ${dateTimeText(entry.createdAt)}</small></div></div>`
    ).join("")}</div>`;
  }

  function data() {
    try {
      return global.MesaAyudaStore.get();
    } catch (error) {
      return emptyData;
    }
  }

  function icons() {
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
    }
  }

  function renderAll() {
    Object.keys(modules).forEach((name) => {
      if (typeof modules[name].render === "function") modules[name].render();
    });
  }

  function storageRecovered() {
    storageIssue = "";
    $("startupWarning").hidden = true;
    $("startupWarning").textContent = "";
    $("storageStatus").textContent = "Almacenamiento local";
    $("storageStatus").classList.remove("storage-warning");
  }

  function showView(name) {
    document.querySelectorAll(".page-view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
    document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
    const labels = { dashboard: "Panel principal", helpdesk: "Mesa de ayuda", inventory: "Inventario", reports: "Reportes" };
    $("crumb").textContent = labels[name] || labels.dashboard;
    $("sidebar").classList.remove("open");
    renderAll();
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    global.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csv(rows) {
    return "\uFEFF" + rows.map((row) => row.map((value) => {
      let text = String(value == null ? "" : value);
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    }).join(";")).join("\r\n");
  }

  function init() {
    try {
      global.MesaAyudaStore.load();
    } catch (error) {
      storageIssue = error.message;
      $("startupWarning").hidden = false;
      $("startupWarning").textContent = `${storageIssue} Puedes importar un respaldo válido desde Reportes para recuperar el sistema.`;
      $("storageStatus").textContent = "Requiere recuperación";
      $("storageStatus").classList.add("storage-warning");
    }

    document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
    document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.go)));
    $("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
    $("detailEditBtn").addEventListener("click", () => {
      const entity = $("detailEditBtn").dataset.entity;
      const module = modules[entity];
      if (module && typeof module.editDetail === "function") module.editDetail($("detailEditBtn").dataset.id);
    });
    document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal.id);
    }));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const modal = document.querySelector(".modal-backdrop.open");
        if (modal) closeModal(modal.id);
      }
    });
    global.addEventListener("storage", (event) => {
      if (event.key === "mesaAyuda_data_v2") {
        try {
          global.MesaAyudaStore.load();
          renderAll();
          toast("Los datos se actualizaron en otra pestaña.");
        } catch (error) {
          toast(error.message, "error");
        }
      }
    });

    Object.keys(modules).forEach((name) => {
      if (typeof modules[name].init === "function") modules[name].init();
    });
    $("today").textContent = new Date().toLocaleDateString("es-PE", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    renderAll();
    icons();
    if (storageIssue) toast("No se pudieron cargar los datos guardados. Importa una copia válida para recuperarlos.", "error");
  }

  global.MesaAyuda = {
    $,
    modules,
    store: global.MesaAyudaStore,
    data,
    id,
    todayISO,
    dateText,
    dateTimeText,
    nextCode,
    slug,
    escape,
    statusClass,
    assetStatusClass,
    historyMarkup,
    toast,
    openModal,
    closeModal,
    renderAll,
    download,
    csv,
    icons,
    storageRecovered
  };
  document.addEventListener("DOMContentLoaded", init);
})(window);
