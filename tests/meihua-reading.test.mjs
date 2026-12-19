import test from "node:test";
import assert from "node:assert/strict";
import { castMeihua, chart } from "../src/engine.js";
import { buildMeihuaReading, meihuaMarkdown } from "../src/meihua.js";

test("梅花易数生成直白、分阶段且可执行的完整解读", () => {
  const cast = castMeihua("numbers", 17, 26, "2026-11-11T16:00");
  const result = chart(cast.values, "2026-11-11T16:00");
  const reading = buildMeihuaReading(result, "事业");

  assert.equal(reading.version, 3);
  assert.match(reading.school, /邵康节/);
  assert.ok(reading.direct.length > 80);
  assert.equal(reading.stages.length, 3);
  assert.deepEqual(
    reading.stages.map((stage) => stage.key),
    ["now", "process", "outcome"],
  );
  assert.equal(reading.actions.length, 4);
  assert.equal(reading.logic.length, 5);
  assert.equal(reading.symbols.length, 3);
  assert.equal(reading.verification.length, 3);
  assert.equal(reading.category.checks.length, 3);
  assert.match(reading.timing.text, /不.*具体日期/);
  assert.ok(
    reading.sources.every((source) => source.url.startsWith("https://")),
  );
});

test("各问事类别都有对应的人话说明，导出文本保留完整解读", () => {
  const cast = castMeihua("time", 0, 0, "2024-02-10T10:30");
  const result = chart(cast.values, "2024-02-10T10:30");
  const categories = ["综合", "事业", "财务", "学业", "关系", "出行"];

  for (const category of categories) {
    const reading = buildMeihuaReading(result, category);
    assert.equal(reading.category.name, category);
    assert.ok(reading.category.focus.length > 30);
    assert.ok(reading.support.length > 0);
    assert.ok(reading.pressure.length > 0);
  }

  const markdown = meihuaMarkdown(buildMeihuaReading(result, "综合"));
  assert.match(markdown, /直白解读/);
  assert.match(markdown, /助力与阻力/);
  assert.match(markdown, /行动建议/);
  assert.match(markdown, /时间节奏/);
});
