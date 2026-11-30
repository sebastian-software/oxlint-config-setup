import { defineArdoConfig } from "ardo/config";

export default defineArdoConfig({
  title: "Oxlint Config Setup",
  description: "Curated Oxlint presets for TypeScript, with typed rules across package boundaries and file-level exceptions.",
  lang: "en-US",
  siteUrl: "https://sebastian-software.github.io",
  base: "/oxlint-config-setup/",
  linkCheck: { enabled: true, checkAnchors: true, level: "error" },
});
