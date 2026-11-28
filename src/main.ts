import "./styles/main.css";
import { mountDevelopmentScene } from "./rendering/developmentScene";
const host = document.querySelector<HTMLElement>("#viewport");
if (!host) throw new Error("DeadZone viewport is missing");
const dispose = mountDevelopmentScene(host);
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
