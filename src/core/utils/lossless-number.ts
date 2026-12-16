/**
 * @prettier
 */
// Exact representation of numbers a double cannot hold.
//
// A numeric literal from the spec stays a plain `number` unless converting it to a
// double changes its decimal value (e.g. `9999999999999.999999` -> `10000000000000`,
// `12345678901234567890` -> `12345678901234567000`) or its notation (a literal
// written without an exponent that `String()` writes with one, e.g.
// `0.0000000000000000001` -> `1e-19`). Only then it becomes a `LosslessNumber`,
// which keeps the source text.
import YAML from "js-yaml"

type RawJSONApi = {
  rawJSON?: (text: string) => unknown
}

const jsonApi = JSON as unknown as RawJSONApi

const DECIMAL_LITERAL_RE = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i

type Canonical = { neg: boolean; digits: string; exp: number }

/**
 * Canonical form of a decimal literal: value = (neg ? -1 : 1) * 0.digits * 10^exp.
 * Returns null for anything that is not a plain decimal literal.
 */
export const canonicalDecimal = (text: string): Canonical | null => {
  const match = String(text).match(/^([-+]?)(\d*)\.?(\d*)(?:e([-+]?\d+))?$/i)
  if (!match || (match[2] === "" && match[3] === "")) return null

  const [, sign, int, frac, exp = "0"] = match
  const all = int + frac
  const trimmedLeading = all.replace(/^0+/, "")
  const digits = trimmedLeading.replace(/0+$/, "")
  if (digits === "") return { neg: false, digits: "", exp: 0 }

  const leadingZeros = all.length - trimmedLeading.length

  return {
    neg: sign === "-",
    digits,
    exp: Number(exp) + int.length - leadingZeros,
  }
}

const sameDecimal = (a: Canonical, b: Canonical) =>
  a.neg === b.neg && a.digits === b.digits && a.exp === b.exp

const EXPONENT_RE = /e/i

/**
 * True when `Number(text)` does not represent the same decimal value as `text`,
 * or when `text` has no exponent but `String(Number(text))` would add one
 * (notation as written).
 */
export const isLossy = (
  text: string,
  value: number = Number(text)
): boolean => {
  if (!Number.isFinite(value) || !DECIMAL_LITERAL_RE.test(text)) return false
  if (!EXPONENT_RE.test(text) && EXPONENT_RE.test(String(value))) return true

  const source = canonicalDecimal(text)
  const parsed = canonicalDecimal(String(value))

  return !!source && !!parsed && !sameDecimal(source, parsed)
}

export class LosslessNumber {
  readonly raw: string

  constructor(raw: string) {
    this.raw = raw
    Object.freeze(this)
  }

  toString(): string {
    return this.raw
  }

  // No custom valueOf(): Immutable's is() would compare it first and treat
  // 9999999999999.999999 as equal to 10000000000000. Operators use
  // Symbol.toPrimitive instead: `"" + n` and template literals give the source
  // text; `<`, `>` and arithmetic get the (approximate) number.
  [Symbol.toPrimitive](hint: string): string | number {
    return hint === "number" ? Number(this.raw) : this.raw
  }

  toJSON(): unknown {
    return typeof jsonApi.rawJSON === "function"
      ? jsonApi.rawJSON(this.raw)
      : Number(this.raw)
  }

  // Immutable.js value-object protocol: equal literals are equal values.
  equals(other: unknown): boolean {
    if (!(other instanceof LosslessNumber)) return false

    const a = canonicalDecimal(this.raw)
    const b = canonicalDecimal(other.raw)

    return !!a && !!b && sameDecimal(a, b)
  }

  hashCode(): number {
    const c = canonicalDecimal(this.raw)
    const key = c ? `${c.neg ? "-" : ""}${c.digits}e${c.exp}` : this.raw
    let hash = 0

    for (let i = 0; i < key.length; i++) {
      hash = (Math.imul(31, hash) + key.charCodeAt(i)) | 0
    }

    return hash
  }
}

