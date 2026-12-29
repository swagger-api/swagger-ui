/**
 * @prettier
 */
import { number as randomNumber } from "../core/random"
import formatAPI from "../api/formatAPI"
import {
  alignToMultipleOf,
  compareNumeric,
  isLosslessNumber,
  isNumeric,
  stepNumeric,
} from "core/utils/lossless-number"

const generateFormat = (schema) => {
  const { format } = schema

  const formatGenerator = formatAPI(format)
  if (typeof formatGenerator === "function") {
    return formatGenerator(schema)
  }

  return randomNumber()
}

// exact variant, used when any limit is a LosslessNumber
const applyExactNumberConstraints = (number, constraints) => {
  const { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf } =
    constraints
  const pick = (a, b, wantMax) => {
    if (a === null) return b

    const cmp = compareNumeric(a, b)

    return (wantMax ? cmp >= 0 : cmp <= 0) ? a : b
  }

  let minValue = isNumeric(minimum) ? minimum : null
  let maxValue = isNumeric(maximum) ? maximum : null

  if (isNumeric(exclusiveMinimum)) {
    minValue = pick(minValue, stepNumeric(exclusiveMinimum, 1), true)
  }
  if (isNumeric(exclusiveMaximum)) {
    maxValue = pick(maxValue, stepNumeric(exclusiveMaximum, -1), false)
  }

  let constrained =
    minValue !== null &&
    maxValue !== null &&
    compareNumeric(minValue, maxValue) > 0
      ? number
      : (minValue ?? maxValue ?? number)

  if (isNumeric(multipleOf) && compareNumeric(multipleOf, 0) > 0) {
    constrained = alignToMultipleOf(constrained, multipleOf)
  }

  return constrained
}

export const applyNumberConstraints = (number, constraints = {}) => {
  const { minimum, maximum, exclusiveMinimum, exclusiveMaximum } = constraints
  const { multipleOf } = constraints

  if (
    [minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf].some(
      isLosslessNumber
    )
  ) {
    return applyExactNumberConstraints(number, constraints)
  }

  const epsilon = Number.isInteger(number) ? 1 : Number.EPSILON
  let minValue = typeof minimum === "number" ? minimum : null
  let maxValue = typeof maximum === "number" ? maximum : null
  let constrainedNumber = number

  if (typeof exclusiveMinimum === "number") {
    minValue =
      minValue !== null
        ? Math.max(minValue, exclusiveMinimum + epsilon)
        : exclusiveMinimum + epsilon
  }
  if (typeof exclusiveMaximum === "number") {
    maxValue =
      maxValue !== null
        ? Math.min(maxValue, exclusiveMaximum - epsilon)
        : exclusiveMaximum - epsilon
  }
  constrainedNumber =
    (minValue > maxValue && number) || minValue || maxValue || constrainedNumber

  if (typeof multipleOf === "number" && multipleOf > 0) {
    const remainder = constrainedNumber % multipleOf
    constrainedNumber =
      remainder === 0
        ? constrainedNumber
        : constrainedNumber + multipleOf - remainder
  }

  return constrainedNumber
}

const numberType = (schema) => {
  const { format } = schema
  let generatedNumber

  if (typeof format === "string") {
    generatedNumber = generateFormat(schema)
  } else {
    generatedNumber = randomNumber()
  }

  return applyNumberConstraints(generatedNumber, schema)
}

export default numberType
