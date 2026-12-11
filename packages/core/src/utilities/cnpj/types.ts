import type { CnpjError } from "./utils";

export type CnpjErrorCode =
  | "REPEATED_DIGITS"
  | "INVALID_FORMAT"
  | "INVALID_CHECKSUM"
  | "INVALID_TYPE";

declare const cnpjBrand: unique symbol;

/**
 * A string accepted by `cnpj.isValid()` (or produced by `cnpj.generate()`):
 * 12 ASCII alphanumeric characters plus 2 check digits, raw or in the canonical
 * `##.###.###/####-##` mask, not all identical, with correct check digits.
 *
 * It is the original string, unchanged: it may be masked or unmasked, and letters
 * may be lowercase (validation uppercases them only internally), so it is not a
 * normalized value. It does not prove issuance or Receita Federal cadastral
 * status. The brand exists only in the type system.
 */
export type Cnpj = string & { readonly [cnpjBrand]: true };

export type CnpjFormatOptions = {
  pad?: boolean;
};

export type CnpjGenerateOptions = {
  formatted?: boolean;
  alphanumeric?: boolean;
};

export type CnpjValidationResult =
  | { readonly success: true; readonly error: null }
  | { readonly success: false; readonly error: CnpjError };
