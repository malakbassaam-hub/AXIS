# Deployment and recovery

The official demo is https://axis-integrity-malak.netlify.app/ and the portfolio exhibit is https://malak-atlas.netlify.app/projects/axis/. Both use the existing owner's Netlify Free team. Source is https://github.com/malakbassaam-hub/AXIS. The owner-approved film remains at https://youtu.be/deXHLmpVrMc; linking/embedding does not change its YouTube listing status.

## AXIS

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and the browser suite. Deploy only `dist/` at an origin root. The current host uses prebuilt, locally verified static files because its initial remote dependency-install step failed. GitHub Actions verifies source separately; Git pushes do not automatically redeploy either site. No account or API key is needed by visitors.

`public/_headers` enforces same-origin scripts/styles/connections, no framing, sensitive browser permissions disabled and cache policies for hashed assets. Public source maps are intentionally retained: their sources are the same allowlisted public code. Licences/notices are available in the repository and `/project/legal/`. Never deploy a private workspace root, editable masters, account files or dependencies.

Netlify injects a Free-plan “Powered by Netlify” badge in a separate `about:srcdoc` frame. Its inline script/style is blocked by this application's unchanged strict CSP, producing known provider-owned console diagnostics. Top-document CSP violations and application console errors remain failures. The browser test only separates verified Netlify HUD diagnostics by host, frame, message and exact content hash and attaches their raw text. It does not permit general CSP errors. No plan upgrade, hiding workaround or weakening of AXIS policy is used. See [Netlify's badge documentation](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/).

## ATLAS

The original ten project records, worlds, CVs and assets are preserved; AXIS is appended as exhibit11, with its own scoped styles and six original renderer modules. The dedicated page uses recorded English data and exposes original native ambient motion, pause and reduced-motion behavior. It loads only the approved privacy-enhanced YouTube player after an explicit click. The complete live investigation and2D alternative remain available through its live-demo link.

The complete portfolio artifact exceeds the connector's successful upload size in this session; the initial full upload returned HTTP500 without a deploy. A smaller build upload includes every changed artifact and a manifest of unchanged, already-public owned assets. Its Python build restores those assets from the exact previous owned deploy (or the current owned origin), checks byte size and SHA-256 for every final file, and fails closed before publishing on any mismatch. All complete assets are retained in the private local release/recovery package, so future builds can deploy the full independently built `dist/` without that download step. No content is dropped to reduce the upload.

## Updates and recovery

Rebuild and verify before each update; publish to the existing site IDs. Keep deploy IDs and the complete static artifact. Fix a failed production update by publishing a verified new deployment; the preserved old source/static ZIP supplies recovery input. Do not alter protected approved cinematic/thumbnail masters. CI status must be reported separately from local or public browser verification; a queued workflow is not a pass.
