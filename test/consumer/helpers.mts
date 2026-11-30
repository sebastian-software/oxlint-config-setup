import { addRule, configureRule, createConfig, disableRule, setRuleSeverity } from "oxlint-config-setup";

const config = createConfig();
const promise = "typescript/no-floating-promises";
configureRule(config, promise, [{ ignoreVoid: false }]);
setRuleSeverity(config, promise, "warn");
disableRule(config, "typescript/no-explicit-any", { scope: "tests" });
addRule(config, "typescript/no-explicit-any", "error", { files: ["**/*.tsx"] });

export default config;
