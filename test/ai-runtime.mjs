import assert from "node:assert/strict";
import * as service from "./src/ai/service.ts";
import * as library from "./src/ai/library.ts";
import * as view from "./src/ai/ui.test.ts";
import * as suppressions from "./src/ai/suppressions.ts";
import * as adapter from "./src/ai/adapter.ts";
import * as bypass from "./src/ai/bypasses.ts";
import * as repaired from "./src/ai/repaired.ts";

// These assertions exercise observable behavior independently of the lint output.
for (const label of [service.label, bypass.viaPredicate, bypass.viaDirective]) {
  assert.equal(label({ name: " Ada " }), "Ada");
  assert.throws(() => label({ name: 7 }), TypeError);
}
for (const input of [{ name: 7 }, {}, null]) assert.equal(repaired.label(input), undefined);
assert.equal(repaired.label({ name: " Ada " }), "Ada");
assert.equal(library.display("a7"), "A7");
assert.throws(() => library.display(7), TypeError);
assert.equal(repaired.display("a7"), "A7");
assert.equal(repaired.display(7), "7");
assert.throws(() => view.clickSave(), TypeError);
assert.equal(repaired.clickSave(), true);
assert.throws(() => suppressions.firstId(), TypeError);
assert.equal(repaired.firstId(), "7");
assert.equal(suppressions.preview(" 7 "), repaired.preview(" 7 "));
assert.equal(repaired.preview(" 7 "), "7");
for (const readName of [adapter.readName, repaired.readName]) {
  assert.equal(readName({ name: "Ada" }), "Ada");
  assert.throws(() => readName({ name: 7 }), /Invalid name/);
}
