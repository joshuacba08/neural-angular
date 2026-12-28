# Scrum de Neural Angular

## API full-stack para Angular

El [backlog EP-API](EP-API.md) reúne la visión, las historias, las dependencias, los criterios de aceptación y la evidencia de entrega. Antes de empezar, consulta el [tablero](EP-API.md#tablero) y registra ahí la historia que tomes.

- [ADR-001 · Decisiones técnicas, alternativas y prueba de referencia](../architecture/angular-api-adr-001.md)
- [HU-API-002 · Contrato universal y tipos](EP-API.md#hu-api-002) · [Paquete y ejemplos](../../packages/api/README.md) · [Cierre](EP-API.md#cierre-002)
- [HU-API-003 · Manejador y montaje HTTP](EP-API.md#hu-api-003) · [Servidor](../../packages/api/README.md#server) · [Cierre](EP-API.md#cierre-003)
- [HU-API-004 · Cliente Angular y recurso reactivo](EP-API.md#hu-api-004) · [Cliente](../../packages/api/README.md#angular-client) · [Cierre](EP-API.md#cierre-004)
- [HU-API-005 · Producto de extremo a extremo](EP-API.md#hu-api-005) · [Comparación con Express](../architecture/angular-api-express-comparison.md) · [Cierre](EP-API.md#cierre-005)
- [HU-API-006 · Escritura explícita y errores](EP-API.md#hu-api-006) · [Escritura](../../packages/api/README.md#writes) · [Cierre](EP-API.md#cierre-006)
- [HU-API-007 · Catálogo determinista y registro](EP-API.md#hu-api-007) · [Registro generado](../../packages/api/README.md#generated-registry) · [Cierre](EP-API.md#cierre-007)
- [HU-API-008 · Consumidor externo y guía de migración](EP-API.md#hu-api-008) · [Guía](../api/migrate-from-express.md) · [Cierre](EP-API.md#cierre-008)
- [HU-API-009 · Políticas de acceso y contexto](EP-API.md#hu-api-009) · [Operaciones protegidas](../../packages/api/README.md#protected-operations) · [Cierre](EP-API.md#cierre-009)
- [HU-API-010 · Ejecución SSR local](EP-API.md#hu-api-010) · [Lecturas durante el renderizado](../../packages/api/README.md#reads-while-a-page-renders) · [Cierre](EP-API.md#cierre-010)
- [HU-API-011 · Transferencia e hidratación](EP-API.md#hu-api-011) · [Lecturas públicas](../../packages/api/README.md#public-reads-and-hydration) · [Cierre](EP-API.md#cierre-011)
- [HU-API-012 · Verificación por catálogo](EP-API.md#hu-api-012) · [Uso](../../packages/adapters/README.md#check-a-typed-api) · [Cierre](EP-API.md#cierre-012)
- [HU-API-013 · Exportar OpenAPI](EP-API.md#hu-api-013) · [Uso](../../packages/api/README.md#openapi) · [Cierre](EP-API.md#cierre-013)
- [HU-API-014 · Guías y evaluación de publicación](EP-API.md#hu-api-014) · [Evaluación](../architecture/angular-api-release-evaluation.md) · [Cierre](EP-API.md#cierre-014)
- [Guion de revisión de los incrementos](EP-API.md#demo)
- [Definición de terminado y plantilla de evidencias](EP-API.md#cierre)

La serie `HU-API-###` identifica el trabajo de esta iniciativa. Las historias anteriores conservan sus identificadores y archivos originales.

## Historias anteriores de UI

| Historia | Tema |
| --- | --- |
| [HU-001](HU-1.md) | Proveedor de tema y tokens |
| [HU-002](HU-2.md) | Botones y tarjetas |
| [HU-003](HU-03.md) | Componentes esenciales e iconos |
| [HU-004](HU-4.md) | Formularios, mensajes y estados vacíos |
| [HU-005](HU-5.md) | Estructura y navegación |
| [HU-006](HU-6.md) | Visualización de datos |
| [HU-007](HU-7.md) | Diálogos, paneles y notificaciones |
| [HU-008](HU-8.md) | Archivos y vista previa |
| [HU-009](HU-9.md) | Interacción con IA |
| [HU-010](HU-10.md) | Movimiento y animaciones |
| [HU-011](HU-11.md) | Temas, densidad y apariencia |
