import { ArdoLink, type ArdoMetaFunction } from "ardo/runtime";
import { PresetPicker } from "../PresetPicker";
import { ReferenceDemo } from "../ReferenceDemo";

import mark from "../mark.png?no-inline";

const title = "Oxlint Config Setup · Type-aware presets for TypeScript";
const description = "Choose a curated Oxlint preset, try a cross-package promise check, and set up file-specific exceptions with a TypeScript factory.";
const pageUrl = "https://sebastian-software.github.io/oxlint-config-setup/";

export const meta: ArdoMetaFunction = () => [
  { title },
  { name: "description", content: description },
  { tagName: "link", rel: "canonical", href: pageUrl },
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: pageUrl },
  { property: "og:image", content: new URL(mark, pageUrl).href },
  { name: "twitter:card", content: "summary" },
];

export default function Home() {
  return <div className="home">
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy"><p className="eyebrow"><span aria-hidden="true" /> TypeScript lint presets</p>
        <h1 id="hero-title">Catch a dropped promise<span className="accent"> across packages.</span></h1>
        <p className="intro">Give your team a shared Oxlint config. Start with a preset, check types with the Rust-powered tsrs backend, and scope exceptions to the files that need them.</p>
        <div className="hero-actions"><a className="primary" href="#presets">Explore the presets <span aria-hidden="true">↓</span></a>
          <ArdoLink className="text-link" to="/guide/setup">Read the setup guide <span aria-hidden="true">↗</span></ArdoLink></div>
      </div>
      <ReferenceDemo />
    </section>
    <PresetPicker />
    <section className="proof wrap" aria-labelledby="proof-title">
      <div><p className="eyebrow"><span aria-hidden="true" /> Project references</p><h2 id="proof-title">One call site.<br />Two return types.</h2></div>
      <div><p>We installed the packed presets in a two-package monorepo. Changing the producer’s return type and rebuilding its declarations removed exactly one promise finding from the unchanged caller.</p>
        <ArdoLink className="text-link" to="/guide/project-references">See the test and its limits <span aria-hidden="true">↗</span></ArdoLink></div>
    </section>
  </div>;
}
