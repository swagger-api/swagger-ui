import genericResolveStrategy from "swagger-client/es/resolver/strategies/generic"
import openApi2ResolveStrategy from "swagger-client/es/resolver/strategies/openapi-2"
import openApi30ResolveStrategy from "swagger-client/es/resolver/strategies/openapi-3-0"
import openApi31ApiDOMResolveStrategy from "swagger-client/es/resolver/strategies/openapi-3-1-apidom"
import openApi32ApiDOMResolveStrategy from "swagger-client/es/resolver/strategies/openapi-3-2-apidom"
import jsonSchema202012ApiDOMResolveStrategy from "swagger-client/es/resolver/strategies/json-schema-2020-12-apidom"
import { makeResolve } from "swagger-client/es/resolver"
import { execute, buildRequest } from "swagger-client/es/execute"
import Http, { makeHttp, serializeRes } from "swagger-client/es/http"
import { makeResolveSubtree } from "swagger-client/es/subtree-resolver"
import { opId } from "swagger-client/es/helpers"
import { loaded } from "./configs-wrap-actions"
import {
  encodeLosslessNumbers,
  decodeLosslessNumbers,
  losslessNumberReviver,
} from "core/utils/lossless-number"
import { textFieldsToStrings } from "core/utils/spec-text-fields"

// swagger-client flattens LosslessNumber instances, so they pass through it as
// marker strings. `numberReviver` makes swagger-client's own parsers (external
// documents) return marker strings for lossy literals too.

// text fields of external documents are converted here, like parseToJson does
// for the main document
const decodeSpec = (spec) => {
  const decoded = decodeLosslessNumbers(spec)

  // a changed result is a copy, so it is safe to edit
  return decoded === spec ? spec : textFieldsToStrings(decoded)
}

const decodeResult = (result) =>
  result && typeof result === "object" && "spec" in result
    ? { ...result, spec: decodeSpec(result.spec) }
    : result

// macros are user code: they get decoded values, and their result is encoded again
const withLosslessMacro = (macro) =>
  typeof macro === "function"
    ? (...args) => encodeLosslessNumbers(macro(...args.map(decodeLosslessNumbers)))
    : macro

// only wraps macros that are set, so absent ones don't override the defaults
const withLosslessMacros = (options = {}) => {
  const wrapped = { ...options }
  for (const name of ["modelPropertyMacro", "parameterMacro"]) {
    if (options[name]) wrapped[name] = withLosslessMacro(options[name])
  }
  return wrapped
}

// async: any error (e.g. while encoding) rejects, like makeResolve's own errors
const withLosslessNumbers = (resolveFn) => async (options = {}) => {
  const result = await resolveFn({
    ...withLosslessMacros(options),
    spec: encodeLosslessNumbers(options?.spec),
  })

  return decodeResult(result)
}

// `resolveSubtree` drops a top-level `mode` option, so strict mode is enforced
// by the strategy itself. The non-strict default merges `allOf`, which changes
// the meaning of a standalone JSON Schema (Core 10.2.1.1: valid against all
// subschemas). The OpenAPI strategies keep their defaults.
const strictJSONSchema202012ApiDOMResolveStrategy = {
  ...jsonSchema202012ApiDOMResolveStrategy,
  resolve: (options) =>
    jsonSchema202012ApiDOMResolveStrategy.resolve({
      ...options,
      mode: "strict",
    }),
}

export default function({ configs, getConfigs }) {
  return {
    fn: {
      fetch: makeHttp(Http, configs.preFetch, configs.postFetch),
      buildRequest,
      execute,
      resolve: withLosslessNumbers(makeResolve({
        numberReviver: losslessNumberReviver,
        strategies: [
          openApi31ApiDOMResolveStrategy,
          openApi30ResolveStrategy,
          openApi2ResolveStrategy,
          strictJSONSchema202012ApiDOMResolveStrategy,
          genericResolveStrategy,
        ],
      })),
      resolveSubtree: async (obj, path, options = {}) => {
        const freshConfigs = getConfigs()
        const defaultOptions = {
          modelPropertyMacro: withLosslessMacro(freshConfigs.modelPropertyMacro),
          parameterMacro: withLosslessMacro(freshConfigs.parameterMacro),
          requestInterceptor: freshConfigs.requestInterceptor,
          responseInterceptor: freshConfigs.responseInterceptor,
          numberReviver: losslessNumberReviver,
          strategies: [
            openApi32ApiDOMResolveStrategy,
            openApi31ApiDOMResolveStrategy,
            openApi30ResolveStrategy,
            openApi2ResolveStrategy,
            strictJSONSchema202012ApiDOMResolveStrategy,
            genericResolveStrategy,
          ],
        }

        const result = await makeResolveSubtree(defaultOptions)(
          encodeLosslessNumbers(obj),
          path,
          withLosslessMacros(options)
        )

        return decodeResult(result)
      },
      serializeRes,
      opId
    },
    statePlugins: {
      configs: {
        wrapActions: {
          loaded,
        }
      }
    },
  }
}
