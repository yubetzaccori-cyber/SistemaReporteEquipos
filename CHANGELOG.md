# Changelog

Los cambios registrados corresponden al estado actual del proyecto; no representan commits ni Pull Requests.

## [2.1.0] - 2026-12-17

### Añadido
- Carga inicial única de 5 incidencias y 5 equipos ficticios para demostración en cada navegador nuevo.
- Aviso en el panel para identificar el propósito y la persistencia independiente de esos datos.

## [2.0.0] - 2026-12-17

### Añadido
- Categorías, filtros combinados, vistas de detalle y seguimiento de cambios para incidencias y equipos.
- Datos de marca, modelo, número de serie y fecha de registro para el inventario.
- Reportes por estado, prioridad y categoría; gráfico mensual y exportación CSV.
- Exportación e importación validada de respaldos JSON.
- Persistencia unificada con validación de registros y aviso visible ante datos dañados.
- Interfaz con iconos Lucide, diseño adaptable y controles accesibles.
- Módulos JavaScript separados por almacenamiento, dashboard, incidencias, inventario y reportes.

### Mantenido
- Compatibilidad de lectura con las claves LocalStorage de la versión anterior.
- Exportación CSV de incidencias y equipos.
- Funcionamiento sin base de datos ni backend.
