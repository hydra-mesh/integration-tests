import test from "node:test";
import assert from "node:assert/strict";
import { inventory } from "../src/inventory.ts";

test("offline catalog counts include external metadata and every version", async () => {
  const { rows, collection, chain } = await inventory();
  assert.equal(rows.length, 40);
  assert.equal(collection.embedded, 84);
  assert.deepEqual(collection.splits, {
    smoke: 92,
    tuning: 377,
    evaluation: 3142,
  });
  assert.equal(collection.cases, 3611);
  assert.deepEqual(chain.sharedReferenceHashes, {
    acrossSplits: 1,
    includingEvaluation: 0,
  });
  const ami = rows.find((r) => r.id === "ami-array");
  assert.ok(ami?.external);
  assert.equal(ami.cases, 24);
  assert.equal(ami.distinctOrigins, 3);
  assert.equal(ami.withReference, 16);
  assert.equal(ami.wordSamples, 16);
  assert.equal(ami.wordActivity, 8);
  assert.equal(rows.find((r) => r.id === "dnd-live")?.withReference, 0);
  assert.equal(
    rows.find((r) => r.id === "tabletop-living-room")?.multilingual,
    4,
  );
  assert.equal(rows.find((r) => r.id === "fleurs-smoke")?.withReference, 8);
});
