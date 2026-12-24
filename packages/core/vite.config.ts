import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    // Keep one output file per source file, so bundlers can drop unused modules through
    // `sideEffects: false`. `scripts/check-bundles.ts` verifies it.
    unbundle: true,
    dts: true,
    // Workspace consumers resolve source; `publishConfig` points published exports at `dist`.
    exports: { devExports: true },
    // Fail the build on any warning, including publint warnings, so packaging regressions can't slip through.
    failOnWarn: true,
    // TypeScript 7.0.2 is still the latest stable release. Remove these exceptions
    // after upgrading to stable TypeScript 7.1 and its supported declaration generator.
    suppressWarnings: [
      "TypeScript 7.0 does not yet have a stable API",
      "The `tsgo` generator on TypeScript 7.0 is deprecated and will be removed in the next minor. Upgrade to TypeScript 7.1 or later.",
    ],
    // publint and attw run against a single tarball packed with the workspace's package manager.
    publint: true,
    attw: {
      profile: "strict",
      level: "error",
      // Intentionally ESM-only: CJS consumers always resolve to ESM.
      ignoreRules: ["cjs-resolves-to-esm"],
    },
  },
  test: {
    coverage: {
      reporter: ["text", "lcov"],
    },
  },
});
