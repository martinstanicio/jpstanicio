import { existsSync } from "node:fs"
import path from "node:path"

function findPackageDir(filePath) {
  let dir = path.dirname(path.resolve(filePath))
  const root = process.cwd()
  while (dir.startsWith(root) && dir !== root) {
    if (existsSync(path.join(dir, "eslint.config.mjs"))) {
      return dir
    }
    dir = path.dirname(dir)
  }
  return root
}

function isLintableSource(filePath) {
  const rel = path.relative(process.cwd(), filePath)
  return (
    !rel.startsWith(".agents" + path.sep) && !rel.startsWith(".superpowers")
  )
}

/** @type {import("lint-staged").Configuration} */
const config = {
  "*.{ts,tsx,js,jsx,mjs,cjs}": (filenames) => {
    const activeFiles = filenames.filter(isLintableSource)
    if (activeFiles.length === 0) {
      return []
    }

    const groups = new Map()
    for (const file of activeFiles) {
      const pkgDir = findPackageDir(file)
      const list = groups.get(pkgDir) ?? []
      list.push(path.relative(pkgDir, file))
      groups.set(pkgDir, list)
    }

    const commands = [
      `prettier --write ${activeFiles.map((f) => JSON.stringify(f)).join(" ")}`,
    ]
    for (const [pkgDir, relFiles] of groups) {
      const quoted = relFiles.map((f) => JSON.stringify(f)).join(" ")
      if (pkgDir === process.cwd()) {
        commands.push(
          `eslint --fix --max-warnings=0 --no-warn-ignored ${quoted}`
        )
      } else {
        // Run ESLint from the owning package dir so Next.js, tsconfig, and @shadcn/lint resolve correctly.
        commands.push(
          `pnpm --dir ${JSON.stringify(pkgDir)} exec eslint --fix --max-warnings=0 --no-warn-ignored ${quoted}`
        )
      }
    }
    return commands
  },
  "*.{json,css,md}": (filenames) => {
    const activeFiles = filenames.filter(isLintableSource)
    if (activeFiles.length === 0) {
      return []
    }
    return [
      `prettier --write ${activeFiles.map((f) => JSON.stringify(f)).join(" ")}`,
    ]
  },
}

export default config
