import type { CepError } from "./utils";

export type CepErrorCode = "INVALID_FORMAT" | "REPEATED_DIGITS" | "INVALID_TYPE";

declare const cepBrand: unique symbol;

/**
 * A string accepted by `cep.isValid()`: exactly 8 ASCII digits or the `#####-###`
 * mask, not a single repeated digit.
 *
 * It is the original string, unchanged: it may be masked or unmasked, so it is
 * not a normalized value. It does not prove that the CEP is assigned or that an
 * address exists. The brand exists only in the type system.
 */
export type Cep = string & { readonly [cepBrand]: true };

export type CepFormatOptions = {
  pad?: boolean;
};

export type CepValidationResult =
  | { readonly success: true; readonly error: null }
  | { readonly success: false; readonly error: CepError };
