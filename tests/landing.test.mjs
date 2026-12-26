import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";

const { default: Landing } = await import("../src/components/Landing.tsx");
const { ModuleLifeExamples } = await import("../src/components/XuEntrance.tsx");

function mount(t, component) {
  const { root, unmount } = mountDOM(component);
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  return root;
}

test("首页五幕可跳过，易之演化保留完整时长，图卷和三个入口使用原路由", (t) => {
  const visits = [];
  const root = mount(t, () =>
    Landing({ onNavigate: (page) => visits.push(page) }),
  );
  assert.deepEqual(
    [...root.querySelectorAll(".xu-chapter")].map((el) => el.id),
    ["xu-home", "xu-genesis", "xu-five", "xu-bagua", "xu-paths"],
  );
  assert.equal(root.querySelectorAll(".xu-rail button").length, 5);
  assert.equal(root.querySelector("#xu-genesis input[type=range]").max, "68");
  assert.ok(root.querySelector(".xu-skip"));
  assert.equal(
    root.querySelectorAll("#xu-five .xu-poster-choices button").length,
    5,
  );
  assert.equal(
    root.querySelectorAll("#xu-bagua .xu-poster-choices button").length,
    8,
  );
  assert.deepEqual(
    [...root.querySelectorAll(".chapter-links a")].map((link) => link.hash),
    [
      "#/explore/genesis",
      "#/explore",
      "#/explore/bagua",
      "#/explore/palaces",
      "#/explore/stars",
      "#/explore/stars/film",
    ],
  );
  assert.match(root.querySelector(".watch").textContent, /易之演化/);
  const film = root.querySelector(".chapter-links .star-watch");
  assert.match(film.textContent, /紫微垣\s*00:40/);
  assert.equal(film.getAttribute("aria-haspopup"), "dialog");
  assert.ok(film.querySelector("svg"));
  const paths = [...root.querySelectorAll(".paths a")];
  assert.deepEqual(
    paths.map((a) => a.hash),
    ["#/library", "#/ziwei", "#/qimen"],
  );
  assert.equal(paths[1].querySelectorAll(".xu-spark").length, 7 + 6);
  assert.equal(paths[0].querySelectorAll(".xu-yao").length, 6);
  assert.equal(paths[2].querySelectorAll(".xu-block").length, 9);
  for (const link of paths) link.click();
  assert.deepEqual(visits, ["library", "ziwei", "qimen"]);
  assert.equal(root.querySelector(".xu-cases"), null);
});

for (const [page, phrase] of [
  ["qimen", /书面录用通知/],
  ["ziwei", /官禄宫/],
  ["library", /风地观/],
]) {
  test(
    page + " 分站保留求职、租房、合作原文与上下文，支持键盘选择",
    async (t) => {
      const calls = [];
      const root = mount(t, () =>
        ModuleLifeExamples({
          page,
          onExample: (to, id) => calls.push([to, id]),
        }),
      );
      const tabs = root.querySelectorAll('[role="tab"]');
      const visible = () =>
        root.querySelector('[role="tabpanel"]:not([hidden])');
      const key = async (i, key) => {
        tabs[i].dispatchEvent(
          new window.KeyboardEvent("keydown", { key, bubbles: true }),
        );
        await nextTick();
      };
      assert.equal(tabs.length, 3);
      assert.match(visible().textContent, phrase);
      for (const [i, id] of ["job", "rent", "business"].entries()) {
        if (i === 1) {
          tabs[1].click();
          await nextTick();
        }
        if (i === 2) {
          await key(1, "ArrowRight");
          assert.equal(document.activeElement, tabs[2]);
        }
        assert.equal(tabs[i].getAttribute("aria-selected"), "true");
        assert.equal(visible().id, tabs[i].getAttribute("aria-controls"));
        for (const selector of ["small", "h3", "h4", "p", "blockquote"])
          assert.ok(visible().querySelector(selector).textContent.length > 4);
        const link = visible().querySelector("a");
        assert.equal(
          link.hash,
          "#/" + (page === "library" ? "hex/" + [20, 56, 13][i] : page),
        );
        link.click();
        await nextTick();
        assert.deepEqual(calls.at(-1), [page, id]);
      }
      await key(2, "Home");
      assert.equal(document.activeElement, tabs[0]);
      await key(0, "ArrowLeft");
      assert.equal(document.activeElement, tabs[2]);
      await key(2, "ArrowRight");
      assert.equal(document.activeElement, tabs[0]);
      await key(0, "End");
      assert.equal(document.activeElement, tabs[2]);
    },
  );
}
