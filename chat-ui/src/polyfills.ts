// Ensure Node-style `global` exists for sockjs-client in browser bundles.
(globalThis as { global?: typeof globalThis }).global ??= globalThis;
