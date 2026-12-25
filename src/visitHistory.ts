import type { Visit } from "./perspectives";

// Private context lives only in this document. Back/forward can restore the
// original question without putting names, questions or birth data in links.
export function visitHistory() {
  const cache = new Map<string, Visit>();
  function save(visit: Visit) {
    const ref = crypto.randomUUID();
    cache.set(ref, visit);
    if (cache.size > 100) cache.delete(cache.keys().next().value);
    history.replaceState({ ...history.state, gyRef: ref }, "");
  }
  return {
    remember: save,
    current: (): Visit => cache.get(history.state?.gyRef) ?? {},
    enter(hash: string, visit: Visit) {
      location.hash = hash;
      if (Object.keys(visit).length) save(visit);
      else if (history.state?.gyRef) history.replaceState(null, "");
    },
  };
}
