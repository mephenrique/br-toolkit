import type { CPF_MASK_MODES } from "./constants";
import type { CpfError } from "./utils";

export type CpfErrorCode =
  | "INVALID_FORMAT"
  | "REPEATED_DIGITS"
  | "INVALID_CHECKSUM"
  | "INVALID_TYPE";

export type CpfValidationResult =
  | { readonly success: true; readonly error: null }
  | { readonly success: false; readonly error: CpfError };

declare const cpfBrand: unique symbol;

/**
 * A string accepted by `cpf.isValid()` (or produced by `cpf.generate()`): exactly
 * 11 ASCII digits or the canonical `###.###.###-##` mask, not all identical, with
 * correct check digits.
 *
 * It is the original string, unchanged: it may be masked or unmasked, so it is
 * not a normalized value. It does not prove issuance, ownership, or Receita
 * Federal cadastral status. The brand exists only in the type system.
 */
export type Cpf = string & { readonly [cpfBrand]: true };

export interface CpfGenerateOptions {
  formatted?: boolean;
}

export type CpfMaskMode = (typeof CPF_MASK_MODES)[number];

export type CpfMaskOptions = {
  char?: string;
  mode?: CpfMaskMode;
};
