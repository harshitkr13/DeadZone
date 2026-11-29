import "./styles/main.css";
import { mountGame } from "./core/mountGame";

const host = document.querySelector<HTMLElement>("#viewport");
if (!host) throw new Error("DeadZone viewport is missing");

const dispose = mountGame(host);
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
