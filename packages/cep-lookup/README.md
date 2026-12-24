# @br-toolkit/cep-lookup

Finds the address for a Brazilian CEP through ViaCEP, BrasilAPI and ApiCEP. If one service fails, it tries the next.

## Install

```sh
npm install @br-toolkit/cep-lookup@alpha
```

Version 1.0 is in prerelease, and APIs may still change.

## Requirements

- **Node.js 24.13.1 or newer in the 24.x line.** Other Node.js versions and runtimes are not tested yet.
- **ESM only.** There is no CommonJS build, and `require()` is not supported. From CommonJS, use
  `await import("@br-toolkit/cep-lookup")` inside an async function.
- **Network access** to the services you use.

## Usage

```ts
import { getAddress } from "@br-toolkit/cep-lookup";

const address = await getAddress("01001-000");
```

`address` contains:

```json
{
  "cep": "01001000",
  "street": "Praça da Sé",
  "neighborhood": "Sé",
  "city": "São Paulo",
  "uf": "SP",
  "state": "São Paulo",
  "provider": "viacep",
  "ibgeCode": "3550308",
  "ddd": "11"
}
```

`ibgeCode` and `ddd` are optional, because ApiCEP does not provide them. A field the service leaves out, such as the street
of a CEP that covers a whole city, is an empty string.

## Options

```ts
await getAddress("01001-000", { strategy: "race", timeout: 2000, cache: true });
```

| Option      | Default                             | What it does                                                                                         |
| ----------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `providers` | `["viacep", "brasilapi", "apicep"]` | Which services to use, in order                                                                      |
| `strategy`  | `"fallback"`                        | `"fallback"` tries one at a time. `"race"` asks all of them and uses the first successful answer     |
| `timeout`   | `5000`                              | Time limit for each request, in milliseconds                                                         |
| `cache`     | `false`                             | `true` keeps results in memory for one hour. Pass `{ ttl, store }` to change that (`ttl` in seconds) |

With `"fallback"`, a service that answers "not found" ends the lookup. Only failures, such as a timeout, move on to the
next one.

To use your own cache, such as Redis, pass a `store` with async `get(key)` and `set(key, value, ttl)` methods.

## Errors

`getAddress` rejects with one of these errors:

| Error              | `code`                                                | When                                                           |
| ------------------ | ----------------------------------------------------- | -------------------------------------------------------------- |
| `CepError`         | `INVALID_TYPE`, `INVALID_FORMAT` or `REPEATED_DIGITS` | The CEP is invalid, so no request was made                     |
| `CepNotFoundError` | `NOT_FOUND`                                           | The CEP was not found                                          |
| `CepProviderError` | `PROVIDER_ERROR`                                      | Every service failed. `failures` lists the reason for each one |

`CepError` comes from [`@br-toolkit/core`](https://github.com/mephenrique/br-toolkit/tree/main/packages/core), as
`cep.CepError`. The other two are exported by this package.

```ts
import { CepNotFoundError, getAddress } from "@br-toolkit/cep-lookup";

try {
  await getAddress("01001-000");
} catch (error) {
  if (error instanceof CepNotFoundError) {
    // Ask the user to check the CEP.
  } else {
    throw error;
  }
}
```

## Good to know

- Each lookup sends the CEP to third-party services, which have their own terms, limits and availability.
- Requests are limited per process to 10 per second for ViaCEP, 15 for BrasilAPI and 5 for ApiCEP. Extra requests wait.

## License

[MIT](https://github.com/mephenrique/br-toolkit/blob/main/LICENSE)