export const isLosslessNumber = (value: unknown): value is LosslessNumber =>
  value instanceof LosslessNumber

/** number, or a number kept as source text */
export const isNumeric = (value: unknown): value is number | LosslessNumber =>
  (typeof value === "number" && !Number.isNaN(value)) || isLosslessNumber(value)

export const fromNumberText = (
  text: string,
  value: number = Number(text)
): number | LosslessNumber =>
  isLossy(text, value) ? new LosslessNumber(text) : value

/** Text for display: source text for LosslessNumber, String() otherwise. */
export const numericToString = (value: unknown): string =>
  isLosslessNumber(value) ? value.raw : String(value)

export const isIntegerNumeric = (value: unknown): boolean => {
  if (typeof value === "number") return Number.isInteger(value)
  if (!isLosslessNumber(value)) return false

  const c = canonicalDecimal(value.raw)

  return !!c && c.digits.length <= c.exp
}

/**
 * Exact `numerator/denominator` of a decimal value, e.g. 0.000001 -> 1/1000000.
 * Returns null for integers.
 */
export const toDecimalFraction = (
  value: number | LosslessNumber
): { numerator: string; denominator: string } | null => {
  const c = canonicalDecimal(numericToString(value))
  if (!c || c.digits.length <= c.exp) return null

  const places = c.digits.length - c.exp

  return {
    numerator: `${c.neg ? "-" : ""}${c.digits}`,
    denominator: `1${"0".repeat(places)}`,
  }
}

/**
 * Exact comparison of two numeric values (number, LosslessNumber or numeric string).
 * Returns -1, 0 or 1, or NaN if either side is not a decimal number.
 */
export const compareNumeric = (a: unknown, b: unknown): number => {
  const ca = canonicalDecimal(String(numericToString(a)).trim())
  const cb = canonicalDecimal(String(numericToString(b)).trim())
  if (!ca || !cb) return NaN

  const signA = ca.digits === "" ? 0 : ca.neg ? -1 : 1
  const signB = cb.digits === "" ? 0 : cb.neg ? -1 : 1
  if (signA !== signB) return signA < signB ? -1 : 1
  if (signA === 0) return 0

  let magnitude: number

  if (ca.exp !== cb.exp) {
    magnitude = ca.exp < cb.exp ? -1 : 1
  } else {
    const len = Math.max(ca.digits.length, cb.digits.length)
    const da = ca.digits.padEnd(len, "0")
    const db = cb.digits.padEnd(len, "0")
    magnitude = da === db ? 0 : da < db ? -1 : 1
  }

  return magnitude * signA
}

// value = int / 10^scale, exact
type Scaled = { int: bigint; scale: number }

const toScaled = (value: number | LosslessNumber): Scaled | null => {
  const c = canonicalDecimal(numericToString(value))
  if (!c) return null
  if (c.digits === "") return { int: 0n, scale: 0 }

  const scale = Math.max(0, c.digits.length - c.exp)
  const int = BigInt(
    c.digits + "0".repeat(Math.max(0, c.exp - c.digits.length))
  )

  return { int: c.neg ? -int : int, scale }
}

const rescale = (a: Scaled, scale: number): bigint =>
  a.int * 10n ** BigInt(scale - a.scale)

const fromScaled = ({ int, scale }: Scaled): number | LosslessNumber => {
  const neg = int < 0n
  let digits = (neg ? -int : int).toString()

  if (scale > 0) {
    digits = digits.padStart(scale + 1, "0")
    digits = `${digits.slice(0, -scale)}.${digits.slice(-scale)}`.replace(
      /\.?0+$/,
      ""
    )
  }

  return fromNumberText(`${neg ? "-" : ""}${digits}`)
}

/**
 * The value one unit in the last written decimal place away from `value`
 * (`direction` 1 = up, -1 = down), e.g. 9.990 -> 9.991, 10 -> 11.
 * Used for exclusive limits in sample generation.
 */
export const stepNumeric = (
  value: number | LosslessNumber,
  direction: 1 | -1
): number | LosslessNumber => {
  const scaled = toScaled(value)
  if (!scaled) return value

  return fromScaled({
    int: scaled.int + BigInt(direction),
    scale: scaled.scale,
  })
}

