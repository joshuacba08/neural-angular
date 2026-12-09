# Live Vercel cache check

## Recorded result

On December 9, 2026, the Angular SSR example from `develop` at commit
`0588005` was deployed using Vercel CLI `65.16.0`. Both aliases pointed to
the same deployment in the isolated project `neural-ssr-cache-xbd0p3`.
Each request used `GET /product/vision-kit`.

| Temporary alias | `Accept-Language` | `Content-Language` | First `x-vercel-cache` | Repeated `x-vercel-cache` |
| --- | --- | --- | --- | --- |
| `es-neural-ssr-cache-xbd0p3.vercel.app` | `es-AR, en;q=0.5` | `es-AR` | `MISS` | `HIT` |
| `es-neural-ssr-cache-xbd0p3.vercel.app` | `en-CA, es;q=0.5` | `en-US` | `MISS` | `HIT` |
| `en-neural-ssr-cache-xbd0p3.vercel.app` | `es-AR, en;q=0.5` | `es-AR` | `MISS` | `HIT` |
| `en-neural-ssr-cache-xbd0p3.vercel.app` | `en-CA, es;q=0.5` | `en-US` | `MISS` | `HIT` |

All eight responses returned `200`, `Vary: Accept-Language`, the expected
localized HTML, and the HTTPS origin for the requested alias. The cold requests
had four distinct `X-Neural-Request-Id` values. Each repeated request returned
the same render ID and HTML bytes as its cold request.

After testing, both aliases were removed and the temporary project was deleted.
Vercel reported `project_not_found` for the project, and both alias URLs
returned `404`. The aliases in the table are historical evidence.

## Repeat the check

From the workspace root on `develop`, run:

```bash
pnpm vercel:check:live --scope <vercel-team-slug>
```

Use Vercel CLI 65.16.0 or newer with access to create and delete a project in
the selected scope. The command builds the current checkout, creates a uniquely
named project, and deploys the prebuilt example to that project's Production
environment. It makes the two temporary aliases public for anonymous CDN
requests. The alias `es` and `en` prefixes identify the test hosts. Both hosts
serve both languages.

```mermaid
flowchart TD
    A["Build the Angular SSR example and Vercel output"] --> B["Create an isolated project and deploy"]
    B --> C["Assign both aliases to the same deployment"]
    C --> D["Request both languages on both aliases"]
    D --> E["Repeat and verify four CDN HIT responses"]
    E --> F["Remove both aliases and delete the project"]
    B -->|Setup or test fails| F
    F --> G["Confirm project absence and alias 404 responses"]
```

### What the command checks

The command prints one JSON record per request. It checks status, the
`Content-Language` header, the localized HTML, the requested origin, and
`Vary: Accept-Language`. The cold round must report four distinct renders and
four `MISS` responses. The warm round must report four `HIT` responses and
reuse both the HTML and render ID for the matching variant.
[Vercel CDN cache](https://vercel.com/docs/caching/cdn-cache)

Use `pnpm vercel:check` to run the separate local check of the generated
Function and cache behavior.

### Cleanup

The command removes the aliases it assigned and deletes its temporary project
after success or failure. It checks that the project is absent and that the
aliases return `404`. A test failure or an unverified cleanup returns a nonzero
exit code.

If the process is forcibly stopped or Vercel is unavailable during cleanup,
use the exact project, scope, and aliases printed by the command. Review the
deployment each alias points to before removing it.

```bash
vercel alias remove <temporary-alias> --confirm-name <temporary-alias> --scope <scope>
vercel project delete <temporary-project> --confirm-name <temporary-project> --scope <scope>
```

Run the alias command for each assigned alias before deleting the project.
Confirm `project_not_found` with `vercel project inspect` and `404` on the
alias URLs.
