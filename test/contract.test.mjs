import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkBriefing } from "../testlib/contract.mjs";

const sample = () => JSON.parse(readFileSync("site/briefing.sample.json", "utf8"));

test("briefing.sample.json satisfies everything app.js reads", () => assert.deepEqual(checkBriefing(sample()), []));

test("contract check catches the breakages that matter", () => {
  const s = sample();
  s.lead.sources = ["a999"]; s.topics[0].articles[0].url = "javascript:alert(1)"; s.topics[1].timeline[0].date = "ontem";
  const errs = checkBriefing(s);
  assert.equal(errs.length, 3, errs.join("\n"));
});
