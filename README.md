# Sistema de Gestión y Mesa de Ayuda TI

Aplicación web académica para administrar incidencias de soporte y el inventario tecnológico de un instituto. Está construida con HTML5, CSS3 y JavaScript puro; no necesita servidor, PHP, Python ni base de datos.

## Inicio rápido

1. Descarga o clona el proyecto y abre la carpeta en VS Code.
2. Abre `index.html` directamente en un navegador moderno, o pulsa **F5** y selecciona **Abrir Mesa de Ayuda TI en Chrome**.
3. Registra incidencias y equipos desde sus módulos. Los cambios se guardan en LocalStorage.

En una instalación nueva, el sistema agrega una sola vez 5 incidencias y 5 equipos ficticios para demostración. Se pueden editar o borrar y los cambios se guardan en ese navegador.

Esta aplicación es estática; no necesita un servidor en `localhost:8080`. Si aparece `ERR_CONNECTION_REFUSED` en esa dirección, abre `index.html` directamente o usa la configuración de F5 actualizada.

Chart.js y Lucide Icons se cargan desde CDN. Si no hay conexión, los módulos de datos siguen disponibles; los gráficos conservan una representación alternativa.

## Funcionalidades

- **Panel:** indicadores de incidencias por estado, cantidad de equipos y actividad reciente.
- **Mesa de ayuda:** alta, edición, eliminación con confirmación, búsqueda y filtros por estado, prioridad y categoría; código automático, detalles e historial.
- **Inventario:** alta, edición, eliminación, búsqueda y filtros por categoría y estado; código patrimonial automático, marca, modelo, serie, ubicación y observaciones.
- **Reportes:** distribución por estado, prioridad y categoría, inventario por estado/categoría, resolución porcentual e incidencias de los últimos seis meses.
- **Exportación y respaldo:** CSV para incidencias, inventario y resumen; exportación e importación validada de respaldo JSON.

## Persistencia y respaldos

Los datos se guardan en `localStorage` del navegador y perfil utilizados. No se sincronizan entre dispositivos ni con GitHub. Evita borrar los datos del navegador y descarga respaldos periódicamente.

La restauración de un respaldo reemplaza todos los registros actuales. El archivo se valida antes de importarlo y se solicita confirmación. Si los datos guardados no se pueden leer, el sistema muestra un aviso y permite recuperar mediante un respaldo válido.

Las claves anteriores de LocalStorage (`mesaAyuda_tickets_v1` y `mesaAyuda_assets_v1`) se leen para migrar registros existentes a la estructura unificada.

## Estructura

```text
.
├── index.html
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── dashboard.js
│   ├── incidentes.js
│   ├── inventario.js
│   └── reportes.js
├── .gitignore
├── CHANGELOG.md
└── README.md
```

Los scripts usan módulos clásicos en un espacio de nombres compartido para permitir ejecución directa desde `index.html` sin configuración de servidor.

## Git y GitHub

El proyecto está preparado para inicializarse y publicarse, pero no se registran commits, Pull Requests ni trabajo colaborativo que no haya ocurrido.

Flujo sugerido:

1. Inicializa el repositorio y crea `main` como rama estable.
2. Crea `develop` desde `main` para integrar trabajo en curso.
3. Desarrolla funcionalidades en ramas `feature/nombre-descriptivo` basadas en `develop`.
4. Corrige problemas urgentes desde `hotfix/nombre-descriptivo` basado en `main`; integra después el arreglo en `develop`.
5. Revisa y prueba los cambios antes de incorporarlos mediante Pull Request.
6. Actualiza `CHANGELOG.md` al preparar una versión.

### Publicar con GitHub Pages

En GitHub, abre **Settings → Pages**, selecciona **Deploy from a branch**, elige `main` y la carpeta raíz (`/root`). Guarda la configuración y espera a que se publique la URL.

## Validación

Comprobación de sintaxis JavaScript desde la carpeta del proyecto:

```powershell
Get-ChildItem .\js\*.js | ForEach-Object { node --check $_.FullName }
```
