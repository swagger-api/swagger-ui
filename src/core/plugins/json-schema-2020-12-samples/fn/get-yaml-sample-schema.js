/**
 * @prettier
 */
import YAML from "js-yaml"
import {
  LOSSLESS_DUMP_SCHEMA,
  LOSSLESS_JSON_SCHEMA,
} from "core/utils/lossless-number"

const makeGetYamlSampleSchema =
  (getSystem) => (schema, config, contentType, exampleOverride) => {
    const { fn } = getSystem()
    const jsonExample = fn.jsonSchema202012.getJsonSampleSchema(
      schema,
      config,
      contentType,
      exampleOverride
    )
    let yamlString
    try {
      yamlString = YAML.dump(
        YAML.load(jsonExample, { schema: LOSSLESS_JSON_SCHEMA }),
        {
          lineWidth: -1, // don't generate line folds
          schema: LOSSLESS_DUMP_SCHEMA,
        }
      )
      if (yamlString[yamlString.length - 1] === "\n") {
        yamlString = yamlString.slice(0, yamlString.length - 1)
      }
    } catch (e) {
      console.error(e)
      return "error: could not generate yaml example"
    }
    return yamlString.replace(/\t/g, "  ")
  }

export default makeGetYamlSampleSchema
