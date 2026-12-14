import { createRequire } from "node:module"

const require = createRequire(import.meta.url)

/** @type {import("prettier").Config} */
const config = {
  semi: false,
  singleQuote: false,
  trailingComma: "es5",
  tabWidth: 2,
  printWidth: 80,
  endOfLine: "lf",
  plugins: [require.resolve("prettier-plugin-tailwindcss")],
  tailwindFunctions: ["cn", "cva"],
}

export default config