/** Smallest multiple of `multipleOf` that is >= `value`, computed exactly. */
export const alignToMultipleOf = (
  value: number | LosslessNumber,
  multipleOf: number | LosslessNumber
): number | LosslessNumber => {
  const v = toScaled(value)
  const m = toScaled(multipleOf)
  if (!v || !m || m.int <= 0n) return value

  const scale = Math.max(v.scale, m.scale)
  const vi = rescale(v, scale)
  const mi = rescale(m, scale)
  let rem = vi % mi
  if (rem === 0n) return value
  if (rem < 0n) rem += mi

  return fromScaled({ int: vi - rem + mi, scale })
}

/** JSON.stringify that writes LosslessNumber exactly (via toJSON + JSON.rawJSON). */
export const stringifyJSON = (
  value: unknown,
  replacer?: (this: unknown, key: string, value: unknown) => unknown,
  space?: string | number
): string => JSON.stringify(value, replacer as never, space)

/** JSON.parse that keeps numbers a double cannot hold as LosslessNumber. */
export const parseJSON = (text: string): unknown =>
  JSON.parse(
    text,
    function reviver(_key, value, context?: { source?: string }) {
      if (typeof value === "number" && context && context.source) {
        return fromNumberText(context.source, value)
      }

      return value
    }
  )

/**
 * Deep copy with every LosslessNumber replaced by its source text, for
 * serializers that only understand primitives (e.g. the `xml` package).
 */
export const losslessNumbersToText = (value: unknown): unknown => {
  if (isLosslessNumber(value)) return value.raw
  if (Array.isArray(value)) return value.map(losslessNumbersToText)

  if (value !== null && typeof value === "object") {
    const proto = Object.getPrototypeOf(value)
    if (proto !== Object.prototype && proto !== null) return value

    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, losslessNumbersToText(v)])
    )
  }

  return value
}

// --- js-yaml: JSON_SCHEMA with int/float types that keep lossy literals ---

const { types } = YAML

const representWith =
  (base: { represent: unknown; defaultStyle?: string }) =>
  (object: unknown, style?: string): string => {
    const { represent } = base
    if (typeof represent === "function") return represent(object, style)

    const styles = represent as Record<string, (o: unknown) => string>

    return styles[style || base.defaultStyle || "decimal"](object)
  }

const LosslessIntType = new YAML.Type("tag:yaml.org,2002:int", {
  kind: "scalar",
  resolve: types.int.resolve,
  construct: (data: string) => {
    const value = types.int.construct(data)

    return typeof value === "number" ? fromNumberText(data, value) : value
  },
  predicate: types.int.predicate,
  represent: representWith(types.int),
  defaultStyle: types.int.defaultStyle,
})

const LosslessFloatType = new YAML.Type("tag:yaml.org,2002:float", {
  kind: "scalar",
  resolve: types.float.resolve,
  construct: (data: string) => {
    const value = types.float.construct(data)

    return typeof value === "number" ? fromNumberText(data, value) : value
  },
  predicate: (object: unknown) =>
    isLosslessNumber(object) || types.float.predicate(object),
  represent: (object: unknown, style?: string) =>
    isLosslessNumber(object)
      ? object.raw
      : representWith(types.float)(object, style),
  defaultStyle: types.float.defaultStyle,
})

/** Same resolution rules as js-yaml's JSON_SCHEMA, plus LosslessNumber support. */
export const LOSSLESS_JSON_SCHEMA = YAML.FAILSAFE_SCHEMA.extend({
  implicit: [types.null, types.bool, LosslessIntType, LosslessFloatType],
})

/** js-yaml DEFAULT_SCHEMA that can also dump LosslessNumber (for YAML examples). */
export const LOSSLESS_DUMP_SCHEMA = YAML.DEFAULT_SCHEMA.extend({
  implicit: [LosslessFloatType],
})

