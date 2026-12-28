import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettierConfig from "eslint-config-prettier";
import { complexityRule } from "./eslint-rules/complexity.js";

const complexityPlugin = {
  rules: { complexity: complexityRule },
};

export default tseslint.config(
  {
    ignores: [
      "node_modules",
      "dist",
      "dist-ssr",
      "build",
      ".vite",
      "*.tsbuildinfo",
      "coverage",
      "playwright-report",
      "test-results",
    ],
  },
  // TypeScript recommended rules, typed with the project parser.
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
      "jsx-a11y": jsxA11y,
      complexity: complexityPlugin,
    },
    rules: {
      // Recommended React Hooks and accessibility (JSX a11y) rules.
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
      // Maximum cyclomatic complexity of 15 per function.
      "complexity/complexity": ["error", { max: 15 }],
    },
  },
  // Disable rules that conflict with Prettier; must be last.
  prettierConfig,
);
