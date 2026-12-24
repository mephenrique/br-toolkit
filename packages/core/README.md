# @br-toolkit/core

Validate, format, mask and generate CPF and CNPJ (including the alphanumeric CNPJ), and work with CEPs and Brazilian
states. Written in TypeScript, with no dependencies and no network access.

## Install

```sh
npm install @br-toolkit/core@alpha
```

Version 1.0 is in prerelease, and APIs may still change.

## Requirements

- **Node.js 24.13.1 or newer in the 24.x line.** Other Node.js versions and runtimes are not tested yet.
- **ESM only.** There is no CommonJS build, and `require()` is not supported.

If your project uses CommonJS, either set `"type": "module"` in your `package.json`, or load the package with a dynamic
import inside an async function:

```js
const { cpf } = await import("@br-toolkit/core");
```

## Quick start

```ts
import { cpf } from "@br-toolkit/core";

cpf.isValid("522.639.446-21"); // true

const result = cpf.validate("522.639.446-22");
if (!result.success) {
  result.error.code; // "INVALID_CHECKSUM"
}
```

Use `isValid` when you need yes or no, and `validate` when you need the reason. Both accept any value and never throw for
invalid input. Always check `result.success`: the result itself is an object, so it is always truthy.

After `isValid` returns `true`, TypeScript narrows the value to `cpf.Cpf`, `cnpj.Cnpj` or `cep.Cep`. These types mean that
the string passed validation, not that it is normalized: it may still have punctuation.

| Function          | `cpf` | `cnpj` | `cep` | What it does                             |
| ----------------- | :---: | :----: | :---: | ---------------------------------------- |
| `isValid`         |  Yes  |  Yes   |  Yes  | Returns a boolean and narrows the type   |
| `validate`        |  Yes  |  Yes   |  Yes  | Returns a result with a typed error      |
| `format`          |  Yes  |  Yes   |  Yes  | Adds punctuation to a complete value     |
| `formatAsYouType` |  Yes  |  Yes   |  Yes  | Formats partial input in a form field    |
| `normalize`       |  Yes  |  Yes   |  Yes  | Removes punctuation and other characters |
| `generate`        |  Yes  |  Yes   |   -   | Creates a valid random value for tests   |
| `mask`            |  Yes  |   -    |   -   | Hides digits for display                 |

## CPF

```ts
import { cpf } from "@br-toolkit/core";

cpf.format("52263944621"); // "522.639.446-21"
cpf.formatAsYouType("5226"); // "522.6"
cpf.normalize("522.639.446-21"); // "52263944621"

cpf.mask("52263944621"); // "***.***.***-21"
cpf.mask("52263944621", { mode: "prefix-suffix" }); // "522.***.***-21"
cpf.mask("5226"); // null

cpf.generate(); // a random valid CPF, 11 digits
cpf.generate({ formatted: true }); // the same, with punctuation
```

`mask` returns `null` when the value is not a complete CPF. Show a placeholder in that case, never the original value.

## CNPJ

Every function accepts both numeric and alphanumeric CNPJs.

```ts
import { cnpj } from "@br-toolkit/core";

cnpj.isValid("73.450.392/0001-64"); // true
cnpj.isValid("12.ABC.345/01DE-35"); // true

cnpj.format("12ABC34501DE35"); // "12.ABC.345/01DE-35"
cnpj.formatAsYouType("12ABC34501DE"); // "12.ABC.345/01DE"
cnpj.normalize("12.abc.345/01de-35"); // "12ABC34501DE35"

cnpj.generate(); // a random valid numeric CNPJ
cnpj.generate({ alphanumeric: true, formatted: true }); // with letters and punctuation
```

## CEP

```ts
import { cep } from "@br-toolkit/core";

cep.isValid("01001-000"); // true
cep.isValid("00000-000"); // false

cep.format("01001000"); // "01001-000"
cep.formatAsYouType("010010"); // "01001-0"
cep.normalize("01001-000"); // "01001000"
```

To find the address for a CEP, use
[`@br-toolkit/cep-lookup`](https://github.com/mephenrique/br-toolkit/tree/main/packages/cep-lookup).

## States (UFs)

```ts
import { ufs } from "@br-toolkit/core";

ufs.getByCode("SP"); // { code: "SP", name: "São Paulo", region: { code: "SE", name: "Sudeste" } }
ufs.getByName("sao paulo")?.code; // "SP"
ufs.getByCode("XX"); // null

ufs.list().length; // 27 (26 states and the Distrito Federal)
ufs.list({ region: "S" }).map((uf) => uf.code); // ["PR", "RS", "SC"]
```

`list` sorts by `code` unless you pass `sortBy: "name"`. Regions are `N`, `NE`, `CO`, `SE` and `S`.

## Errors

When `validate` fails, `error` is a `CpfError`, `CnpjError` or `CepError` with one of these codes:

| Code               | Meaning                                             |
| ------------------ | --------------------------------------------------- |
| `INVALID_TYPE`     | The value is not a string                           |
| `INVALID_FORMAT`   | The length or punctuation is wrong                  |
| `REPEATED_DIGITS`  | Every character is the same, as in `111.111.111-11` |
| `INVALID_CHECKSUM` | The check digits do not match (CPF and CNPJ only)   |

Branch on `code`, not on `message`, whose text may change.

The three modules share codes such as `INVALID_FORMAT`. If you catch an unknown error, check `error.name` (`"CpfError"`,
`"CnpjError"` or `"CepError"`) before reading `code`.

Validation is strict: it accepts only the raw value or its standard punctuation. Validate what the user submitted before
you normalize it, because `normalize` and `formatAsYouType` drop invalid characters.

The other functions that take a string throw a `TypeError` for anything else.

## Limitations

- **A valid CPF or CNPJ may not exist.** Validation checks the format and check digits. It does not check whether the
  number was issued, is active, or belongs to someone.
- **A valid CEP may not be in use.** Only the format is checked, plus a rule against a single repeated digit.
- **`mask` only changes what is displayed.** It does not anonymize data, and your app still holds the full value.
- **Generated values are for tests.** They use `Math.random()`, which is not cryptographically secure, and may match real
  documents.

## License

[MIT](https://github.com/mephenrique/br-toolkit/blob/main/LICENSE)
