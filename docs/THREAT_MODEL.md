# Threat model

Assets: source provenance, inspectable evidence, honest verified/unverified presentation and browser responsiveness. Trust boundaries: bundled artifact versus user import; JSON data versus DOM; illustrative motion versus recorded time; public browser versus offline SDK/MCP harness.

Imported files may be malicious or misleading. The importer enforces5MB, supported schemas/categories, unique IDs, finite ordered times, known security IDs/counts, depth32, collection limits and at most80,000 events. Payloads render as escaped text/textContent. Source links use pinned validated SHAs. Imports stay visibly unverified. An empty import offers recovery. Failed loading offers retry. Dense graphs and unavailable WebGL retain2D investigation.

Production Content Security Policy restricts scripts/styles/connections to self; object/base/form restrictions and response headers reduce injection/framing exposure. The static app contains no provider tokens, privileged service endpoints, backend functions or environment-secret dependency. Recorded fixtures use synthetic accounts/replies. No imported value can invoke a live SDK/MCP or wallet workflow.

Residual risks: unverified evidence can contain false assertions even when well-formed; bounded datasets can still stress low-power hardware; users may follow external source links or install dependencies to reproduce harness results. Supported guards do not amount to security certification. Cryptographic attack research and proprietary production account testing are outside this project's verified scope.
