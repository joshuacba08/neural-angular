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

Run the PowerShell blocks from the workspace root in the same session. Use
Vercel CLI 65.16.0 or newer with access to create and delete a test project in
the chosen scope. The first deployment uses Production inside that isolated
project. The two public test aliases should have unique names.

```mermaid
flowchart TD
    A["Build the Angular SSR example and Vercel output"] --> B["Deploy to a new isolated project"]
    B --> C["Assign both aliases to the same deployment"]
    C --> D["Request both languages on both aliases"]
    D --> E["Repeat and verify four CDN HIT responses"]
    E --> F["Remove both aliases and delete the project"]
    B -->|Setup or test fails after creation| F
    F --> G["Confirm project absence and alias 404 responses"]
```

### Deploy the example

Build the example and prebuilt Function from the revision to test. Use
`pnpm vercel:check` separately when you want the local model of the cache.

```powershell
git switch develop
if ($LASTEXITCODE) { throw 'Could not switch to develop.' }
pnpm nx run angular-ssr:vercel-build --skipNxCache
if ($LASTEXITCODE) { throw 'Vercel build failed.' }

$scope = '<your-vercel-scope>'
$project = 'neural-ssr-cache-' + [Guid]::NewGuid().ToString('N').Substring(0, 8)
$aliases = @("es-$project.vercel.app", "en-$project.vercel.app")
$allowed = $aliases -join ','
$revision = git rev-parse --short HEAD

$deploy = vercel deploy --prebuilt --prod --scope $scope --project $project `
  --create-if-missing --env "NEURAL_ALLOWED_HOSTS=$allowed" `
  --meta "neuralSourceCommit=$revision" --archive=tgz --no-wait --yes --json |
  ConvertFrom-Json
if ($LASTEXITCODE -or -not $deploy.deployment.id) { throw 'Deployment creation failed.' }
$deploymentId = $deploy.deployment.id

vercel inspect $deploymentId --wait --timeout 45s --scope $scope
if ($LASTEXITCODE) { throw 'Deployment did not become ready.' }
foreach ($alias in $aliases) {
  vercel alias set $deploymentId $alias --scope $scope
  if ($LASTEXITCODE) { throw "Could not assign $alias." }
  $target = vercel inspect $alias --json --scope $scope | ConvertFrom-Json
  if ($LASTEXITCODE -or $target.id -ne $deploymentId) {
    throw "Unexpected deployment for $alias."
  }
}
```

Keep `NEURAL_CANONICAL_ORIGIN` unset so the rendered origin follows each
alias. If Vercel Authentication requires sign-in for the new aliases, use
the following command on the isolated test project to make anonymous CDN
requests. [Vercel deployment protection](https://vercel.com/docs/deployment-protection)

```powershell
vercel project protection disable $project --sso --scope $scope
if ($LASTEXITCODE) { throw 'Could not make the temporary aliases public.' }
```

### Verify the four cache variants

Run two rounds in order and use the exact same URL and header value for each
repeat. This sends plain requests without cookies, authorization, or cache
revalidation directives. A fresh deployment supplies the cold cache used in
the recorded run. Vercel includes the domain in the cache key and uses the
request's `Accept-Language` value when the response declares it in `Vary`.
[Vercel CDN cache](https://vercel.com/docs/caching/cdn-cache)

```powershell
$env:NEURAL_PROBE_HOSTS = $aliases -join ','
$OutputEncoding = [Text.UTF8Encoding]::new($false)
@'
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hosts = process.env.NEURAL_PROBE_HOSTS.split(',');
const languages = [
  ['es-AR, en;q=0.5', 'es-AR', 'Catálogo de productos'],
  ['en-CA, es;q=0.5', 'en-US', 'Product catalog'],
];
const cold = new Map();

for (const expectedCache of ['MISS', 'HIT']) {
  for (const host of hosts) {
    for (const [preference, expectedLocale, copy] of languages) {
      const origin = 'https://' + host;
      const response = await fetch(origin + '/product/vision-kit', {
        headers: { 'Accept-Language': preference },
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000),
      });
      const locale = response.headers.get('content-language');
      const cache = response.headers.get('x-vercel-cache');
      const renderId = response.headers.get('x-neural-request-id');
      const key = host + ' ' + expectedLocale;
      console.log({ host, preference, locale, cache, status: response.status, renderId });

      assert.equal(response.status, 200, key);
      assert.equal(locale, expectedLocale, key);
      assert.equal(cache, expectedCache, key);
      assert.match(response.headers.get('vary') ?? '', /\bAccept-Language\b/i, key);
      assert.ok(renderId, key);

      const html = await response.text();
      assert.ok(html.includes(copy), key);
      assert.ok(html.includes(origin), key);
      const variant = { renderId, hash: createHash('sha256').update(html).digest('hex') };
      if (expectedCache === 'MISS') cold.set(key, variant);
      else assert.deepEqual(variant, cold.get(key), key);
    }
  }
}
assert.equal(new Set([...cold.values()].map((variant) => variant.renderId)).size, 4);
'@ | node --input-type=module
if ($LASTEXITCODE) { throw 'Live CDN verification failed.' }
```

### Clean up the temporary project

Run cleanup even if a check failed. Review the named project and alias targets
before deletion. If setup ended early, remove only aliases assigned to this
deployment. Confirm project deletion in the CLI, then check both URLs.

```powershell
vercel project inspect $project --scope $scope
foreach ($alias in $aliases) {
  $target = vercel inspect $alias --json --scope $scope | ConvertFrom-Json
  if ($LASTEXITCODE -eq 0 -and $target.id -eq $deploymentId) {
    vercel alias remove $alias --confirm-name $alias --scope $scope
    if ($LASTEXITCODE) { Write-Warning "Alias removal failed for $alias." }
  }
}
vercel project delete $project --confirm-name $project --scope $scope
if ($LASTEXITCODE) { throw 'Temporary project deletion failed.' }

vercel project inspect $project --scope $scope
foreach ($alias in $aliases) {
  $status = curl.exe --silent --show-error --max-time 10 `
    --output NUL --write-out '%{http_code}' "https://$alias/product/vision-kit"
  if ($LASTEXITCODE -or $status -ne '404') {
    throw "Expected 404 after cleanup for $alias, got $status."
  }
}
Remove-Item Env:NEURAL_PROBE_HOSTS -ErrorAction SilentlyContinue
```

The final project inspection should report `project_not_found`. Keep the
eight response records and the cleanup confirmations with the test result.
