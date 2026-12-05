import type {} from 'vitest/jsdom';

// Use the simulated browser's storage even when Node exposes its own global.
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: jsdom.window.localStorage,
});
