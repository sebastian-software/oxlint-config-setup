import assert from "node:assert/strict";
import hooks from "eslint-plugin-react-hooks";

const compilerConfigOnly = new Set(["config", "gating"]);

// Keep schema constraints and defaults while excluding prose from the review diff.
function schemaContract(schema, definitions) {
  if (Array.isArray(schema)) return schema.map(item => schemaContract(item, definitions));
  if (!schema || typeof schema !== "object") return schema;
  if (schema.$ref) {
    const name = schema.$ref.split("/").at(-1);
    assert.ok(Object.hasOwn(definitions, name), "Unknown schema reference: " + schema.$ref);
    return schemaContract(definitions[name], definitions);
  }
  return Object.fromEntries(Object.keys(schema).sort()
    .filter(key => !["title", "description", "markdownDescription"].includes(key))
    .map(key => [key, schemaContract(schema[key], definitions)]));
}

export function reactReference(schema) {
  const { definitions } = schema;
  const rules = {};
  const contract = {};
  const upstream = hooks.configs.flat.recommended.rules;
  for (const id of Object.keys(upstream).sort()) {
    assert.ok(id.startsWith("react-hooks/"), "Review React plugin namespace: " + id);
    const name = id.slice("react-hooks/".length);
    const native = "react/" + name;
    const entry = definitions.DummyRuleMap.properties[native];
    const meta = hooks.rules[name].meta;
    const row = contract[id] = {
      recommended: upstream[id],
      eslintOptions: schemaContract(meta.schema, {}),
      eslintDefaultOptions: meta.defaultOptions ?? null,
      native: entry ? native : null,
    };
    if (compilerConfigOnly.has(name)) {
      assert.ok(!entry, "Oxlint added " + native + ". Review the exclusion and add a fixture.");
      continue;
    }
    assert.ok(entry, "Review missing Oxlint implementation for " + id);
    // A configured tuple needs a behavioral comparison before forwarding its options.
    assert.ok(["warn", "error", "off"].includes(upstream[id]), "Review explicit upstream options for " + id);
    if (entry.$ref === "#/definitions/RuleNoConfig") row.oxlintOptions = [];
    else {
      const tuple = entry.anyOf?.find(branch => branch.type === "array");
      assert.ok(tuple && tuple.items[0].$ref === "#/definitions/AllowWarnDeny" &&
        tuple.minItems === tuple.maxItems && tuple.items.length === tuple.maxItems, "Review native option tuple: " + native);
      row.oxlintOptions = schemaContract(tuple.items.slice(1), definitions);
    }
    rules[native] = upstream[id];
  }
  const nativeHookSettings = definitions.OxlintSettings.properties["react-hooks"];
  return { rules, contract: {
    nativeHookSettings: schemaContract(nativeHookSettings ?? null, definitions),
    rules: contract,
  } };
}