// --- passing values through swagger-client ---
//
// swagger-client (specmap for 2.0/3.0, ApiDOM for 3.1/3.2) flattens class
// instances into plain objects, but keeps strings untouched. LosslessNumber is
// therefore encoded as a marker string before resolving and decoded afterwards.

const MARKER = "\u0000LosslessNumber:"

// Spec objects handed to swagger-client are structurally shared between calls
// (memoized `specJS()` plus `assocPath`), so results are cached per node:
// unchanged subtrees cost O(1), and subtrees without LosslessNumber are
// returned as-is.
const encodeCache = new WeakMap<object, unknown>()

const encodeNode = (value: unknown, inProgress: WeakSet<object>): unknown => {
  if (isLosslessNumber(value)) return `${MARKER}${value.raw}`
  if (value === null || typeof value !== "object") return value
  if (encodeCache.has(value)) return encodeCache.get(value)
  if (inProgress.has(value)) return value // cycle: specs from swagger-ui are trees

  const isArray = Array.isArray(value)
  const proto = Object.getPrototypeOf(value)
  if (!isArray && proto !== Object.prototype && proto !== null) return value

  inProgress.add(value)
  let changed = false
  const out: Record<string, unknown> | unknown[] = isArray ? [] : {}

  Object.keys(value).forEach((key) => {
    const item = (value as Record<string, unknown>)[key]
    const encoded = encodeNode(item, inProgress)
    if (encoded !== item) changed = true
    ;(out as Record<string, unknown>)[key] = encoded
  })

  inProgress.delete(value)
  const result = changed ? out : value
  encodeCache.set(value, result)

  return result
}

/**
 * Number reviver for swagger-client's own parsers (external documents): lossy
 * literals come back as marker strings and are decoded with the rest.
 */
export const losslessNumberReviver = (
  text: string,
  value: number
): number | string => (isLossy(text, value) ? `${MARKER}${text}` : value)

/** Returns `value` itself when it contains no LosslessNumber. */
export const encodeLosslessNumbers = <T>(value: T): T =>
  encodeNode(value, new WeakSet()) as T

const isMarker = (value: unknown): value is string =>
  typeof value === "string" && value.startsWith(MARKER)

type Container = Record<string, unknown> | unknown[]

const isPlainContainer = (value: unknown): value is Container => {
  if (value === null || typeof value !== "object") return false
  if (Array.isArray(value)) return true

  const proto = Object.getPrototypeOf(value)

  return proto === Object.prototype || proto === null
}

const containsMarker = (value: unknown): boolean => {
  const seen = new WeakSet<object>()
  const stack: unknown[] = [value]

  while (stack.length > 0) {
    const node = stack.pop()
    if (isMarker(node)) return true
    if (!isPlainContainer(node) || seen.has(node)) continue

    seen.add(node)
    Object.keys(node).forEach((key) =>
      stack.push((node as Record<string, unknown>)[key])
    )
  }

  return false
}

/**
 * Returns `value` with marker strings turned back into LosslessNumber.
 *
 * Never changes its input: swagger-client results can share objects with the
 * spec it was given (`resolveSubtree` returns parts of it as they are), and that
 * spec is the encode cache's output. Containers are copied when the value holds
 * any marker; shared and circular references (`useCircularStructures`) keep
 * their shape. A value without markers is returned as it is.
 */
export const decodeLosslessNumbers = <T>(value: T): T => {
  if (!containsMarker(value)) return value

  const copies = new Map<object, unknown>()
  const copy = (node: unknown): unknown => {
    if (isMarker(node)) return new LosslessNumber(node.slice(MARKER.length))
    if (!isPlainContainer(node)) return node
    if (copies.has(node)) return copies.get(node)

    const out: Record<string, unknown> = Array.isArray(node)
      ? ([] as unknown as Record<string, unknown>)
      : Object.create(Object.getPrototypeOf(node))
    copies.set(node, out)

    Object.keys(node).forEach((key) => {
      out[key] = copy((node as Record<string, unknown>)[key])
    })

    return out
  }

  return copy(value) as T
}
