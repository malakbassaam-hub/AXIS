<p align="center"><img src="public/project/axis.svg" width="72" alt="AXIS mark"></p>

# AXIS — AI & Protocol Integrity

**Different paths. One truth.**

An independent engineering project by **Malak Abdulghani**. AXIS turns recorded AI protocol behavior into an interactive, traceable investigation surface: follow the response, inspect its structure, challenge its contract, and keep the evidence attached.

[**Live investigation**](https://axis-integrity-malak.netlify.app) · [**Official showcase**](https://youtu.be/deXHLmpVrMc) · [**Project experience**](https://malak-atlas.netlify.app/projects/axis/)

[![AXIS — AI × Security: authentic Nexus and Trust Architecture](public/project/axis-ai-security.jpg)](https://youtu.be/deXHLmpVrMc)

## Why AXIS

SDKs can represent the same answer differently. AXIS exposes those representations without flattening away the distinctions: native text and structured tool arguments, completion semantics, inclusive versus exclusive cached-token accounting, source provenance, and independently specified expectations. A controlled mismatch becomes something an engineer can inspect, reproduce and explain.

The public demo is **read-only recorded evidence**. The original harness executed real adapters/vendor SDKs against scripted provider/wallet replies, with separate real local MCP tests. The browser never starts a model, wallet connection, tool execution, scan or external account operation.

## Investigate

| Surface | Actual capability |
|---|---|
| Protocol Nexus / Observatory |156 real event/field/check nodes and174 semantic connections in the default English case; real selections change paths and inspector data |
| Investigation controls |Scenario, account-path, whole/stream, protocol and implementation filtering; exact recorded-time replay |
| Regression Lab |Independent expected/observed text, tools, finish and native usage values; baseline versus three controlled variants |
| Trust Architecture |Recorded existing Deny/Approve/Stop outcomes:0/0,1/1,0/0 MCP calls/handler executions |
| Event Inspector |Actual payloads, JSON-pointer fields, baseline correspondence and pinned source references |
| Evidence Ledger |Coverage, limitations,128-run English profile JSON,256-run full archive and selected report/print-to-PDF |
| Accessibility / integrity |Keyboard controls, reduced motion, independent ambient pause,2D fallback, English-first and explicit original multilingual/Arabic RTL scenarios |

Native ambient trails and hop-based illumination follow real evidence relationships. They are **illustrative**, independent from recorded-event playback, and never imply live production traffic or measured causality. Selection preserves the camera.

![Actual AXIS Protocol Nexus](public/project/nexus.png)

## Run locally

Node26+ and npm are required. No account, paid API, credentials or model download is needed.

```sh
npm ci
npm run build
npm run preview
```

Open `http://127.0.0.1:4617`. `npm run dev` supports local development. Production retains a restrictive self-hosted Content Security Policy. Only a local development style directive is relaxed for Vite's stylesheet injection.

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:browser
```

Browser tests accept `AXIS_PORT`, `AXIS_BASE_URL`, `AXIS_EXTERNAL_SERVER`, `AXIS_BROWSER` and `AXIS_REPORT_DIR`. To use an already-running preview on Windows, set `AXIS_EXTERNAL_SERVER=1` and the matching port. The network assertion checks the configured origin; no port-specific bypass is used. CI uses immutable official action references, a clean install, dependency audit, types, model tests, build and Chromium browser checks.

## Architecture

```mermaid
flowchart LR
    A[Scripted provider / wallet inputs] --> B[Real adapters and vendor SDKs]
    B --> C[Independent native-contract checks]
    C --> D[Pinned recorded JSON artifact]
    D --> E[Read-only AXIS investigation]
    E --> F[Nexus / Inspector / Regression Lab]
    E --> G[Ledger / JSON / selected PDF]
    H[Separate real local MCP tests] --> D
```

Execution belongs to the offline harness; investigation belongs to the browser. [Architecture](docs/ARCHITECTURE.md) · [Methodology and originality](docs/METHODOLOGY.md) · [Threat model](docs/THREAT_MODEL.md) · [Capability boundaries](docs/CAPABILITIES.md).

## Verified release evidence

| Fresh release check | Actual result |
|---|---|
| Locked clean install / TypeScript / production build |PASS |
| Unit / graph / importer / English-profile cases |27/27 pass |
| Chromium interaction cases |26/26 pass; no skips/flaky cases |
| Microsoft Edge interaction cases |26/26 pass; no skips/flaky cases |
| Offline SDK/adapter cells |256;64 baseline passes; three variants each expose8 expected detections |
| Semantic repetitions |20 repeats of64 baseline cells agree |
| Local MCP integration observations |3/3 pass, matching bundled observations |
| Focused SDK regression |4 pass →4 expected failures under omission →4 pass after restoration |
| Dependency audit |0 reported advisories for the AXIS locked tree at release check |

Fresh executions match the bundled semantic result/check/error/status records. Historical event objects, identifiers and timestamps were not relabelled. The artifact source pin remains `65df0176f60e09d4308b48af9b7fcd2209c48508`, with the disclosed English fixture helper extension. Focused regression verification uses `e87f5953b39f130eb02971cff33c6d9eaf55f22d`; it is not represented as unexamined current main. [Machine-readable results](docs/VERIFICATION.json).

## Focused regression contribution

The prepared [56-line test patch](docs/contributions/cached-usage.patch) asserts nonzero cached-input accounting through the actual Anthropic SDK across wallet/web-account × whole/stream. The baseline is already correct. The test detects a deliberate subtraction omission; it does not fix or claim a current production defect. Broader matrices overlap existing upstream suites and are not presented as novel upstream work. The patch is **prepared and tested**, not submitted or accepted. [Reproduce the focused test](docs/contributions/README.md).

![Actual controlled expected10 / observed12 investigation](public/project/regression.png)

## Scope and security

The bundled256 cells contain64 baseline observations and three controlled variants.128 English records are the default; original multilingual Unicode evidence remains separately selectable. Imported files are bounded to5MB, nesting32 and known categories/counts; rendering stays inert and imports are always marked unverified. No browser secrets or privileged endpoints exist. JSON and selected reports are generated locally.

This is not live-model, proprietary-wallet, OAuth, vault, keychain, cryptographic or penetration-test assurance. Remaining cancellation/filtering/reasoning/error-code combinations are not new matrix coverage. Firefox's complete interaction suite is unverified. Selected local timing/resource/contrast measurements are bounded observations, not universal performance or accessibility certification. The lazy Three.js chunk has a documented bundle-size warning. No CSV export is implemented.

Future work: expand genuinely missing SDK boundary cases after overlap review; improve source-linked evidence portability and lightweight rendering; add independent multi-engine validation. No simulated capability is labelled as executed evidence.

## Authorship and licences

Created and directed by **Malak Abdulghani**. AI-assisted implementation and release verification: **GPT-6 (Codex)**. Planning/review also involved **Claude Sonnet** and **GPT-6.2 (ChatGPT)**; independent review used **DeepSeek V4.1 Flash 1214 Free (OpenCode)**. [Assistance disclosure](docs/AI_ASSISTANCE.md). Existing adapters, SDKs, controls and tests retain their original authorship; no affiliation or endorsement is implied.

Apache-2.0: [LICENSE](LICENSE), [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md). Local fonts include their OFL notices. The original AXIS logo, approved project thumbnail and original cinematic identity remain project assets. [Security reporting](SECURITY.md).

Deployment uses verified static artifacts, with public source maps retained for transparent debugging. No credentials are required. The Netlify Free-plan badge emits isolated frame CSP diagnostics; AXIS keeps its strict policy and separately checks application errors. [Deployment details](docs/DEPLOYMENT.md).
