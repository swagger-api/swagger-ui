/**
 * @prettier
 */
import React from "react"
import { mount } from "enzyme"

import SwaggerUI from "../../../../flavors/swagger-ui-react/index.jsx"

// swagger-ui-react imports Swagger UI via the `#swagger-ui` subpath import of
// its published package manifest; resolve it to the sources instead
jest.mock("#swagger-ui", () => jest.requireActual("core"), { virtual: true })

// swagger-client/es is native ESM, which Jest does not transform
jest.mock("swagger-client/es/resolver/strategies/generic", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/generic")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-2", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/openapi-2")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-0", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/openapi-3-0")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-2-apidom", () =>
  jest.requireActual(
    "swagger-client/lib/resolver/strategies/openapi-3-2-apidom"
  )
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-1-apidom", () =>
  jest.requireActual(
    "swagger-client/lib/resolver/strategies/openapi-3-1-apidom"
  )
)
jest.mock(
  "swagger-client/es/resolver/strategies/json-schema-2020-12-apidom",
  () =>
    jest.requireActual(
      "swagger-client/lib/resolver/strategies/json-schema-2020-12-apidom"
    )
)
jest.mock("swagger-client/es/resolver", () =>
  jest.requireActual("swagger-client/lib/resolver")
)
jest.mock("swagger-client/es/execute", () =>
  jest.requireActual("swagger-client/lib/execute")
)
jest.mock("swagger-client/es/http", () =>
  jest.requireActual("swagger-client/lib/http")
)
jest.mock("swagger-client/es/subtree-resolver", () =>
  jest.requireActual("swagger-client/lib/subtree-resolver")
)
jest.mock("swagger-client/es/helpers", () =>
  jest.requireActual("swagger-client/lib/helpers")
)

const spec = {
  openapi: "3.0.4",
  info: { title: "Deep linking", version: "1.0.0" },
  paths: {
    "/pet/{petId}": {
      get: {
        tags: ["pet"],
        operationId: "getPetById",
        responses: { "200": { description: "OK" } },
      },
    },
  },
}

/** Mounts <SwaggerUI /> and returns the system it created. */
const mountSwaggerUI = (props: Record<string, unknown> = {}) => {
  let system
  const captureSystem = (sys) => {
    system = sys
    return {}
  }
  const plugins = [...((props.plugins as unknown[]) ?? []), captureSystem]

  const wrapper = mount(
    <SwaggerUI spec={spec} deepLinking {...props} plugins={plugins} />
  )
  wrapper.update()

  return { system, wrapper }
}

describe("swagger-ui-react", () => {
  afterEach(() => {
    window.location.hash = ""
  })

  describe("deep linking", () => {
    it("should scroll to the tag referenced in the URL fragment", () => {
      window.location.hash = "#/pet"

      const { system, wrapper } = mountSwaggerUI()

      expect(wrapper.find("#operations-tag-pet").exists()).toBe(true)
      expect(system.layoutSelectors.isShown(["operations-tag", "pet"])).toBe(
        true
      )
      // the scroll target is cleared once the deep linking wrapper of
      // the tag has handed it over to the scroller
      expect(system.layoutSelectors.getScrollToKey()).toBeUndefined()
    })

    it("should wrap the operation components for deep linking", () => {
      const { system } = mountSwaggerUI()
      const components = system.getComponents()

      // the original component followed by the deep linking wrapper
      expect(components.operation).toHaveLength(2)
      expect(components.OperationTag).toHaveLength(2)
    })
  })

  describe("presets", () => {
    it("should apply the apis preset together with custom presets", () => {
      const CustomComponent = () => null
      const customPreset = () => [{ components: { CustomComponent } }]

      const { system } = mountSwaggerUI({
        presets: [SwaggerUI.presets.apis, customPreset],
      })

      expect(system.getComponent("CustomComponent")).toBe(CustomComponent)
      expect(system.getComponents().operation).toHaveLength(2)
    })
  })
})
