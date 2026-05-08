import assert from "node:assert/strict";
import { computeBPS, computeNTPM } from "../src/utils/metrics";

assert.ok(Math.abs(computeNTPM({ correct: 10, wrong: 2, elapsedSec: 60 }) - 8) < 1e-9);
assert.equal(computeNTPM({ correct: 1, wrong: 10, elapsedSec: 60 }), 0);
assert.equal(computeNTPM({ correct: 10, wrong: 0, elapsedSec: 0 }), 0);

assert.ok(Math.abs(computeBPS(60, 12) - Math.log2(12 * 12)) < 1e-9);
assert.equal(computeBPS(-10, 12), 0);
assert.equal(computeBPS(60, 1), 0);

process.stdout.write("metrics tests passed\n");

