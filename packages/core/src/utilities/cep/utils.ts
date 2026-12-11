import type { CepErrorCode } from "./types";
import { CEP_FORMATTED_PATTERN, CEP_RAW_PATTERN } from "./constants";

export class CepError extends Error {
  constructor(
    readonly code: CepErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "CepError";
  }
}

/** Error codes `findErrorCode` can return; `INVALID_TYPE` is handled before it runs. */
export type CepRuleErrorCode = Exclude<CepErrorCode, "INVALID_TYPE">;

export const CEP_ERROR_MESSAGES: Readonly<Record<CepRuleErrorCode, string>> = {
  INVALID_FORMAT: "Only 8 digits or #####-### format are accepted.",
  REPEATED_DIGITS: "CEP cannot consist of a single repeated digit.",
};

/**
 * Core validator — returns the first failing rule's code, or `null` if valid.
 * Never throws for invalid input and never constructs an Error or result object.
 * Used internally by cep.isValid() and cep.validate().
 */
export function findErrorCode(value: string): CepRuleErrorCode | null {
  if (!CEP_RAW_PATTERN.test(value) && !CEP_FORMATTED_PATTERN.test(value)) {
    return "INVALID_FORMAT";
  }

  if (/^(\d)\1{7}$/.test(value.replace(/\D/g, ""))) {
    return "REPEATED_DIGITS";
  }

  return null;
}
