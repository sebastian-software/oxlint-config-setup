import { ArdoLink } from "ardo/runtime";
import { ArdoRoot } from "ardo/ui";
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import mark from "./mark.png?no-inline";
import "./site.css";

function Brand() {
  return <ArdoLink to="/" className="brand">
    <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
    Oxlint Config Setup
  </ArdoLink>;
}

function Header() {
  return <header className="mast"><div className="wrap mast-inner">
    <Brand />
    <nav aria-label="Main navigation">
      <ArdoLink to="/#presets">Presets</ArdoLink>
      <a href={import.meta.env.BASE_URL + "rule-matrix.html"}>Rule matrix</a>
      <ArdoLink to="/guide/setup">Setup guide <span aria-hidden="true">↗</span></ArdoLink>
    </nav>
  </div></header>;
}

function Footer() {
  return <footer className="foot"><div className="wrap foot-inner">
    <Brand />
    <a href="https://github.com/sebastian-software/oxlint-config-setup">GitHub <span aria-hidden="true">↗</span></a>
  </div></footer>;
}

export default function Root() {
  return <ArdoRoot icon={mark} appleTouchIcon={mark} scrollMode="document" header={<Header />} footer={<Footer />} sidebar={false} pageActions={false} />;
}
