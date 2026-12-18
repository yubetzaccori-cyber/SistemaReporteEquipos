(function (global) {
  "use strict";

  const keys = {
    current: "mesaAyuda_data_v2",
    tickets: "mesaAyuda_tickets_v1",
    assets: "mesaAyuda_assets_v1"
  };
  const ticketStatuses = ["Pendiente", "En proceso", "Resuelto"];
  const ticketPriorities = ["Baja", "Media", "Alta", "Crítica"];
  const ticketCategories = ["Hardware", "Software", "Redes", "Accesos", "Impresión", "Otro"];
  const assetStatuses = ["Operativo", "En mantenimiento", "Fuera de servicio"];
  const assetCategories = ["Computadora", "Impresora", "Proyector", "Router", "Otro"];
  let data;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function parseArray(raw, label) {
    if (raw === null) return [];
    let result;
    try {
      result = JSON.parse(raw);
    } catch (error) {
      throw new Error(`No se pudo leer ${label}: el contenido guardado no es JSON válido.`);
    }
    if (!Array.isArray(result)) {
      throw new Error(`No se pudo leer ${label}: se esperaba una lista de registros.`);
    }
    return result;
  }

  function requiredText(record, field, label, maxLength) {
    if (typeof record[field] !== "string" || !record[field].trim()) {
      throw new Error(`${label}: el campo "${field}" es obligatorio.`);
    }
    if (record[field].length > maxLength) {
      throw new Error(`${label}: el campo "${field}" supera el máximo permitido.`);
    }
  }

  function optionalText(record, field, label, maxLength) {
    if (typeof record[field] !== "string" || record[field].length > maxLength) {
      throw new Error(`${label}: el campo "${field}" no es válido.`);
    }
  }

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function validDateTime(value) {
    return typeof value === "string" && !Number.isNaN(Date.parse(value));
  }

  function sampleData() {
    function dateDaysAgo(days) {
      const date = new Date();
      date.setDate(date.getDate() - days);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    }

    function timestamp(date, hour) {
      return new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`).toISOString();
    }

    const ticketSamples = [
      { requester: "Ana López", department: "Computación e Informática", subject: "Computadora no enciende", description: "Equipo de laboratorio no enciende al presionar el botón de encendido.", category: "Hardware", priority: "Alta", status: "En proceso", assignee: "Carlos Vega" },
      { requester: "Luis Mendoza", department: "Administración", subject: "Impresora no responde", description: "La impresora del área administrativa aparece desconectada.", category: "Impresión", priority: "Media", status: "Pendiente", assignee: "" },
      { requester: "María Torres", department: "Contabilidad", subject: "Actualizar programa contable", description: "Se solicita instalar la actualización aprobada del programa contable.", category: "Software", priority: "Baja", status: "Resuelto", assignee: "Rosa Paredes" },
      { requester: "José Rivas", department: "Electricidad Industrial", subject: "Intermitencia en red Wi-Fi", description: "La conexión inalámbrica se interrumpe en el pabellón de talleres.", category: "Redes", priority: "Crítica", status: "Pendiente", assignee: "" },
      { requester: "Elena Cruz", department: "Secretaría Académica", subject: "Restablecer acceso al sistema", description: "La cuenta institucional requiere restablecimiento de acceso.", category: "Accesos", priority: "Media", status: "En proceso", assignee: "Carlos Vega" }
    ];
    const assetSamples = [
      { name: "Computadora de laboratorio 01", category: "Computadora", brand: "Dell", model: "OptiPlex 3080", serial: "DEMO-PC-001", status: "Operativo", location: "Laboratorio de Cómputo 1", notes: "Equipo de muestra para demostración." },
      { name: "Impresora administrativa", category: "Impresora", brand: "HP", model: "LaserJet Pro", serial: "DEMO-PR-001", status: "En mantenimiento", location: "Oficina Administrativa", notes: "Equipo de muestra para demostración." },
      { name: "Proyector aula 02", category: "Proyector", brand: "Epson", model: "PowerLite", serial: "DEMO-PY-001", status: "Operativo", location: "Aula 02", notes: "Equipo de muestra para demostración." },
      { name: "Router pabellón A", category: "Router", brand: "TP-Link", model: "Archer C6", serial: "DEMO-RT-001", status: "Fuera de servicio", location: "Pabellón A", notes: "Equipo de muestra para demostración." },
      { name: "Computadora de biblioteca", category: "Computadora", brand: "Lenovo", model: "ThinkCentre", serial: "DEMO-PC-002", status: "Operativo", location: "Biblioteca", notes: "Equipo de muestra para demostración." }
    ];

    const tickets = ticketSamples.map((sample, index) => {
      const date = dateDaysAgo(4 + index * 3);
      return {
        ...sample,
        id: global.MesaAyuda.id(),
        code: `INC-${String(index + 1).padStart(4, "0")}`,
        date,
        createdAt: timestamp(date, 9),
        updatedAt: timestamp(date, sample.status === "Resuelto" ? 15 : 10)
      };
    });
    const assets = assetSamples.map((sample, index) => ({
      ...sample,
      id: global.MesaAyuda.id(),
      code: `EQ-${String(index + 1).padStart(4, "0")}`,
      date: dateDaysAgo(12 + index * 9)
    }));
    const history = [
      ...tickets.map((ticket) => ({
        id: global.MesaAyuda.id(),
        entity: "ticket",
        entityId: ticket.id,
        code: ticket.code,
        action: "Registro de ejemplo",
        summary: "Incidencia ficticia cargada para demostración.",
        createdAt: ticket.createdAt
      })),
      ...assets.map((asset) => ({
        id: global.MesaAyuda.id(),
        entity: "asset",
        entityId: asset.id,
        code: asset.code,
        action: "Registro de ejemplo",
        summary: "Equipo ficticio cargado para demostración.",
        createdAt: timestamp(asset.date, 9)
      }))
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { schemaVersion: 2, tickets, assets, history };
  }

  function uniqueBy(records, field, label) {
    const values = records.map((record) => record[field]);
    if (new Set(values).size !== values.length) {
      throw new Error(`Hay valores duplicados en ${label} (${field}).`);
    }
  }

  function normalize(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new Error("El respaldo debe contener un objeto JSON.");
    }
    if (!Array.isArray(input.tickets) || !Array.isArray(input.assets)) {
      throw new Error("El respaldo no contiene listas válidas de incidencias y equipos.");
    }
    const normalized = {
      schemaVersion: 2,
      tickets: input.tickets.map((item, index) => {
        const label = `Incidencia ${index + 1}`;
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw new Error(`${label}: el registro no es válido.`);
        }
        const record = {
          id: item.id,
          code: item.code,
          requester: item.requester,
          department: item.department || "",
          subject: item.subject,
          description: item.description,
          category: item.category || "Otro",
          priority: item.priority,
          status: item.status,
          assignee: item.assignee || "",
          date: item.date,
          createdAt: item.createdAt || (item.date ? `${item.date}T12:00:00.000Z` : ""),
          updatedAt: item.updatedAt || (item.updated ? `${item.updated}T12:00:00.000Z` : item.date ? `${item.date}T12:00:00.000Z` : "")
        };
        requiredText(record, "id", label, 100);
        requiredText(record, "code", label, 40);
        requiredText(record, "requester", label, 70);
        optionalText(record, "department", label, 70);
        requiredText(record, "subject", label, 100);
        requiredText(record, "description", label, 500);
        optionalText(record, "assignee", label, 70);
        requiredText(record, "date", label, 10);
        requiredText(record, "createdAt", label, 40);
        requiredText(record, "updatedAt", label, 40);
        if (!validDate(record.date) || !validDateTime(record.createdAt) || !validDateTime(record.updatedAt)) {
          throw new Error(`${label}: fecha de registro o actualización no válida.`);
        }
        if (!ticketCategories.includes(record.category) || !ticketPriorities.includes(record.priority) || !ticketStatuses.includes(record.status)) {
          throw new Error(`${label}: categoría, prioridad o estado desconocido.`);
        }
        return record;
      }),
      assets: input.assets.map((item, index) => {
        const label = `Equipo ${index + 1}`;
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw new Error(`${label}: el registro no es válido.`);
        }
        const record = {
          id: item.id,
          code: item.code,
          name: item.name,
          category: item.category,
          brand: item.brand || "",
          model: item.model || "",
          serial: item.serial || "",
          status: item.status,
          location: item.location,
          date: item.date || "",
          notes: item.notes || ""
        };
        requiredText(record, "id", label, 100);
        requiredText(record, "code", label, 40);
        requiredText(record, "name", label, 90);
        optionalText(record, "brand", label, 70);
        optionalText(record, "model", label, 70);
        optionalText(record, "serial", label, 90);
        requiredText(record, "location", label, 90);
        optionalText(record, "date", label, 10);
        if (record.date && !validDate(record.date)) {
          throw new Error(`${label}: fecha de registro no válida.`);
        }
        optionalText(record, "notes", label, 300);
        if (!assetCategories.includes(record.category) || !assetStatuses.includes(record.status)) {
          throw new Error(`${label}: categoría o estado desconocido.`);
        }
        return record;
      }),
      history: Array.isArray(input.history) ? input.history.map((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw new Error(`Registro de historial ${index + 1} no válido.`);
        }
        const record = {
          id: String(item.id || `hist-${index}`),
          entity: item.entity,
          entityId: String(item.entityId || ""),
          code: String(item.code || ""),
          action: item.action,
          summary: item.summary,
          createdAt: item.createdAt
        };
        if (!["ticket", "asset"].includes(record.entity) || !record.entityId || !record.code ||
            typeof record.action !== "string" || !record.action.trim() ||
            typeof record.summary !== "string" || !record.summary.trim() || !validDateTime(record.createdAt)) {
          throw new Error(`Registro de historial ${index + 1} no válido.`);
        }
        return record;
      }) : []
    };
    uniqueBy(normalized.tickets, "id", "incidencias");
    uniqueBy(normalized.tickets, "code", "incidencias");
    uniqueBy(normalized.assets, "id", "inventario");
    uniqueBy(normalized.assets, "code", "inventario");
    return normalized;
  }

  function load() {
    const current = global.localStorage.getItem(keys.current);
    if (current !== null) {
      try {
        data = normalize(JSON.parse(current));
      } catch (error) {
        if (error instanceof SyntaxError) {
          throw new Error("Los datos guardados están dañados. Descarga o recupera un respaldo antes de continuar.");
        }
        throw error;
      }
      return clone(data);
    }
    const storedTickets = global.localStorage.getItem(keys.tickets);
    const storedAssets = global.localStorage.getItem(keys.assets);
    if (storedTickets === null && storedAssets === null) {
      return commit(sampleData());
    }
    const legacyTickets = parseArray(storedTickets, "incidencias existentes");
    const legacyAssets = parseArray(storedAssets, "inventario existente");
    if (!legacyTickets.length && !legacyAssets.length) {
      return commit(sampleData());
    }
    return commit({ tickets: legacyTickets, assets: legacyAssets, history: [] });
  }

  function commit(candidate) {
    const validated = normalize(candidate);
    try {
      global.localStorage.setItem(keys.current, JSON.stringify(validated));
    } catch (error) {
      throw new Error(`No se pudieron guardar los cambios en este navegador: ${error.message}`);
    }
    data = validated;
    return clone(data);
  }

  function update(mutator) {
    if (!data) throw new Error("El almacenamiento todavía no está inicializado.");
    const draft = clone(data);
    mutator(draft);
    return commit(draft);
  }

  function get() {
    if (!data) throw new Error("El almacenamiento todavía no está inicializado.");
    return clone(data);
  }

  function addHistory(draft, entry) {
    draft.history.unshift({
      id: global.MesaAyuda.id(),
      entity: entry.entity,
      entityId: entry.entityId,
      code: entry.code,
      action: entry.action,
      summary: entry.summary,
      createdAt: new Date().toISOString()
    });
    draft.history = draft.history.slice(0, 1000);
  }

  function replace(input) {
    const next = normalize(input);
    return commit(next);
  }

  global.MesaAyudaStore = {
    load,
    get,
    update,
    replace,
    addHistory,
    validate: normalize
  };
})(window);
