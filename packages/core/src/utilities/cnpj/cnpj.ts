import { assertOptions } from "../../common/assert.ts";
import { formatProgressive } from "../../common/format.ts";
import { runValidation } from "../../common/validate.ts";
import { ALPHANUMERIC_CHARS, DIGIT_CHARS, CNPJ_LENGTH, CNPJ_RAW_PATTERN } from "./constants";
import { CNPJ_ERROR_MESSAGES, calcCheckDigits, CnpjError, findErrorCode } from "./utils";
import type { Cnpj, CnpjFormatOptions, CnpjGenerateOptions, CnpjValidationResult } from "./types";

function randomFrom(chars: string): string {
  return chars[Math.floor(Math.random() * chars.length)];
}

/**
 * Normalizes a CNPJ string by stripping all non-alphanumeric characters
 * and uppercasing. Does not validate.
 *
 * @param value - The CNPJ string to normalize.
 * @returns The normalized CNPJ string (alphanumeric only, uppercase).
 * @throws {TypeError} If the provided value is not a string.
 *
 * @example
 * ```TypeScript
 * normalize("73.450.392/0001-64"); // "73450392000164"
 * normalize("12.ABC.345/01DE-35"); // "12ABC34501DE35"
 * ```
 */
export function normalize(value: string): string {
  if (typeof value !== "string") {
    throw new TypeError(
      `Expected a string for CNPJ normalization, but received ${value === null ? "null" : typeof value}`,
    );
  }

  return value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

/**
 * Formats a CNPJ string into the standard mask (`XX.XXX.XXX/XXXX-XX`).
 * CNPJ value (invalid, badly formatted, or not) returns as is.
 *
 * @param value - CNPJ value in any form.
 * @param options - Optional formatting options. Set `pad` to `true` to
 *   left-pad with zeros up to 14 characters.
 * @returns The formatted CNPJ string or the original value if the length
 *   is not valid.
 *
 * @example
 * ```TypeScript
 * format("73450392000164"); // "73.450.392/0001-64"
 * format("73450", { pad: true }); // "00.000.000/0734-50"
 * format("12ABC34501DE35"); // "12.ABC.345/01DE-35"
 * ```
 */
export function format(value: string, options: CnpjFormatOptions = {}): string {
  if (typeof value !== "string") {
    throw new TypeError(
      `Expected a string for CNPJ format, but received ${value === null ? "null" : typeof value}`,
    );
  }

  assertOptions(options);

  const baseValue = options.pad ? value.padStart(CNPJ_LENGTH, "0") : value;

  if (!CNPJ_RAW_PATTERN.test(baseValue)) {
    return value;
  }

  return baseValue.replace(
    /^([A-Za-z0-9]{2})([A-Za-z0-9]{3})([A-Za-z0-9]{3})([A-Za-z0-9]{4})([0-9]{2})$/,
    "$1.$2.$3/$4-$5",
  );
}

/**
 * Displays an editable CNPJ field using the pattern `XX.XXX.XXX/XXXX-XX`.
 * Removes non-ASCII alphanumeric characters, uppercases letters, keeps the
 * first 12 base characters and then the first two ASCII check digits. Each
 * separator appears only when the following segment has a character. Empty
 * and partial strings are accepted. This is lossy UI behavior, not parsing or
 * validation: validate the original submitted value, not this output.
 *
 * @param value - The current input-field string.
 * @returns The progressively formatted display string.
 * @throws {TypeError} If the provided value is not a string.
 *
 * @example
 * ```TypeScript
 * formatAsYouType("12ABC34501DE"); // "12.ABC.345/01DE"
 * formatAsYouType("12ABC34501DE35"); // "12.ABC.345/01DE-35"
 * formatAsYouType("12.ABC.345/01DE-35"); // "12.ABC.345/01DE-35"
 * ```
 */
export function formatAsYouType(value: string): string {
  if (typeof value !== "string") {
    throw new TypeError(
      `Expected a string for CNPJ formatAsYouType, but received ${value === null ? "null" : typeof value}`,
    );
  }

  const normalized = normalize(value);
  const base = normalized.slice(0, 12);
  const checkDigits = normalized.slice(12).replace(/\D/g, "").slice(0, 2);

  return formatProgressive(`${base}${checkDigits}`, [2, 3, 3, 4, 2], [".", ".", "/", "-"]);
}

/**
 * Generates a random, structurally valid CNPJ with correct check digits.
 *
 * @param options - Optional generation options:
 *   - `alphanumeric`: If `true`, the first 12 base characters may include
 *     uppercase letters; positions 13–14 are always digits.
 *   - `formatted`: If `true`, returns CNPJ in `XX.XXX.XXX/XXXX-XX` format.
 * @returns A valid CNPJ string, typed as `Cnpj` because it always passes `isValid()`.
 *
 * @example
 * ```TypeScript
 * generate(); // "73450392000164"
 * generate({ formatted: true }); // "73.450.392/0001-64"
 * generate({ alphanumeric: true }); // "12ABC34501DE35"
 * ```
 */
export function generate(options: CnpjGenerateOptions = {}): Cnpj {
  assertOptions(options);

  const { formatted = false, alphanumeric = false } = options;
  const charset = alphanumeric ? ALPHANUMERIC_CHARS : DIGIT_CHARS;

  // Build the first 12 characters (may include letters if alphanumeric)
  const chars: string[] = Array.from({ length: 12 }, () => randomFrom(charset));

  // Guard: prevent all-same-character base
  if (chars.every((c) => c === chars[0])) {
    const firstChar = chars[0];
    let replacement = randomFrom(charset);

    while (replacement === firstChar) {
      replacement = randomFrom(charset);
    }

    chars[0] = replacement;
  }

  const base12 = chars.join("");
  const checkDigits = calcCheckDigits(base12);
  const result = base12 + checkDigits;

  // Valid by construction; the generate tests validate its output.
  return (formatted ? format(result) : result) as Cnpj;
}

/**
 * Checks whether `value` is a valid CNPJ without building an error object.
 * Accepts exactly the same inputs as `validate()`; use `validate()` when you need
 * the reason for a failure. Never throws.
 *
 * @param value - Value to check. Non-string values return `false`.
 * @returns `true` if valid; narrows `value` to the branded `Cnpj` string type.
 *
 * @example
 * ```TypeScript
 * isValid("12.ABC.345/01DE-35"); // true
 * isValid("12ABC34501DE99"); // false
 * isValid(123); // false
 * ```
 */
export function isValid(value: unknown): value is Cnpj {
  return typeof value === "string" && findErrorCode(value) === null;
}

/**
 * Validates CNPJ format, repeated digits, and checksum.
 * This does not prove issuance or check Receita Federal cadastral status.
 *
 * @param value - CNPJ value to validate.
 * @returns `{ success: true, error: null }` if valid; `{ success: false, error: CnpjError }` if invalid.
 * Non-string values return `INVALID_TYPE`. Unexpected internal exceptions are rethrown.
 *
 * @example
 * ```TypeScript
 * validate("73.450.392/0001-64"); // { success: true, error: null }
 * validate("12ABC34501DE99"); // { success: false, error: CnpjError (INVALID_CHECKSUM) }
 * validate("73$450392000164"); // { success: false, error: CnpjError (INVALID_FORMAT) }
 * ```
 */
export function validate(value: unknown): CnpjValidationResult {
  return runValidation(value, "CNPJ", CnpjError, findErrorCode, CNPJ_ERROR_MESSAGES);
}
