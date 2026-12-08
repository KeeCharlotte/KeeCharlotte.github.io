import { defineConfig } from "eslint/config";

const readonlyGlobals = [
  "AbortController", "Array", "Boolean", "Buffer", "Date", "DOMParser", "Element",
  "Error", "Event", "fetch", "File", "FormData", "globalThis", "history", "Image",
  "JSON", "Map", "Math", "MutationObserver", "navigator", "Node", "Number", "Object",
  "performance", "Promise", "process", "queueMicrotask", "Range", "RegExp",
  "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "matchMedia", "ResizeObserver", "Set", "setTimeout",
  "clearTimeout", "clearInterval", "String", "URL", "URLSearchParams", "WeakMap",
  "WeakSet", "window", "document", "location", "console", "crypto", "structuredClone"
];

const globals = Object.fromEntries(readonlyGlobals.map((name) => [name, "readonly"]));

export default defineConfig([
  {
    ignores: ["node_modules/**", "playwright-report/**", "test-results/**", "coverage/**"]
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals
    },
    rules: {
      "constructor-super": "error",
      "for-direction": "error",
      "getter-return": "error",
      "no-async-promise-executor": "error",
      "no-case-declarations": "error",
      "no-class-assign": "error",
      "no-compare-neg-zero": "error",
      "no-cond-assign": ["error", "except-parens"],
      "no-const-assign": "error",
      "no-constant-binary-expression": "error",
      "no-dupe-args": "error",
      "no-dupe-else-if": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-ex-assign": "error",
      "no-fallthrough": "error",
      "no-func-assign": "error",
      "no-import-assign": "error",
      "no-invalid-regexp": "error",
      "no-irregular-whitespace": "error",
      "no-loss-of-precision": "error",
      "no-misleading-character-class": "error",
      "no-promise-executor-return": "error",
      "no-self-assign": "error",
      "no-setter-return": "error",
      "no-sparse-arrays": "error",
      "no-unexpected-multiline": "error",
      "no-unreachable": "error",
      "no-unsafe-finally": "error",
      "no-unsafe-negation": "error",
      "no-unsafe-optional-chaining": "error",
      "no-unused-labels": "error",
      "no-useless-backreference": "error",
      "require-yield": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      "no-undef": "error",
      "no-unused-vars": ["error", { "args": "none", "caughtErrors": "none" }],
      "prefer-const": "error",
      eqeqeq: ["error", "always"]
    }
  }
]);
