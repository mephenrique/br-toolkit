export type ValidationSuccess = { readonly success: true; readonly error: null };

export type ValidationResult<E extends Error> =
  | ValidationSuccess
  | { readonly success: false; readonly error: E };

/** Shared success result; frozen because every caller receives the same object. */
const VALID: ValidationSuccess = Object.freeze({ success: true, error: null });

type ValidationErrorClass<C extends string, E extends Error> = new (
  code: C | "INVALID_TYPE",
  message?: string,
) => E;

function describeType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/**
 * Shared `validate()` policy: non-strings return `INVALID_TYPE` without coercion;
 * strings are passed to the module's `findErrorCode`, and a returned code becomes
 * an `ErrorClass` instance with the module's message. Error objects are built
 * only on failure, and exceptions thrown by `findErrorCode` (internal defects)
 * propagate unchanged.
 */
export function runValidation<C extends string, E extends Error>(
  value: unknown,
  label: string,
  ErrorClass: ValidationErrorClass<C, E>,
  findErrorCode: (value: string) => C | null,
  messages: Readonly<Record<C, string>>,
): ValidationResult<E> {
  if (typeof value !== "string") {
    return {
      success: false,
      error: new ErrorClass(
        "INVALID_TYPE",
        `Expected a string for ${label} validation, but received ${describeType(value)}.`,
      ),
    };
  }

  const code = findErrorCode(value);

  return code === null ? VALID : { success: false, error: new ErrorClass(code, messages[code]) };
}
