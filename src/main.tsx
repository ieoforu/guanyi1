import { render } from "@solidjs/web";
import App from "./App";
import { asyncPage } from "./ui";
import "./style.css";
import "./theme.css";
import "./origin.css";
import "./revision.css";
import "./shell.css";
import "./xuansu.css";
const share = () => location.hash.match(/^#\/s\/([a-zA-Z0-9_-]{43})$/)?.[1];
const token = share(),
  root = document.getElementById("app")!;
if (token) {
  const SharedReading = asyncPage(() => import("./components/SharedReading"));
  render(() => <SharedReading token={token} />, root);
} else {
  render(() => <App />, root);
}
window.addEventListener("hashchange", () => {
  if (token !== share()) location.reload();
});
