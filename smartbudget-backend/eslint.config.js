import js from "@eslint/js";
import globals from "globals";

export default [
  // securityRoutes.js is unmounted and imports files that do not exist; it is
  // listed in CODE_REVIEW.md (L-01) for removal.
  { ignores: ["node_modules/**", "dist/**", "coverage/**", "src/routes/securityRoutes.js"] },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_|^next$", caughtErrors: "none" }],
    },
  },
];
