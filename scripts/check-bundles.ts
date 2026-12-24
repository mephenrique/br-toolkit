/**
 * Bundles the packed packages the way a consumer would, then fails if importing one
 * core module pulls in another or if a bundle exceeds its size limit.
 *
 * Run `pnpm -r run build` first.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const PACKAGES = ["core", "cep-lookup"];

/** Text that survives minification and appears only in that core module. */
const MARKERS = {
  cep: "CEP cannot consist of",
  cnpj: "CNPJ cannot consist of",
  cpf: "CPF cannot contain",
  ufs: "Distrito Federal",
};

type Module = keyof typeof MARKERS;

const MODULES = Object.keys(MARKERS) as Module[];

/** Minified size limits in bytes, roughly 15% above the current size. Raise them deliberately. */
const LIMITS: Record<Module | "cep-lookup", number> = {
  cep: 2500,
  cnpj: 3600,
  cpf: 4400,
  ufs: 3000,
  "cep-lookup": 10_900,
};

interface Case {
  label: string;
  code: string;
  modules: Module[];
  limit: number;
}

const cases: Case[] = [
  ...MODULES.map((name) => ({
    label: `import { ${name} } from "@br-toolkit/core"`,
    code: `import { ${name} } from "@br-toolkit/core"; console.log(${name});`,
    modules: [name],
    limit: LIMITS[name],
  })),
  {
    label: `import { getAddress } from "@br-toolkit/cep-lookup"`,
    code: `import { getAddress } from "@br-toolkit/cep-lookup"; console.log(getAddress);`,
    modules: ["cep", "ufs"],
    limit: LIMITS["cep-lookup"],
  },
];

/** Modules whose files contribute code to the bundle, or whose marker text appears in it. */
function includedModules(output: string, inputs: Record<string, { bytesInOutput: number }>) {
  const files = Object.entries(inputs)
    .filter(([, { bytesInOutput }]) => bytesInOutput > 0)
    .map(([path]) => path);

  return MODULES.filter(
    (name) =>
      output.includes(MARKERS[name]) ||
      files.some((file) => file.includes(`/core/dist/utilities/${name}/`)),
  );
}

function directorySize(directory: string, suffix: string): number {
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(suffix))
    .reduce((total, file) => total + statSync(join(directory, file)).size, 0);
}

const workDir = mkdtempSync(join(tmpdir(), "br-toolkit-bundles-"));

try {
  const packageRows: string[] = [];

  for (const name of PACKAGES) {
    const tarball = join(workDir, `${name}.tgz`);
    const target = join(workDir, "node_modules/@br-toolkit", name);

    execFileSync("pnpm", ["--filter", `@br-toolkit/${name}`, "pack", "--out", tarball], {
      stdio: ["ignore", "ignore", "inherit"],
    });
    mkdirSync(target, { recursive: true });
    execFileSync("tar", ["-xzf", tarball, "-C", target, "--strip-components=1"]);

    const dist = join(target, "dist");
    packageRows.push(
      `| @br-toolkit/${name} | ${statSync(tarball).size} | ${directorySize(dist, ".mjs")} | ${directorySize(dist, ".d.mts")} |`,
    );
  }

  const failures: string[] = [];
  const bundleRows: string[] = [];

  for (const { label, code, modules, limit } of cases) {
    const result = await build({
      stdin: { contents: code, resolveDir: workDir },
      bundle: true,
      minify: true,
      format: "esm",
      write: false,
      metafile: true,
      logLevel: "error",
    });
    const output = result.outputFiles[0];
    const size = output.contents.byteLength;
    const [{ inputs }] = Object.values(result.metafile.outputs);
    const included = includedModules(output.text, inputs);

    if (included.join() !== modules.join()) {
      failures.push(
        `${label} should include only [${modules.join(", ")}] but includes [${included.join(", ")}]`,
      );
    }
    if (size > limit) {
      failures.push(`${label} is ${size} bytes minified, over its limit of ${limit}`);
    }

    bundleRows.push(
      `| \`${label}\` | ${size} | ${limit} | ${gzipSync(output.contents).byteLength} | ${included.join(", ")} |`,
    );
  }

  const report = [
    "### Package sizes (bytes)",
    "",
    "| Package | Tarball | JavaScript | Type definitions |",
    "| --- | ---: | ---: | ---: |",
    ...packageRows,
    "",
    "### Consumer bundles (bytes)",
    "",
    "| Import | Minified | Limit | Gzipped | Core modules included |",
    "| --- | ---: | ---: | ---: | --- |",
    ...bundleRows,
    "",
  ].join("\n");

  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }

  for (const failure of failures) {
    console.error(process.env.GITHUB_ACTIONS ? `::error::${failure}` : `FAIL: ${failure}`);
  }
  if (failures.length > 0) {
    process.exitCode = 1;
  }
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
