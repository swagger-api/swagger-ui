// The bundles are browser code, so each one is only loaded when first accessed.
// Node servers that just need `getAbsoluteFSPath()` never evaluate them.
function defineLazyExport(name, load) {
  let loaded = false
  let value

  Object.defineProperty(module.exports, name, {
    enumerable: true,
    configurable: true,
    get() {
      if (!loaded) {
        loaded = true
        try {
          value = load()
        } catch(e) {
          // swallow the error if there's a problem loading the assets.
          // allows this module to support providing the assets for browserish contexts,
          // without exploding in a Node context.
          //
          // see https://github.com/swagger-api/swagger-ui/issues/3291#issuecomment-311195388
          // for more information.
        }
      }
      return value
    },
    set(newValue) {
      loaded = true
      value = newValue
    },
  })
}

// The plain assignments let Node.js detect these names for ESM named imports.
module.exports.SwaggerUIBundle = undefined
module.exports.SwaggerUIStandalonePreset = undefined
defineLazyExport("SwaggerUIBundle", () => require("./swagger-ui-bundle.js"))
defineLazyExport("SwaggerUIStandalonePreset", () => require("./swagger-ui-standalone-preset.js"))

// `absolutePath` and `getAbsoluteFSPath` are both here because at one point,
// we documented having one and actually implemented the other.
// They were both retained so we don't break anyone's code.
module.exports.absolutePath = require("./absolute-path.js")
module.exports.getAbsoluteFSPath = require("./absolute-path.js")
