import test from "node:test";
import assert from "node:assert/strict";
import { dippers, stars } from "../src/data/dippers.ts";
import {
  acts,
  camera,
  filmSeconds,
  ignition,
  sampleDippers,
  strokes,
} from "../src/three/dipperTimeline.ts";

test("紫微垣先显北极，再按星名顺序逐个点亮北斗七星和南斗六星", () => {
  assert.equal(ignition.length, 13);
  assert.deepEqual(
    acts.map(({ at }) => sampleDippers(at).chapter.title),
    ["北极居中", "北斗七星", "南斗六星", "南北同辉"],
  );
  for (const [i, at] of ignition.entries()) {
    const before = sampleDippers(at);
    assert.equal(before.points.filter(Boolean).length, i);
    assert.equal(before.stage, i < 7 ? 1 : 2);
    const halfway = sampleDippers(at + 0.19).points;
    assert.ok(halfway[i] > 0 && halfway[i] < 1);
    assert.equal(halfway.filter((x) => x === 1).length, i);
    assert.equal(sampleDippers(at + 0.5).points[i], 1);
  }
});

test("两斗的连线与交互图一致，每次等两端亮起才逐笔绘出，斗身各自闭合", () => {
  const edges = dippers.flatMap(({ path, handle }) =>
    [path, handle].flatMap((sequence) =>
      sequence.slice(1).map((to, i) => [sequence[i], to]),
    ),
  );
  assert.deepEqual(
    strokes.map(({ from, to }) => [from, to]),
    edges,
  );
  let last = 0;
  for (const edge of strokes.toSorted((a, b) => a.at - b.at)) {
    const { from, to, at, end } = edge;
    const index = strokes.indexOf(edge);
    assert.ok(at >= last);
    last = end;
    const start = sampleDippers(at);
    assert.ok(start.points[from] > 0 && start.points[to] > 0);
    assert.equal(start.segments[index], 0);
    const half = sampleDippers((at + end) / 2).segments[index];
    assert.ok(Math.abs(half - 0.5) < 1e-8);
    assert.equal(sampleDippers(end).segments[index], 1);
  }
  assert.equal(sampleDippers(17).segments.filter((x) => x === 1).length, 7);
  assert.equal(sampleDippers(28).segments.filter((x) => x === 1).length, 13);
});

test("回拖没有后续星点残留，播完定格在完整双斗与居中的北极", () => {
  const initial = sampleDippers(0),
    north = sampleDippers(10);
  assert.ok(initial.points.every((p) => p === 0));
  assert.equal(filmSeconds, 40);
  const end = sampleDippers(filmSeconds);
  assert.equal(end.cx, 320);
  assert.equal(end.cy, 320);
  assert.equal(end.zoom, 1);
  assert.equal(end.north, end.south);
  assert.ok([...end.points, ...end.segments].every((x) => x === 1));
  assert.deepEqual(sampleDippers(45), end);
  assert.deepEqual(sampleDippers(10), north);
  assert.deepEqual(sampleDippers(-1), initial);
  assert.deepEqual(sampleDippers(NaN), initial);
});

test("横竖屏对焦时已点亮的星名留在画幅内，减少动态效果时锁定镜头", () => {
  for (let i = 0; i <= filmSeconds * 30; i++) {
    const f = sampleDippers(i / 30);
    assert.deepEqual(camera(f, 1, true), { cx: 320, cy: 320, zoom: 1 });
    for (const ratio of [1, 1.12, 1.5, 2]) {
      const { cx, cy, zoom } = camera(f, ratio, false);
      stars.forEach(({ x, y, name, dx, dy }, index) => {
        if (!f.points[index]) return;
        const right = (Math.abs(x + dx - cx) + name.length * 11.5 + 3) * zoom;
        const bottom = (Math.abs(y + dy - 5 - cy) + 14.5) * zoom;
        assert.ok(right < 320 && bottom < 320 * ratio, name + " @ " + f.t);
      });
    }
  }
});
