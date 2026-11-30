import { createConfig, disableRule } from "oxlint-config-setup";

const config = createConfig();
disableRule(config, "typescript/no-explicit-any", { scope: "tests" });

export default config;
