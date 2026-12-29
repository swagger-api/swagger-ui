import { fromJS } from "immutable"
import { definitions, findDefinition } from "core/plugins/oas3/spec-extensions/wrap-selectors"

describe("oas3 plugin - spec extensions - wrapSelectors", function(){

  describe("definitions", function(){
    it("should return definitions by default", function () {

      // Given
      const spec = fromJS({
        openapi: "3.0.4",
        components: {
          schemas: {
            a: {
              type: "string"
            },
            b: {
              type: "string"
            }
          }
        }
      })

      const system = {
        getSystem: () => system,
        specSelectors: {
          specJson: () => spec,
          isOAS3: () => true,
        }
      }

      // When
      let res = definitions(() => null, system)(fromJS({
        json: spec
      }))

      // Then
      expect(res.toJS()).toEqual({
        a: {
          type: "string"
        },
        b: {
          type: "string"
        }
      })
    })
    it("should return an empty Map when missing definitions", function () {

      // Given
      const spec = fromJS({
        openapi: "3.0.4"
      })

      const system = {
        getSystem: () => system,
        specSelectors: {
          specJson: () => spec,
          isOAS3: () => true,
        }
      }

      // When
      let res = definitions(() => null, system)(fromJS({
        json: spec
      }))

      // Then
      expect(res.toJS()).toEqual({})
    })
    it("should return an empty Map when given non-object definitions", function () {

      // Given
      const spec = fromJS({
        openapi: "3.0.4",
        components: {
          schemas: "..."
        }
      })

      const system = {
        getSystem: () => system,
        specSelectors: {
          specJson: () => spec,
          isOAS3: () => true,
        },
      }

      // When
      let res = definitions(() => null, system)(fromJS({
        json: spec
      }))

      // Then
      expect(res.toJS()).toEqual({})
    })
  })

  describe("findDefinition", function () {
    const makeSystem = (isOAS3, findSchema = () => null) => {
      const system = {
        getSystem: () => system,
        specSelectors: {
          findSchema,
          isOAS3: () => isOAS3,
        },
      }
      return system
    }

    it("should look up the schema by name in OpenAPI 3.x", () => {
      const schema = fromJS({ type: "object" })
      const oriSelector = jest.fn()
      const findSchema = jest.fn(() => schema)

      const res = findDefinition(oriSelector, makeSystem(true, findSchema))(
        fromJS({}),
        "Node"
      )

      expect(res).toBe(schema)
      expect(findSchema).toHaveBeenCalledWith("Node")
      expect(oriSelector).not.toHaveBeenCalled()
    })

    it("should pass only the name to the original selector in OpenAPI 2.0", () => {
      const schema = fromJS({ type: "object" })
      // the original selector is already bound to the state
      const oriSelector = jest.fn((name) => (name === "Node" ? schema : null))

      const res = findDefinition(oriSelector, makeSystem(false))(
        fromJS({}),
        "Node"
      )

      expect(res).toBe(schema)
      expect(oriSelector).toHaveBeenCalledWith("Node")
    })
  })
})
