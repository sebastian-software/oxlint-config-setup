import { createConfig } from "oxlint-config-setup-v2";
import type { OxlintConfig } from "oxlint";

export const config: OxlintConfig = createConfig({
  customize({ root }) {
    root.set("typescript/no-floating-promises", ["error", { ignoreIIFE: true }]);
    // @ts-expect-error Oxlint expects a boolean.
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: "yes" });
    // @ts-expect-error This rule has no options.
    root.set("eslint/no-debugger", ["error", { allow: true }]);
  },
});
