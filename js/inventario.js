(function (global) {
  "use strict";

  const app = global.MesaAyuda;
  const $ = app.$;
  const statuses = ["Operativo", "En mantenimiento", "Fuera de servicio"];
  const categories = ["Computadora", "Impresora", "Proyector", "Router", "Otro"];
  function openForm(asset) {
    $("assetForm").reset();
    $("assetId").value = asset ? asset.id : "";
    $("assetModalTitle").textContent = asset ? "Editar equipo" : "Agregar equipo";
    if (asset) {
      $("assetName").value = asset.name;
      $("assetCategory").value = asset.category;
      $("assetBrand").value = asset.brand;
      $("assetModel").value = asset.model;
      $("assetSerial").value = asset.serial;
      $("assetStatus").value = asset.status;
      $("assetLocation").value = asset.location;
      $("assetNotes").value = asset.notes;
    }
    app.openModal("assetModal");
    $("assetName").focus();
  }

  function render() {
    const { assets } = app.data();
    const query = $("assetSearch").value.trim().toLocaleLowerCase("es");
    const status = $("assetStatusFilter").value;
    const category = $("assetCategoryFilter").value;
    const visible = assets.filter((asset) =>
      (!status || asset.status === status) &&
      (!category || asset.category === category) &&
      [asset.code, asset.name, asset.category, asset.brand, asset.model, asset.serial, asset.location, asset.notes]
        .join(" ").toLocaleLowerCase("es").includes(query)
    );
    $("assetTable").innerHTML = visible.map((asset) =>
      `<tr><td>${app.escape(asset.code)}</td><td><b>${app.escape(asset.name)}</b><small class="cell-subtitle">${app.escape([asset.brand, asset.model].filter(Boolean).join(" ") || "Marca/modelo no indicado")}</small></td><td>${app.escape(asset.category)}</td><td>${app.escape(asset.location)}</td><td><span class="status ${app.assetStatusClass(asset.status)}">${app.escape(asset.status)}</span></td><td><div class="actions"><button class="icon-btn" data-detail-asset="${app.escape(asset.id)}" aria-label="Ver detalle" title="Ver detalle"><i data-lucide="eye"></i></button><button class="icon-btn" data-edit-asset="${app.escape(asset.id)}" aria-label="Editar" title="Editar"><i data-lucide="pencil"></i></button><button class="icon-btn danger-action" data-delete-asset="${app.escape(asset.id)}" aria-label="Eliminar" title="Eliminar"><i data-lucide="trash-2"></i></button></div></td></tr>`
    ).join("");
    $("assetEmpty").style.display = visible.length ? "none" : "block";
    $("assetCount").textContent = `${visible.length} de ${assets.length} ${assets.length === 1 ? "equipo" : "equipos"}`;
    $("assetTotal").textContent = assets.length;
    $("assetWorking").textContent = assets.filter((asset) => asset.status === statuses[0]).length;
    $("assetRepair").textContent = assets.filter((asset) => asset.status === statuses[1]).length;
    $("assetOut").textContent = assets.filter((asset) => asset.status === statuses[2]).length;
    app.icons();
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const id = $("assetId").value;
    const existing = app.data().assets.find((asset) => asset.id === id);
    const asset = {
      id: existing ? existing.id : app.id(),
      code: existing ? existing.code : app.nextCode("EQ", app.data().assets),
      name: $("assetName").value.trim(),
      category: $("assetCategory").value,
      brand: $("assetBrand").value.trim(),
      model: $("assetModel").value.trim(),
      serial: $("assetSerial").value.trim(),
      status: $("assetStatus").value,
      location: $("assetLocation").value.trim(),
      date: existing ? existing.date : app.todayISO(),
      notes: $("assetNotes").value.trim()
    };
    if (!categories.includes(asset.category) || !statuses.includes(asset.status) || !asset.name || !asset.location) {
      app.toast("Revisa los datos obligatorios del equipo.", "error");
      return;
    }
    try {
      app.store.update((draft) => {
        if (existing) {
          draft.assets = draft.assets.map((item) => item.id === id ? asset : item);
          const summary = existing.status !== asset.status
            ? `Estado: ${existing.status} → ${asset.status}`
            : "Se actualizaron los datos del equipo.";
          app.store.addHistory(draft, { entity: "asset", entityId: id, code: asset.code, action: "Actualización", summary });
        } else {
          draft.assets.unshift(asset);
          app.store.addHistory(draft, { entity: "asset", entityId: asset.id, code: asset.code, action: "Registro", summary: `Equipo registrado: ${asset.name}` });
        }
      });
      app.closeModal("assetModal");
      app.renderAll();
      app.toast(existing ? "Equipo actualizado." : `Equipo ${asset.code} registrado.`);
    } catch (error) {
      app.toast(error.message, "error");
    }
  }

  function showDetail(id) {
    const { assets, history } = app.data();
    const asset = assets.find((item) => item.id === id);
    if (!asset) return;
    $("detailTitle").textContent = `${asset.code} · ${asset.name}`;
    $("detailEditBtn").dataset.entity = "assets";
    $("detailEditBtn").dataset.id = id;
    $("detailContent").innerHTML = `<dl class="detail-grid">
      <div><dt>Categoría</dt><dd>${app.escape(asset.category)}</dd></div><div><dt>Estado</dt><dd>${app.escape(asset.status)}</dd></div>
      <div><dt>Marca</dt><dd>${app.escape(asset.brand || "—")}</dd></div><div><dt>Modelo</dt><dd>${app.escape(asset.model || "—")}</dd></div>
      <div><dt>Número de serie</dt><dd>${app.escape(asset.serial || "—")}</dd></div><div><dt>Ubicación</dt><dd>${app.escape(asset.location)}</dd></div>
      <div><dt>Fecha de registro</dt><dd>${app.dateText(asset.date)}</dd></div><div class="detail-wide"><dt>Observaciones</dt><dd>${app.escape(asset.notes || "—")}</dd></div>
    </dl><h3 class="history-heading">Historial de cambios</h3>${app.historyMarkup(history.filter((entry) => entry.entity === "asset" && entry.entityId === id))}`;
    app.openModal("detailModal");
  }

  function remove(id) {
    const asset = app.data().assets.find((item) => item.id === id);
    if (!asset || !global.confirm(`¿Eliminar el equipo ${asset.code}? Esta acción no se puede deshacer.`)) return;
    try {
      app.store.update((draft) => {
        draft.assets = draft.assets.filter((item) => item.id !== id);
        app.store.addHistory(draft, { entity: "asset", entityId: id, code: asset.code, action: "Eliminación", summary: `Equipo eliminado: ${asset.name}` });
      });
      app.renderAll();
      app.toast("Equipo eliminado.");
    } catch (error) {
      app.toast(error.message, "error");
    }
  }

  function init() {
    $("newAssetBtn").addEventListener("click", () => openForm());
    $("assetForm").addEventListener("submit", submit);
    ["assetSearch", "assetStatusFilter", "assetCategoryFilter"].forEach((id) => {
      $(id).addEventListener(id === "assetSearch" ? "input" : "change", render);
    });
    $("assetTable").addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.detailAsset) showDetail(button.dataset.detailAsset);
      if (button.dataset.editAsset) openForm(app.data().assets.find((asset) => asset.id === button.dataset.editAsset));
      if (button.dataset.deleteAsset) remove(button.dataset.deleteAsset);
    });
    $("exportAssets").addEventListener("click", () => {
      const { assets } = app.data();
      if (!assets.length) return app.toast("No hay equipos para exportar.", "error");
      app.download("inventario.csv", app.csv([
        ["Código", "Equipo", "Categoría", "Marca", "Modelo", "Número de serie", "Estado", "Ubicación", "Fecha", "Observaciones"],
        ...assets.map((asset) => [asset.code, asset.name, asset.category, asset.brand, asset.model, asset.serial, asset.status, asset.location, asset.date, asset.notes])
      ]), "text/csv;charset=utf-8");
    });
  }

  function editDetail(id) {
    const asset = app.data().assets.find((item) => item.id === id);
    app.closeModal("detailModal");
    if (asset) openForm(asset);
  }

  app.modules.assets = { init, render, editDetail };
})(window);
