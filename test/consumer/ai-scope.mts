import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  ai: true,
  scopes: [{ id: "adapter", files: ["**/adapter.ts"] }],
  customize({ root, scope }) {
    root.severity("typescript/no-unsafe-type-assertion", "error");
    scope("adapter").set("typescript/no-unsafe-type-assertion", "off");
  },
  overrides: [{ files: ["**/library.ts"], rules: { "typescript/no-unsafe-type-assertion": "warn" } }],
});
