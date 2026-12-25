import { render } from "@solidjs/web";
import App from "./App";
import "./style.css";
import "./theme.css";
import "./origin.css";
import "./revision.css";
if (import.meta.env.DEV) import("virtual:stylex:runtime");
const share = () => location.hash.match(/^#\/s\/([a-zA-Z0-9_-]{43})$/)?.[1];
const token = share(),
  root = document.getElementById("app")!;
if (token) {
  import("./components/SharedReading").then(({ default: Page }) =>
    render(() => <Page token={token} />, root),
  );
} else {
  render(() => <App />, root);
}
window.addEventListener("hashchange", () => {
  if (token !== share()) location.reload();
});
