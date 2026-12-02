import "./styles/main.css";
import {
  bossPreview,
  previewRun,
  previewWeapons,
} from "./content/contentPreview";
import { mvpRun } from "./content/runConfiguration";
import { mountGame } from "./core/mountGame";

const host = document.querySelector<HTMLElement>("#viewport");
if (!host) throw new Error("DeadZone viewport is missing");

const controls = document.createElement("form");
controls.className = "run-selection";
const label = document.createElement("label");
label.textContent = "Fresh run ";
const select = document.createElement("select");
for (const [value, name] of [
  ["mvp", "Original MVP"],
  ...previewWeapons.flatMap((w) => [
    [w.id, "Salvage Yard / " + w.name],
    ["pumping-station/" + w.id, "Pumping Station / " + w.name],
    ["freight-depot/" + w.id, "Freight Depot / " + w.name],
  ]),
]) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = name;
  select.append(option);
}
label.append(select);
const button = document.createElement("button");
button.textContent = "Start fresh run";
controls.append(label, button);
host.append(controls);
let current = mountGame(host);
const events = new AbortController();
controls.addEventListener(
  "submit",
  (event) => {
    event.preventDefault();
    if (select.selectedIndex < 0) return;
    const [site, weapon] = select.value.split("/");
    const choice = previewWeapons.find((w) => w.id === (weapon ?? site));
    const config = !choice
      ? mvpRun
      : site === "pumping-station" || site === "freight-depot"
        ? bossPreview(site, choice)
        : previewRun(choice);
    current = mountGame(host, config);
    button.blur();
  },
  { signal: events.signal },
);
function dispose() {
  events.abort();
  current();
  controls.remove();
}
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
