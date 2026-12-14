import { plugin as shadcn } from "@shadcn/lint"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import prettier from "eslint-config-prettier"
import jsxA11y from "eslint-plugin-jsx-a11y"
import {
  baseRules,
  shadcnComponentsOverride,
  shadcnSettings,
  typeCheckedConfigs,
} from "./base.js"

// eslint-config-next already registers @typescript-eslint, react, react-hooks,
// and jsx-a11y. Reuse its plugin instances and apply type-checked TS rules +
// recommended jsx-a11y errors + @shadcn/lint without re-registering plugins.
const typeCheckedNextConfigs = typeCheckedConfigs.map((entry) => {
  if (entry.plugins?.["@typescript-eslint"]) {
    const rest = { ...entry }
    delete rest.plugins
    return rest
  }
  return entry
})

/** @type {import("eslint").Linter.Config[]} */
export const config = [
  {
    ignores: [
      "**/.next/**",
      "**/out/**",
      "**/build/**",
      "**/.turbo/**",
      "**/node_modules/**",
      "next-env.d.ts",
    ],
  },
  ...nextVitals,
  ...nextTs,
  ...typeCheckedNextConfigs,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs}"],
    plugins: {
      shadcn,
    },
    settings: shadcnSettings,
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      ...baseRules,
    },
  },
  shadcnComponentsOverride,
  prettier,
]

export default config
