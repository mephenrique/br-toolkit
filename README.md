# br-toolkit

[![CI](https://github.com/mephenrique/br-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/mephenrique/br-toolkit/actions/workflows/ci.yml)

TypeScript utilities for Brazilian documents and data: validate, format, mask and generate CPF and CNPJ, work with CEPs
and states, and look up addresses.

> **Status:** heading to 1.0. APIs may still change between prereleases.

```ts
import { cnpj, cpf } from "@br-toolkit/core";

cpf.isValid("522.639.446-21"); // true
cnpj.isValid("12.ABC.345/01DE-35"); // true (alphanumeric CNPJ)

const result = cpf.validate("522.639.446-22");
if (!result.success) {
  result.error.code; // "INVALID_CHECKSUM"
}
```

## Why br-toolkit

- **Alphanumeric CNPJ.** Validates, formats and generates the new format with letters, alongside the numeric one.
- **Errors you can act on.** `validate` returns a typed result with a stable error code. `isValid` gives you a plain
  boolean and narrows the type.
- **One consistent API.** CPF, CNPJ and CEP share the same function names and result shape.
- **Made for forms.** `formatAsYouType` formats partial input as the user types, and `cpf.mask` hides digits for display.
- **Small.** The core has no dependencies, is ESM-only, and is tree-shakeable: bundlers drop the modules you do not use.

## Packages

| Package                                         | What it does                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| [`@br-toolkit/core`](packages/core)             | CPF, CNPJ, CEP and state (UF) utilities. No network access.       |
| [`@br-toolkit/cep-lookup`](packages/cep-lookup) | Finds the address for a CEP through ViaCEP, BrasilAPI and ApiCEP. |

They are versioned separately, so a change in a third-party CEP service never affects core.

## What it does not prove

A valid CPF or CNPJ has the right shape and check digits. That does not mean it was issued, is active, or belongs to
anyone. See [Limitations](packages/core/README.md#limitations).

## Development

You need Node.js 24.13.1 or newer in the 24.x line, and pnpm.

```sh
pnpm install
pnpm run ready # format, lint, test and build
```

[AGENTS.md](AGENTS.md) covers the architecture and conventions, and [RELEASING.md](RELEASING.md) covers releases.

## License

[MIT](LICENSE)
