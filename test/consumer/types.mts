import { createConfig } from "oxlint-config-setup-v2";
import type { OxlintConfig } from "oxlint";

export const config: OxlintConfig = createConfig({
  preset: "strict",
  ai: true,
  scopes: [{ id: "server", use: "node", files: ["**/*.cjs"], ai: false }],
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
