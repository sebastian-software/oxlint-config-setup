import { useState } from "ardo/react";

export function ReferenceDemo() {
  const [returnsPromise, setReturnsPromise] = useState(true);
  return <figure className="demo" aria-label="Interactive example of a rebuilt project reference">
    <figcaption className="demo-caption"><span className="cross" aria-hidden="true">✳</span> Project reference</figcaption>
    <div className="worksheet">
      <div className="file-title"><span className="file-icon" aria-hidden="true">TS</span> contracts <span>/</span> index.ts</div>
      <div className="source-line"><i>1</i><code><b>export declare function</b></code></div>
      <div className="source-line"><i>2</i><code>  notify(): <em>{returnsPromise ? "Promise<void>" : "number"}</em>;</code></div>
      <div className="file-title second"><span className="file-icon" aria-hidden="true">TS</span> app <span>/</span> orders.mts</div>
      <div className="source-line"><i>1</i><code><b>import</b> {"{ notify }"} <b>from</b></code></div>
      <div className="source-line"><i>2</i><code>  <em>"@fixture/contracts"</em>;</code></div>
      <div className="source-line"><i>3</i><code className={returnsPromise ? "flagged" : ""}>notify();</code></div>
      <div aria-live="polite" className={returnsPromise ? "finding" : "finding clear"}>
        <strong aria-hidden="true">{returnsPromise ? "!" : "✓"}</strong>
        <span>{returnsPromise ? "typescript/no-floating-promises" : "No floating promise"}</span>
      </div>
    </div>
    <div className="demo-control"><span>Return type</span><div role="group" aria-label="Producer return type after rebuild">
      <button type="button" aria-pressed={returnsPromise} onClick={() => setReturnsPromise(true)}>Promise&lt;void&gt;</button>
      <button type="button" aria-pressed={!returnsPromise} onClick={() => setReturnsPromise(false)}>number</button>
    </div></div>
  </figure>;
}
