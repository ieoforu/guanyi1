import { createSignal } from "solid-js";

const [account, setAccount] = createSignal(null);
const [panel, setPanel] = createSignal(null);
export { account, panel };

export function openPanel(chart = null, registering = false) {
  setPanel({ chart, registering });
}
export function closePanel() {
  setPanel(null);
}

let restoring;
export function stopSessionRestore() {
  restoring?.abort();
  restoring = undefined;
}

export function setUser(profile) {
  stopSessionRestore();
  setAccount(profile);
  try {
    if (profile) localStorage.setItem("guanyi.session", "1");
    else localStorage.removeItem("guanyi.session");
  } catch {
    /* browsers can disable persistent storage */
  }
}
export async function api(
  path,
  data = undefined,
  stream = false,
  signal = undefined,
) {
  const r = await fetch("/api/" + path, {
    method: data === undefined ? "GET" : "POST",
    headers: data === undefined ? {} : { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
  });
  signal?.throwIfAborted();
  if (r.status === 401) setUser(null);
  if (
    stream &&
    r.ok &&
    r.headers.get("content-type")?.includes("text/event-stream")
  )
    return r.body;
  const payload = await r.json().catch(() => null);
  if (!payload || stream || !r.ok)
    throw Error(payload?.error || "私人服务暂时无法连接，公开排盘仍可使用。");
  return payload;
}
export async function restoreSession() {
  stopSessionRestore();
  let controller;
  try {
    if (!localStorage.getItem("guanyi.session")) return;
    controller = restoring = new AbortController();
    const profile = await api("me", undefined, false, controller.signal);
    if (!controller.signal.aborted) {
      restoring = undefined;
      setUser(profile);
    }
  } catch {
    /* no API is required to use the public site */
  } finally {
    if (controller === restoring) restoring = undefined;
  }
}

// The other tab owns the session marker. Invalidate only in-memory state here.
export function syncAccountChange() {
  closePanel();
  setAccount(null);
  return restoreSession();
}
