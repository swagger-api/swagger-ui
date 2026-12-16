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

// swagger-client flattens LosslessNumber instances, so they pass through it as
// marker strings. `numberReviver` makes swagger-client's own parsers (external
// documents) return marker strings for lossy literals too.
const decodeResult = (result) =>
  result && typeof result === "object" && "spec" in result
    ? { ...result, spec: decodeLosslessNumbers(result.spec) }
    : result

// async: any error (e.g. while encoding) rejects, like makeResolve's own errors
const withLosslessNumbers = (resolveFn) => async (options = {}) => {
  const result = await resolveFn({
    ...options,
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
          modelPropertyMacro: freshConfigs.modelPropertyMacro,
          parameterMacro: freshConfigs.parameterMacro,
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
          options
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
