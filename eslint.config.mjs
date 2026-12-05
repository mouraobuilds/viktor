import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    ignores: [".agents/**", "dist/**", "node_modules/**"],
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
  },
  {
    files: ["background/service-worker.js"],
    languageOptions: {
      globals: {
        ...globals.serviceworker,
        chrome: "readonly",
        ViktorSessionModel: "readonly",
        ViktorUiCatalog: "readonly",
      },
    },
  },
  {
    files: ["content/floating.js"],
    languageOptions: {
      globals: {
        ...globals.browser,
        chrome: "readonly",
        ViktorNavigationPolicy: "readonly",
        ViktorPositionModel: "readonly",
        ViktorUiCatalog: "readonly",
        ViktorUnlockState: "readonly",
      },
    },
  },
  {
    files: ["shared/ui-catalog.js"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        chrome: "readonly",
      },
    },
  },
  {
    files: ["shared/session-model.js"],
    languageOptions: {
      globals: { ...globals.serviceworker },
    },
  },
  {
    files: ["tests/**/*.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
]);
