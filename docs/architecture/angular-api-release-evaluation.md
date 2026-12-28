# Evaluación de publicación de `@neuralangular/angular-api`

**28 de diciembre de 2026** · [HU-API-014](../scrum/EP-API.md#hu-api-014) · [ADR-001](angular-api-adr-001.md) · [Guía del paquete](../../packages/api/README.md) · [Migración desde Express](../api/migrate-from-express.md)

**Recomendación.** El paquete puede publicarse como `0.1.0` experimental cuando se completen los [pasos previos](#pasos-previos). Hasta entonces sigue privado, con versión `0.0.0`, y se instala desde el repositorio. Publicar es decisión de quien mantiene el proyecto.

## Resultados de las demostraciones

Se repitieron el 28 de diciembre de 2026 sobre `7aecc5b`, en Windows x64 con Node 26.3.0. El [guion](../scrum/EP-API.md#demo) describe cada una.

| Demostración | Resultado | Repetir |
| --- | --- | --- |
| A1 · Lectura | La ficha muestra el producto `42`. Con un ID inexistente muestra la ausencia, sin conservar el anterior | `angular-ssr:e2e` |
| A2 · Cambio de tipos | Renombrar el parámetro produce avisos del compilador en el servidor y en la página | `angular-ssr:api-comparison` |
| A3 · Datos externos | El servidor no envía un precio incompatible y la página rechaza un 200 ajeno con ese dato | `angular-ssr:e2e` |
| B · Instalación | Tres aplicaciones nuevas instalan el paquete. En las dos con servidor se añade la escritura, se genera dos veces el mismo catálogo, se retira la operación y se vuelve a Express | `@neural/angular-api:consumer-check` |
| C · SSR | Producto público: una ejecución del manejador y ninguna petición HTTP, ni interna ni al hidratar. Dos cuentas a la vez no se mezclan | `angular-ssr:e2e` y `consumer-check` |
| D · CI | La compilación correcta pasa. Una respuesta incompatible falla con el nombre de la operación y del campo. Una operación sin muestra aparece como omitida | `angular-ssr:verify` y `@neural/angular-adapters:test` |

`angular-ssr:e2e` pasa sus 41 pruebas.

## Comparación con Express

La [comparación completa](angular-api-express-comparison.md) usa la misma ficha escrita de las dos formas.

| Medida | Contrato | Express |
| --- | --- | --- |
| Apariciones de la URL | 1 | 2 |
| Líneas de código | 65 | 86 |
| JavaScript de la página, gzip | 10 211 bytes | 7 852 bytes |
| Aviso en la página al renombrar el parámetro | Sí | No |

**Cuándo compensa.** Cuando el mismo equipo escribe el servidor y la página, y las operaciones cambian. **Cuándo no.** Para una API que ya comparte sus esquemas y casi no cambia, el beneficio es menor y la página pesa unos 2,3 kB más.

## Decisión de versión

| Decisión | Motivo |
| --- | --- |
| Primera versión `0.1.0`, señalada como experimental | Todavía no hay consumidores externos que validen la API pública |
| Antes de `1.0.0`, una versión menor puede romper compatibilidad y el changelog lo indica. Un parche no | Es la [política de SSR](ssr-versioning-policy.md) |
| `api.catalog.json` tiene su propia versión, ahora `1` | Lo leen otras herramientas. Un campo cambiado o retirado aumenta ese número. `neural-verify` rechaza una versión desconocida |
| Sin capas de compatibilidad para lo que cambie antes de `0.1.0` | No hay usuarios que migrar |

Para pasar a `1.0.0` haría falta, como mínimo, una aplicación real en producción y una versión menor sin cambios incompatibles.

## Compatibilidad

| Dependencia | Intervalo admitido | Probado |
| --- | --- | --- |
| Node | 22.22.3 o posterior | 22.22.3 y 26.3.0 |
| Angular | `^22.0.0` | 22.0.0 y 22.3.4 |
| TypeScript, para `neural-api` | `>=6.0 <6.1` | 6.0.2 y 6.0.3 |
| `@neuralangular/angular-ssr` | `^0.3.0` | 0.3.0 de npm y la copia del repositorio |
| Express | 4 o 5, solo con `mountApi` | 4.22.2 y 5.3.0 |
| Validador | Standard Schema V1 síncrono | Zod 4.6.7 |

Se probaron dos conjuntos completos, no todas las combinaciones. Angular 21 no está admitido.

<a id="pasos-previos"></a>

## Pasos previos a publicar

Ninguno está hecho. Son trabajo de publicación, no de funcionalidad.

- [ ] Integrar la rama en `main` con la CI en verde.
- [ ] Decidir el orden con SSR. El repositorio ya retira `provideNeuralServerRendering()`, así que la próxima versión de SSR será probablemente `0.4.0`, y `^0.3.0` no la admite. Si SSR sale antes, ampliar el intervalo y repetir `consumer-check`.
- [ ] Completar `package.json`: versión, `private`, `repository`, `homepage`, `bugs` y `keywords`. Añadir el archivo `LICENSE`.
- [ ] Crear `publish-api.yml` con `typecheck`, `test`, `external-check` y `consumer-check`, y añadir el paquete a la [tabla de publicación](../../README.md#npm-packages). `consumer-check` no se ejecuta hoy en ninguna CI.
- [ ] Publicar a mano la primera versión, como pide el proceso para un paquete nuevo, y registrar después el flujo en npm.
- [ ] Publicar Adaptadores `0.3.0`. La versión `0.2.0` de npm no lee el catálogo.
- [ ] Cambiar en la guía de migración, el README y las páginas `/ssr` y `/security` la instalación desde el repositorio por la de npm.

## Limitaciones

- **Validación.** Solo esquemas síncronos. Solo se ha probado con Zod.
- **Escrituras.** No hay claves de idempotencia. Tras un error de red, el resultado es desconocido.
- **SSR.** El middleware de Express no se ejecuta en una lectura local. Las páginas prerenderizadas leen por HTTP.
- **Datos públicos.** Marcar bien una operación como pública depende de quien escribe el contrato.
- **Verificación.** Comprobada significa que las muestras enviadas cumplen el contrato.
- **OpenAPI.** Las comprobaciones propias y los recortes solo se detectan en Zod 4.
- **Flujos.** Los eventos de servidor (SSE) no tienen contrato. Siguen con `defineNeuralApiRoute`.
- **Sin probar.** Vercel, una CDN real, Node 24 y Bun o Deno.
