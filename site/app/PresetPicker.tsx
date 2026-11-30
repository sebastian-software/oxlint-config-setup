import { useState } from "ardo/react";
import { presets, type Preset } from "./presets";

const names = Object.keys(presets) as Preset[];

export function PresetPicker() {
  const [name, setName] = useState<Preset>("recommended");
  const { config, description } = presets[name];
  const rules = Object.keys(config.rules);
  return <section className="picker-section" id="presets" aria-labelledby="preset-title">
    <div className="wrap">
      <div className="section-lead"><h2 id="preset-title">Choose your preset.</h2>
        <p>Each typed level adds rules and keeps the settings you already use.</p></div>
      <div className="preset-switch" role="group" aria-label="Choose a preset">
        {names.map(key => <button key={key} type="button" aria-pressed={key === name} onClick={() => setName(key)}>
          {key}<span>{String(Object.keys(presets[key].config.rules).length).padStart(2, "0")}</span>
        </button>)}
      </div>
      <div className="preset-detail" aria-live="polite">
        <div><p className="preset-meta">{rules.length} rules <span> / </span> {config.options.typeAware ? "Type-aware" : "Syntax only"}</p>
          <p className="preset-description">{description}</p>
          <details key={name}><summary>View included rules</summary>
            <ul>{rules.map(id => <li key={id}><code>{id}</code></li>)}</ul>
          </details>
        </div>
        <div className="config-example"><p>oxlint.config.mts</p><pre><code><b>import</b> {"{ createConfig }"} <b>from</b>{"\n"}  <em>"oxlint-config-setup-v2"</em>;{"\n\n"}<b>export default</b> createConfig({"{"}{"\n"}  preset: <em>"{name}"</em>,{"\n"}{"}"});</code></pre></div>
      </div>
    </div>
  </section>;
}
