/**
 * Early runtime polyfills executed before App and third-party 3D modules load.
 * Prevents three@0.187+ CJS wrapper (three/build/three.cjs) from throwing
 * "TypeError: undefined is not a function" when calling process.emitWarning()
 * under React Native / Hermes.
 */
if (typeof globalThis.process === 'undefined') {
  globalThis.process = { env: {} };
}

if (typeof globalThis.process.emitWarning !== 'function') {
  globalThis.process.emitWarning = () => {};
}
