(function (global) {
  "use strict";

  const app = global.MesaAyuda;
  const $ = app.$;
  const statuses = ["Pendiente", "En proceso", "Resuelto"];
  const priorities = ["Baja", "Media", "Alta", "Crítica"];
  const categories = ["Hardware", "Software", "Redes", "Accesos", "Impresión", "Otro"];
  function openForm(ticket) {
    $("ticketForm").reset();
    $("ticketId").value = ticket ? ticket.id : "";
    $("ticketModalTitle").textContent = ticket ? "Editar incidencia" : "Registrar incidencia";
    if (ticket) {
      $("requester").value = ticket.requester;
      $("department").value = ticket.department;
      $("subject").value = ticket.subject;
      $("description").value = ticket.description;
      $("ticketCategory").value = ticket.category;
      $("priority").value = ticket.priority;
      $("ticketStatus").value = ticket.status;
      $("assignee").value = ticket.assignee;
    }
    app.openModal("ticketModal");
    $("requester").focus();
  }

  function render() {
    const data = app.data();
    const query = $("ticketSearch").value.trim().toLocaleLowerCase("es");
    const status = $("statusFilter").value;
    const priority = $("priorityFilter").value;
    const category = $("ticketCategoryFilter").value;
    const visible = data.tickets.filter((ticket) =>
      (!status || ticket.status === status) &&
      (!priority || ticket.priority === priority) &&
      (!category || ticket.category === category) &&
      [ticket.code, ticket.requester, ticket.department, ticket.subject, ticket.description, ticket.assignee, ticket.category]
        .join(" ").toLocaleLowerCase("es").includes(query)
    );
    $("ticketTable").innerHTML = visible.map((ticket) =>
      `<tr><td>${app.escape(ticket.code)}</td><td><b>${app.escape(ticket.subject)}</b><small class="cell-subtitle">${app.escape(ticket.category)}</small></td><td>${app.escape(ticket.requester)}<small class="cell-subtitle">${app.escape(ticket.department || "Sin área")}</small></td><td><span class="priority priority-${app.slug(ticket.priority)}">${app.escape(ticket.priority)}</span></td><td><span class="status ${app.statusClass(ticket.status)}">${app.escape(ticket.status)}</span></td><td>${app.dateText(ticket.date)}</td><td><div class="actions"><button class="icon-btn" data-detail-ticket="${app.escape(ticket.id)}" aria-label="Ver detalle" title="Ver detalle"><i data-lucide="eye"></i></button><button class="icon-btn" data-edit-ticket="${app.escape(ticket.id)}" aria-label="Editar" title="Editar"><i data-lucide="pencil"></i></button><button class="icon-btn danger-action" data-delete-ticket="${app.escape(ticket.id)}" aria-label="Eliminar" title="Eliminar"><i data-lucide="trash-2"></i></button></div></td></tr>`
    ).join("");
    $("ticketEmpty").style.display = visible.length ? "none" : "block";
    $("ticketCount").textContent = `${visible.length} de ${data.tickets.length} ${data.tickets.length === 1 ? "incidencia" : "incidencias"}`;
    app.icons();
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const id = $("ticketId").value;
    const existing = app.data().tickets.find((ticket) => ticket.id === id);
    const now = new Date().toISOString();
    const ticket = {
      id: existing ? existing.id : app.id(),
      code: existing ? existing.code : app.nextCode("INC", app.data().tickets),
      requester: $("requester").value.trim(),
      department: $("department").value.trim(),
      subject: $("subject").value.trim(),
      description: $("description").value.trim(),
      category: $("ticketCategory").value,
      priority: $("priority").value,
      status: $("ticketStatus").value,
      assignee: $("assignee").value.trim(),
      date: existing ? existing.date : app.todayISO(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };
    const allowed = categories.includes(ticket.category) && priorities.includes(ticket.priority) && statuses.includes(ticket.status);
    if (!allowed || !ticket.requester || !ticket.subject || !ticket.description) {
      app.toast("Revisa los datos: hay campos obligatorios o valores no válidos.", "error");
      return;
    }
    try {
      app.store.update((draft) => {
        if (existing) {
          draft.tickets = draft.tickets.map((item) => item.id === id ? ticket : item);
          const change = existing.status !== ticket.status
            ? `Estado: ${existing.status} → ${ticket.status}`
            : "Se actualizaron los datos de la incidencia.";
          app.store.addHistory(draft, { entity: "ticket", entityId: id, code: ticket.code, action: "Actualización", summary: change });
        } else {
          draft.tickets.unshift(ticket);
          app.store.addHistory(draft, { entity: "ticket", entityId: ticket.id, code: ticket.code, action: "Registro", summary: `Incidencia creada: ${ticket.subject}` });
        }
      });
      app.closeModal("ticketModal");
      app.renderAll();
      app.toast(existing ? "Incidencia actualizada." : `Incidencia ${ticket.code} registrada.`);
    } catch (error) {
      app.toast(error.message, "error");
    }
  }

  function showDetail(id) {
    const { tickets, history } = app.data();
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return;
    $("detailTitle").textContent = `${ticket.code} · ${ticket.subject}`;
    $("detailEditBtn").dataset.entity = "tickets";
    $("detailEditBtn").dataset.id = id;
    $("detailContent").innerHTML = `<dl class="detail-grid">
      <div><dt>Solicitante</dt><dd>${app.escape(ticket.requester)}</dd></div><div><dt>Área o programa</dt><dd>${app.escape(ticket.department || "—")}</dd></div>
      <div><dt>Categoría</dt><dd>${app.escape(ticket.category)}</dd></div><div><dt>Prioridad</dt><dd>${app.escape(ticket.priority)}</dd></div>
      <div><dt>Estado</dt><dd>${app.escape(ticket.status)}</dd></div><div><dt>Responsable</dt><dd>${app.escape(ticket.assignee || "Sin asignar")}</dd></div>
      <div><dt>Fecha de registro</dt><dd>${app.dateText(ticket.date)}</dd></div><div class="detail-wide"><dt>Descripción</dt><dd>${app.escape(ticket.description)}</dd></div>
    </dl><h3 class="history-heading">Historial de cambios</h3>${app.historyMarkup(history.filter((entry) => entry.entity === "ticket" && entry.entityId === id))}`;
    app.openModal("detailModal");
  }

  function remove(id) {
    const ticket = app.data().tickets.find((item) => item.id === id);
    if (!ticket || !global.confirm(`¿Eliminar la incidencia ${ticket.code}? Esta acción no se puede deshacer.`)) return;
    try {
      app.store.update((draft) => {
        draft.tickets = draft.tickets.filter((item) => item.id !== id);
        app.store.addHistory(draft, { entity: "ticket", entityId: id, code: ticket.code, action: "Eliminación", summary: `Incidencia eliminada: ${ticket.subject}` });
      });
      app.renderAll();
      app.toast("Incidencia eliminada.");
    } catch (error) {
      app.toast(error.message, "error");
    }
  }

  function init() {
    $("newTicketBtn").addEventListener("click", () => openForm());
    $("ticketForm").addEventListener("submit", submit);
    ["ticketSearch", "statusFilter", "priorityFilter", "ticketCategoryFilter"].forEach((id) => {
      $(id).addEventListener(id === "ticketSearch" ? "input" : "change", render);
    });
    $("ticketTable").addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.detailTicket) showDetail(button.dataset.detailTicket);
      if (button.dataset.editTicket) openForm(app.data().tickets.find((ticket) => ticket.id === button.dataset.editTicket));
      if (button.dataset.deleteTicket) remove(button.dataset.deleteTicket);
    });
    $("exportTickets").addEventListener("click", () => {
      const { tickets } = app.data();
      if (!tickets.length) return app.toast("No hay incidencias para exportar.", "error");
      app.download("incidencias.csv", app.csv([
        ["Código", "Solicitante", "Área", "Asunto", "Descripción", "Categoría", "Prioridad", "Estado", "Responsable", "Fecha"],
        ...tickets.map((ticket) => [ticket.code, ticket.requester, ticket.department, ticket.subject, ticket.description, ticket.category, ticket.priority, ticket.status, ticket.assignee, ticket.date])
      ]), "text/csv;charset=utf-8");
    });
  }

  function editDetail(id) {
    const ticket = app.data().tickets.find((item) => item.id === id);
    app.closeModal("detailModal");
    if (ticket) openForm(ticket);
  }

  app.modules.tickets = { init, render, editDetail };
})(window);
