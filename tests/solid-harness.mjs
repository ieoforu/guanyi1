// Compile the production TSX for a real Solid render in a disposable DOM.
// Expose local bindings only to tests which drive intermediate board states.
import {
  registerHooks,
  stripTypeScriptTypes,
  createRequire,
} from "node:module";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { transform } from "@solidjs/compiler";
import { Window } from "happy-dom";
import { parse } from "@babel/parser";

import { afterEach } from "node:test";
const disposals = [];
afterEach(() => {
  for (const cleanup of disposals.splice(0).reverse()) cleanup();
  flush();
});
const require = createRequire(import.meta.url);
const win = new Window({ url: "https://localhost/" });
for (const k of [
  "window",
  "document",
  "Node",
  "HTMLElement",
  "Element",
  "SVGElement",
  "HTMLSelectElement",
  "MutationObserver",
  "IntersectionObserver",
  "ResizeObserver",
  "Event",
  "CustomEvent",
  "MouseEvent",
  "localStorage",
  "location",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "matchMedia",
]) {
  if (!globalThis[k]) globalThis[k] = win[k];
}
function instrument(source) {
  const ast = parse(source, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });
  const fn = ast.program.body.find(
    (n) => n.type === "ExportDefaultDeclaration",
  )?.declaration;
  if (!fn?.body?.body) return source;
  const param = fn.params[0];
  const name =
    param?.type === "AssignmentPattern" ? param.left.name : param?.name;
  if (name !== "incoming") return source;
  const last = fn.body.body.at(-1),
    keys = [];
  for (const n of fn.body.body) {
    if (n.type === "VariableDeclaration")
      for (const d of n.declarations)
        if (d.id.type === "Identifier") keys.push(d.id.name);
    if (n.type === "FunctionDeclaration") keys.push(n.id.name);
  }
  const access = keys.map((k) => "get " + k + "(){return " + k + "}").join(",");
  let head = source.slice(0, fn.body.start + 1),
    inject = "";
  for (const n of ast.program.body) {
    if (
      n.type !== "ImportDeclaration" ||
      !n.source.value.startsWith("../ziwei") ||
      !n.specifiers.every((s) => s.type === "ImportSpecifier")
    )
      continue;
    const id = "__module" + n.start;
    head = head.replace(
      source.slice(n.start, n.end),
      "import * as " + id + " from " + JSON.stringify(n.source.value) + ";",
    );
    const keys = n.specifiers.map((s) => s.imported.name + ":" + s.local.name);
    inject +=
      "const {" + keys.join(",") + "}={..." + id + ",...incoming.__bindings};";
  }
  return (
    head +
    inject +
    source.slice(fn.body.start + 1, last.start) +
    "if(incoming.__state) return {" +
    (access ? access + "," : "") +
    "mountView:()=>(" +
    source.slice(last.argument.start, last.argument.end) +
    ")};" +
    source.slice(last.start)
  );
}
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith(".stylex")) specifier += ".ts";
    if (specifier === "solid-js" || specifier.startsWith("@solidjs/")) {
      return next(specifier, {
        ...context,
        conditions: ["browser", "import", "default"],
      });
    }
    if (
      specifier.startsWith(".") &&
      /\/(state|ui|icons|motion|dom)$/.test(specifier)
    ) {
      const name = specifier.split("/").at(-1);
      specifier += name === "ui" ? ".tsx" : name === "motion" ? ".js" : ".ts";
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.includes("/src/data/") && url.endsWith(".json"))
      return {
        shortCircuit: true,
        format: "module",
        source: "export default " + readFileSync(fileURLToPath(url), "utf8"),
      };
    if (url.endsWith(".css"))
      return { shortCircuit: true, format: "module", source: "" };
    if (url.endsWith(".stylex.ts"))
      return {
        shortCircuit: true,
        format: "module",
        source: "export const sx=new Proxy({},{get:()=>''})",
      };
    if (!url.endsWith(".tsx")) return next(url, context);
    const filename = fileURLToPath(url);
    let text = readFileSync(filename, "utf8");
    if (url.includes("/components/") && !url.includes("/components/Qimen"))
      text = instrument(text);
    const { code } = transform(text, { filename, generate: "dom" });
    return {
      shortCircuit: true,
      format: "module",
      source: stripTypeScriptTypes(code),
    };
  },
});
const { createRoot, flush, markRaw } = await import("solid-js");
const { render } = await import("@solidjs/web");
const { mutable, cell, afterRender } = await import("../src/state.ts");
export {
  markRaw,
  mutable as reactive,
  cell as shallowRef,
  afterRender as nextTick,
};
export const shallowReactive = (obj) => mutable(obj, true);
export function mountDOM(callback, root = document.createElement("div")) {
  const unmount = render(callback, root);
  flush();
  return { root, unmount };
}
export function fixture(name, bindings = {}) {
  const view = require("../src/components/" + name + ".tsx").default;
  return {
    setup(props = {}, context = {}) {
      return view(
        new Proxy(props, {
          has(obj, key) {
            return (
              (Boolean(context.emit) &&
                typeof key === "string" &&
                /^on[A-Z]/.test(key)) ||
              key in obj
            );
          },
          get(obj, key) {
            if (key === "__state") return true;
            if (
              context.emit &&
              typeof key === "string" &&
              /^on[A-Z]/.test(key)
            ) {
              const event = key
                .slice(2)
                .replace(
                  /[A-Z]/g,
                  (c, index) => (index ? "-" : "") + c.toLowerCase(),
                )
                .replace(/^update-(method|state)$/, "update:$1");
              return (...args) => context.emit(event, ...args);
            }
            if (key === "__bindings") return bindings;
            return obj[key];
          },
        }),
      );
    },
  };
}
export async function loadView(path) {
  if (path.endsWith(".js")) return import(".." + path);
  return { default: fixture(path.split("/").at(-1).replace(".tsx", "")) };
}
export function lifecycle() {
  return {
    createApp(cfg) {
      let dispose;
      return {
        mount() {
          createRoot((stop) => {
            dispose = stop;
            cfg.setup();
          });
          flush();
        },
        unmount() {
          dispose();
          flush();
        },
      };
    },
  };
}
let pending = [];
export const beforeRender = (job) => pending.push(job);
export function scenario(component, props = {}) {
  return { component, props };
}
export async function renderMarkup({ component, props }) {
  const host = document.createElement("div");
  let dispose, stop;
  try {
    const state = await createRoot((cleanup) => {
      dispose = cleanup;
      return component.setup(props, { expose() {}, emit() {} });
    });
    for (const job of pending.splice(0)) await job();
    flush();
    stop = render(() => state.mountView(), host);
    flush();
    for (let n = 0; n < 10 && host.querySelector(".zlazy"); n++)
      await new Promise((r) => setImmediate(r));
    flush();
    // DOM properties such as value aren't reflected in serialized attributes.
    for (const textarea of host.querySelectorAll("textarea"))
      textarea.textContent = textarea.value;
    for (const input of host.querySelectorAll("input:not([type=file])"))
      input.setAttribute("value", input.value);
    for (const option of host.querySelectorAll("option"))
      option.toggleAttribute("selected", option.selected);
    return host.innerHTML;
  } finally {
    disposals.push(() => {
      stop?.();
      dispose();
    });
    pending.length = 0;
  }
}
