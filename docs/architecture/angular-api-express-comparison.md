# Contrato compartido y Express: comparación de una lectura

**27 de diciembre de 2026, tamaños actualizados el 28** · [HU-API-005](../scrum/EP-API.md#hu-api-005) · [ADR-001](angular-api-adr-001.md) · [Prueba de navegador](../../examples/angular-ssr/e2e/product-contract.spec.ts) · [Medición](../../tools/scripts/api-express-comparison.mjs)

El [ejemplo Angular SSR](../../examples/angular-ssr/src/server.ts) muestra la misma ficha de producto dos veces. Una usa `@neuralangular/angular-api` y la otra está escrita a mano con Express, `httpResource` y Zod.

**Resultado.** Con el contrato, la URL se escribe una sola vez y el compilador avisa a la página cuando cambia un parámetro. A cambio, esa página descarga 2 259 bytes gzip más. Cuando cambia la respuesta no hay ventaja si la versión Express ya comparte su esquema.

## Qué se compara

| Parte | Contrato | Express |
| --- | --- | --- |
| Definición | [`products.contract.ts`](../../examples/angular-ssr/src/contracts/products.contract.ts) | [`express-product.schema.ts`](../../examples/angular-ssr/src/comparison/express-product.schema.ts) |
| Servidor | [`get-product.api.ts`](../../examples/angular-ssr/src/server/get-product.api.ts) | [`express-product.route.ts`](../../examples/angular-ssr/src/comparison/express-product.route.ts) |
| Página | [`contract-product.page.ts`](../../examples/angular-ssr/src/app/contract-product.page.ts), en `/products/42` | [`express-product.page.ts`](../../examples/angular-ssr/src/comparison/express-product.page.ts), en `/express/products/42` |

Las dos comparten la [vista](../../examples/angular-ssr/src/app/product-view.ts) y la [fuente de datos local](../../examples/angular-ssr/src/server/product-source.ts). La versión Express comparte también su esquema entre servidor y página. Es una referencia más exigente que declarar los tipos dos veces.

La prueba de navegador aplica los mismos casos a ambas: producto, ausencia, carga, cancelación, reintento, precio incorrecto en el servidor, precio incorrecto con estado 200 y HTML con estado 200. También compara estados, cabeceras y cuerpos.

## Qué ocurre ante un cambio

Cada cambio se aplica en memoria y se compila el ejemplo con plantillas estrictas. «Editar» cuenta los archivos donde se decide el cambio. «Avisos» cuenta los demás archivos que el compilador señala.

| Cambio | Contrato: editar | Contrato: avisos | Express: editar | Express: avisos |
| --- | --- | --- | --- | --- |
| Renombrar el parámetro de la ruta | 1 | 2, servidor y página | 2 | 1, servidor |
| Renombrar un campo de la respuesta | 1 | 1, la vista | 1 | 1, la página |
| Cambiar el tipo de un campo | 1 | 1, la vista | 1 | 1, la página |
| Mover la URL | 1 | 0, no hace falta más | 1 | 0, la página sigue llamando a la URL anterior |

La última fila es la diferencia principal. Con Express, la página deja de funcionar sin ningún aviso del compilador. Al renombrar el parámetro, la página Express no recibe aviso porque sigue siendo válida: construye la URL por posición.

## Código y tamaño

| Medida | Contrato | Express |
| --- | --- | --- |
| Apariciones de la URL en `src` | 1 | 2 |
| Líneas de código sin comentarios, tres archivos | 61 | 85 |
| JavaScript que añade abrir la página | 26 120 bytes | 20 932 bytes |
| JavaScript que añade abrir la página, gzip | 10 097 bytes | 7 838 bytes |

Las líneas no incluyen el código del paquete. El tamaño suma todos los archivos que descarga la página aparte de la carga inicial. Zod Mini y la vista cuentan en las dos.

La diferencia de 2 259 bytes gzip es el cliente del contrato. Está en un archivo que reutiliza la página de escritura de [HU-API-006](../scrum/EP-API.md#hu-api-006), por lo que incluye también `apiMutation`. Antes de añadir esa página, la diferencia era de 1 561 bytes.

La carga inicial de la aplicación pasó de 726,17 a 740,73 kB sin comprimir por las páginas nuevas. Ya superaba el aviso de 500 kB y sigue por debajo del límite de 1 MB.

## Diferencias que quedan

Se observaron con peticiones directas al servidor compilado.

| Caso | Contrato | Express |
| --- | --- | --- |
| `/42/` y la ruta en mayúsculas | 404 de la aplicación | 200, comportamiento predeterminado de Express |
| Codificación inválida, `/%E0` | 400 con el JSON de error común | 400 con la página HTML de Express |
| Tiempo límite | 60 segundos de forma predeterminada | No tiene |

En ambas versiones, abandonar la petición detiene la consulta a la fuente de datos.

## Repetir la medición

```powershell
npx pnpm@11.6.0 nx run angular-ssr:api-comparison
```

```powershell
npx pnpm@11.6.0 nx run angular-ssr:e2e
```

La medición falla si desaparece un aviso de la tabla o si la URL del contrato se repite. Los tamaños se muestran y no tienen límite.

**Alcance.** Es una sola lectura con Angular 22.3.3 y Express 4.22.2. Las páginas se renderizan en el navegador. La lectura durante SSR corresponde a [HU-API-010](../scrum/EP-API.md#hu-api-010).
