# Reproduce the focused SDK regression

The candidate adds one56-line test file, four Anthropic SDK cases, no runtime or dependency change. Source pin: e87f5953b39f130eb02971cff33c6d9eaf55f22d. It uses existing scriptedWallet/textReply and actual webSession/walletFetch helpers, with synthetic provider responses. Providers are not contacted.

```sh
git clone https://github.com/tensorpass/aiconnect.git aiconnect-cached-usage-check
cd aiconnect-cached-usage-check
git checkout e87f5953b39f130eb02971cff33c6d9eaf55f22d
npm ci
git apply /absolute/path/to/AXIS/docs/contributions/cached-usage.patch
node --test packages/core/src/wireProtocols/sdkCachedUsage.test.ts
```

Expected control:4 tests pass. In a disposable copy only, omitting the cached-input subtraction makes all four fail; restoring the source returns four passes. Fresh release results are in `../VERIFICATION.json`. Historical broad official upstream gates passed at the selected pin; this is not a claim about unexamined current main.

The public viewer/model/browser tests are self-contained. Regenerating all256 recorded SDK observations additionally needs the companion pinned recording harness and its English fixture extension; it is not run by `npm test` or by the public browser. The complete original recording artifact is included unchanged, with source/harness metadata. Future upstream submission requires a fresh overlap/head check and the upstream contribution/review/disclosure rules. No PR is submitted or accepted by this project release.

AI assistance is disclosed in [AI_ASSISTANCE.md](../AI_ASSISTANCE.md). The historical Claude session version is not inferred; the current accurate attribution is Claude Sonnet. Upstream requires versioned disclosure, so its acceptance of this unversioned historical attribution must be resolved before claiming full submission-rule compliance.
