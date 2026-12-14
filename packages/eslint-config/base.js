import js from "@eslint/js"
import { plugin as shadcn } from "@shadcn/lint"
import prettier from "eslint-config-prettier"
import globals from "globals"
import tseslint from "typescript-eslint"
import { shadcnContracts } from "./shadcn-contracts.js"

export { shadcnContracts }

export const shadcnSettings = {
  shadcn: {
    ui: "@workspace/ui/components",
  },
}

export const shadcnRules = {
  "shadcn/no-arbitrary-values": "error",
  "shadcn/no-inline-styles": "error",
  "shadcn/no-raw-colors": "error",
  "shadcn/no-restyle": [
    "error",
    {
      allow: ["*"],
      contracts: shadcnContracts,
    },
  ],
  "shadcn/no-unknown-classes": "error",
  "shadcn/require-static-classes": "error",
}

export const baseRules = {
  curly: ["error", "multi-line"],
  "sort-imports": ["error", { ignoreDeclarationSort: true }],
  "@typescript-eslint/consistent-type-definitions": ["error", "type"],
  "@typescript-eslint/no-unused-vars": "error",
  "@typescript-eslint/no-unused-expressions": "error",
  ...shadcnRules,
}

export const shadcnComponentsOverride = {
  files: ["**/packages/ui/src/components/**"],
  rules: {
    "shadcn/no-arbitrary-values": "off",
    "shadcn/no-restyle": "off",
  },
}

export const typeCheckedConfigs = tseslint.configs.recommendedTypeChecked.map(
  (entry) => ({
    ...entry,
    files: ["**/*.{ts,tsx,mts,cts}"],
  })
)

/** @type {import("eslint").Linter.Config[]} */
export const baseCore = [
  {
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/node_modules/**",
      "**/coverage/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...typeCheckedConfigs,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}"],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2022,
      },
    },
    plugins: {
      shadcn,
    },
    settings: shadcnSettings,
    rules: baseRules,
  },
  shadcnComponentsOverride,
]

/** @type {import("eslint").Linter.Config[]} */
export const config = [...baseCore, prettier]

export default config
