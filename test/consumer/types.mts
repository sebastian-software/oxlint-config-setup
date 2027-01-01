import { addRule, configureRule, createConfig, disableRule } from "oxlint-config-setup";
import type { OxlintConfig } from "oxlint";

export const config: OxlintConfig = createConfig({
  preset: "strict",
  ai: true,
  scopes: [{ id: "server", use: "node", files: ["**/*.cjs"], ai: false },
    { id: "ui", use: "react", files: ["src/**/*.tsx"] }],
  customize({ root, scope }) {
    root.severity("typescript/no-unsafe-type-assertion", "warn");
    scope("server").set("node/no-exports-assign", "warn");
    root.set("typescript/ban-ts-comment", ["error", { minimumDescriptionLength: 5 }]);
    // @ts-expect-error The description length must be a number.
    root.set("typescript/ban-ts-comment", ["error", { minimumDescriptionLength: "five" }]);
    root.set("typescript/no-floating-promises", ["error", { ignoreIIFE: true }]);
    // @ts-expect-error Oxlint expects a boolean.
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: "yes" });
    // @ts-expect-error This rule has no options.
    root.set("eslint/no-debugger", ["error", { allow: true }]);
  },
});

configureRule(config, "typescript/ban-ts-comment", [{ minimumDescriptionLength: 4 }]);
configureRule(config, "react/exhaustive-deps", [{ additionalHooks: "^useProjectEffect$" }], { scope: "ui" });
// @ts-expect-error Oxlint does not support Meta's requireExplicitEffectDeps option.
configureRule(config, "react/exhaustive-deps", [{ requireExplicitEffectDeps: true }], { scope: "ui" });
// @ts-expect-error The native rules-of-hooks rule takes no options.
configureRule(config, "react/rules-of-hooks", [{ additionalHooks: "^useProjectEffect$" }], { scope: "ui" });
// @ts-expect-error The native Compiler lint takes no compiler configuration object.
configureRule(config, "react/immutability", [{ compilationMode: "annotation" }], { scope: "ui" });
addRule(config, "typescript/no-floating-promises", "warn", [{ ignoreVoid: false }], { files: ["**/*.ts"] });
// @ts-expect-error The rule's options require a boolean.
configureRule(config, "typescript/no-floating-promises", [{ ignoreVoid: "yes" }]);
// @ts-expect-error Debugger has no option positions.
addRule(config, "eslint/no-debugger", "error", [true]);
// @ts-expect-error A target selects either a scope or file globs.
disableRule(config, "typescript/no-explicit-any", { scope: "tests", files: ["*.ts"] });
