const BUNDLE = "../../../swagger-ui-dist-package/swagger-ui-bundle.js"
const PRESET = "../../../swagger-ui-dist-package/swagger-ui-standalone-preset.js"

// the real bundles only exist in the published package, so they are virtual mocks
const loadIndex = (bundleFactory, presetFactory) => {
  let index
  jest.isolateModules(() => {
    jest.doMock(BUNDLE, bundleFactory, { virtual: true })
    jest.doMock(PRESET, presetFactory, { virtual: true })
    index = require("../../../swagger-ui-dist-package/index.js")
  })
  return index
}

describe("swagger-ui-dist", function(){
  describe("index", function(){
    beforeEach(() => jest.resetModules())

    it("loads each browser bundle only when it is first accessed", function(){
      const bundle = jest.fn(() => ({ name: "bundle" }))
      const preset = jest.fn(() => ({ name: "preset" }))
      const index = loadIndex(bundle, preset)

      index.getAbsoluteFSPath()
      expect(bundle).not.toHaveBeenCalled()
      expect(preset).not.toHaveBeenCalled()

      expect(index.SwaggerUIBundle).toEqual({ name: "bundle" })
      expect(index.SwaggerUIBundle).toBe(index.SwaggerUIBundle)
      expect(bundle).toHaveBeenCalledTimes(1)
      expect(preset).not.toHaveBeenCalled()

      expect(index.SwaggerUIStandalonePreset).toEqual({ name: "preset" })
      expect(Object.keys(index)).toEqual(expect.arrayContaining(["SwaggerUIBundle", "SwaggerUIStandalonePreset"]))
    })

    it("exposes undefined when a bundle fails to load", function(){
      const broken = () => { throw new Error("no window") }
      const index = loadIndex(broken, broken)

      expect(index.SwaggerUIBundle).toBeUndefined()
      expect(index.SwaggerUIStandalonePreset).toBeUndefined()
    })
  })
})
