import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("lib/engineering/runner/runner.ts", "utf8");
const types = await readFile("lib/engineering/runner/types.ts", "utf8");

for (const stage of [
  "INSPECT",
  "PLAN",
  "IMPLEMENT",
  "VALIDATE",
  "REPAIR",
  "PR",
  "GATE",
  "MERGE",
  "VERIFY",
]) {
  assert.match(types, new RegExp(`\\"${stage}\\"`));
}

assert.match(source, /markEngineeringTaskRunning/);
assert.match(source, /completeEngineeringTask/);
assert.match(source, /failEngineeringTask/);
assert.match(source, /No executor configured/);
assert.match(source, /status: \"COMPLETED\"/);
assert.match(source, /status: \"BLOCKED\"/);

console.log("ENG-5 runner smoke validation passed");
