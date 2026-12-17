import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { TOPICS } from "../agente.mjs";
import { checkBriefing } from "../testlib/contract.mjs";

const agent = resolve("agente.mjs"), mock = pathToFileURL(resolve("testlib/mock-network.mjs")).href;

function run(mode, existing) {
  const cwd = mkdtempSync(join(tmpdir(), "agente-"));
  mkdirSync(join(cwd, "site"));
  if (existing) writeFileSync(join(cwd, "site/briefing.json"), existing);
  const r = spawnSync(process.execPath, ["--import", mock, agent], { cwd, encoding: "utf8", env: { ...process.env, MOCK_MODE: mode, ANTHROPIC_API_KEY: "sk-test-not-real" } });
  const out = join(cwd, "site/briefing.json");
  return { r, out, text: existsSync(out) ? readFileSync(out, "utf8") : null, done: () => rmSync(cwd, { recursive: true, force: true }) };
}

test("pipeline end to end writes a briefing that satisfies the page contract", () => {
  const { r, text, done } = run("ok");
  try {
    assert.equal(r.status, 0, r.stderr);
    const b = JSON.parse(text);
    assert.deepEqual(checkBriefing(b), []);
    assert.deepEqual(b.topics.map((t) => t.id), TOPICS.map((t) => t.id));
    assert.equal(b.lead.topicId, TOPICS[0].id);
    assert.ok(b.topics.every((t) => t.keyPoints.every((k) => k.sources.every((s) => t.articles.some((a) => a.id === s)))));
  } finally { done(); }
});

test("a failing topic exits non-zero and leaves the previous briefing untouched", () => {
  const { r, text, done } = run("news-404", '{"old":true}\n');
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /mundo/);
    assert.equal(text, '{"old":true}\n');
  } finally { done(); }
});

test("Claude citing nonexistent ids fails the run without writing", () => {
  const { r, text, done } = run("bad-sources", '{"old":true}\n');
  try {
    assert.notEqual(r.status, 0);
    assert.equal(text, '{"old":true}\n');
  } finally { done(); }
});

test("no existing briefing + failure: nothing is created, not even the .tmp", () => {
  const { r, out, done } = run("news-404");
  try {
    assert.notEqual(r.status, 0);
    assert.ok(!existsSync(out) && !existsSync(`${out}.tmp`));
  } finally { done(); }
});
