import { useState } from "ardo/react";
import { activeRules, presets, type Preset } from "./presets";

const names = Object.keys(presets) as Preset[];

export function PresetPicker() {
  const [name, setName] = useState<Preset>("recommended");
  const { config, description } = presets[name];
  const rules = activeRules(name);
  return <section className="picker-section" id="presets" aria-labelledby="preset-title">
    <div className="wrap">
      <div className="section-lead"><h2 id="preset-title">Choose your preset.</h2>
        <p>The next release combines ESLint recommended with typescript-eslint. Both typed presets turn off formatter conflicts.</p></div>
      <div className="preset-switch" role="group" aria-label="Choose a preset">
        {names.map(key => <button key={key} type="button" aria-pressed={key === name} onClick={() => setName(key)}>
          {key}<span>{String(activeRules(key).length).padStart(2, "0")}</span>
        </button>)}
      </div>
      <div className="preset-detail" aria-live="polite">
        <div><p className="preset-meta">{rules.length} rules on TypeScript <span> / </span> {config.options.typeAware ? "Type-aware" : "Syntax only"}</p>
          <p className="preset-description">{description}</p>
          <details key={name}><summary>View included rules</summary>
            <ul>{rules.map(id => <li key={id}><code>{id}</code></li>)}</ul>
          </details>
        </div>
        <div className="config-example"><p>oxlint.config.mts</p><pre><code><b>import</b> {"{ createConfig }"} <b>from</b>{"\n"}  <em>"oxlint-config-setup"</em>;{"\n\n"}<b>export default</b> createConfig({"{"}{"\n"}  preset: <em>"{name}"</em>,{"\n"}{"}"});</code></pre></div>
      </div>
    </div>
  </section>;
}
