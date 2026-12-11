import type { CpfErrorCode, CpfMaskMode } from "./types";
import {
  CPF_FORMATTED_PATTERN,
  CPF_MASK_CHAR_FORBIDDEN_PATTERN,
  CPF_MASK_MODES,
  CPF_RAW_PATTERN,
} from "./constants";

export class CpfError extends Error {
  constructor(
    readonly code: CpfErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "CpfError";
  }
}

export function randomDigit(): number {
  return Math.floor(Math.random() * 10);
}

export function computeCheckDigit(digits: number[], weightStart: number): number {
  const sum = digits.reduce((acc, digit, index) => acc + digit * (weightStart - index), 0);
  const remainder = sum % 11;

  return remainder < 2 ? 0 : 11 - remainder;
}

/** Error codes `findErrorCode` can return; `INVALID_TYPE` is handled before it runs. */
export type CpfRuleErrorCode = Exclude<CpfErrorCode, "INVALID_TYPE">;

export const CPF_ERROR_MESSAGES: Readonly<Record<CpfRuleErrorCode, string>> = {
  INVALID_FORMAT: "Only 11 digits or ###.###.###-## format are accepted.",
  REPEATED_DIGITS: "CPF cannot contain all identical digits.",
  INVALID_CHECKSUM: "Invalid CPF check digits.",
};

/**
 * Core validator — returns the first failing rule's code, or `null` if valid.
 * Never throws for invalid input and never constructs an Error or result object.
 * Used internally by cpf.isValid() and cpf.validate().
 */
export function findErrorCode(value: string): CpfRuleErrorCode | null {
  if (!CPF_RAW_PATTERN.test(value) && !CPF_FORMATTED_PATTERN.test(value)) {
    return "INVALID_FORMAT";
  }

  const normalized = value.replace(/[^0-9]/g, "");

  if (/^(\d)\1{10}$/.test(normalized)) {
    return "REPEATED_DIGITS";
  }

  const digits = Array.from(normalized, Number);

  if (
    computeCheckDigit(digits.slice(0, 9), 10) !== digits[9] ||
    computeCheckDigit(digits.slice(0, 10), 11) !== digits[10]
  ) {
    return "INVALID_CHECKSUM";
  }

  return null;
}

function describeReceived(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  return value === null ? "null" : typeof value;
}

/**
 * Throws a TypeError unless `mode` is a known mask mode and `char` is exactly one
 * visible Unicode code point that is not a number, mark, or CPF separator.
 * Used internally by cpf.mask().
 */
export function assertMaskOptions(mode: unknown, char: unknown): asserts mode is CpfMaskMode {
  if (!CPF_MASK_MODES.includes(mode as CpfMaskMode)) {
    throw new TypeError(
      `Expected CPF mask mode to be one of ${CPF_MASK_MODES.map((s) => `"${s}"`).join(", ")}, but received ${describeReceived(mode)}`,
    );
  }

  if (
    typeof char !== "string" ||
    Array.from(char).length !== 1 ||
    CPF_MASK_CHAR_FORBIDDEN_PATTERN.test(char)
  ) {
    throw new TypeError(
      `Expected CPF mask char to be one visible Unicode code point other than a number, mark, or separator, but received ${describeReceived(char)}`,
    );
  }
}
