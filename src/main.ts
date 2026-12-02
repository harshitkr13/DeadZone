import "./styles/main.css";
import {
  bossPreview,
  previewRun,
  previewWeapons,
} from "./content/contentPreview";
import {
  CampaignSession,
  campaignMaps,
  difficulties,
} from "./content/campaign";
import { mvpRun } from "./content/runConfiguration";
import { mountGame } from "./core/mountGame";

const host = document.querySelector<HTMLElement>("#viewport");
if (!host) throw new Error("DeadZone viewport is missing");

const session = new CampaignSession();
const controls = document.createElement("form");
controls.className = "run-selection";
function selector(
  name: string,
  options: readonly { id: string; name: string }[],
) {
  const label = document.createElement("label");
  const select = document.createElement("select");
  select.setAttribute("aria-label", name);
  label.append(name + " ", select);
  for (const item of options) {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    select.append(option);
  }
  controls.append(label);
  return { label, select };
}
const mode = selector("Mode", [
  { id: "preview", name: "Development Preview" },
  { id: "campaign", name: "Campaign" },
]).select;
const previewChoices = [
  { id: "mvp", name: "Original MVP" },
  ...previewWeapons.flatMap((weapon) => [
    { id: weapon.id, name: "Salvage Yard / " + weapon.name },
    {
      id: "pumping-station/" + weapon.id,
      name: "Pumping Station / " + weapon.name,
    },
    {
      id: "freight-depot/" + weapon.id,
      name: "Freight Depot / " + weapon.name,
    },
  ]),
];
const preview = selector("Fresh run", previewChoices);
const map = selector("Campaign map", campaignMaps);
const difficulty = selector("Difficulty", difficulties);
difficulty.select.value = "normal";
const weapon = selector("Weapon", previewWeapons);
const button = document.createElement("button");
button.textContent = "Start fresh run";
controls.append(button);
const progress = document.createElement("output");
progress.className = "campaign-progress";
progress.setAttribute("aria-live", "polite");
controls.append(progress);
host.append(controls);

let current = mountGame(host);
const events = new AbortController();
function updateSelection(message = "") {
  const campaign = mode.value === "campaign";
  preview.label.hidden = campaign;
  for (const field of [map, difficulty, weapon]) field.label.hidden = !campaign;
  progress.hidden = !campaign;
  for (const [select, choices, available] of [
    [map.select, campaignMaps, (id: string) => session.canStartMap(id)],
    [weapon.select, previewWeapons, (id: string) => session.canUseWeapon(id)],
  ] as const) {
    choices.forEach((choice, i) => {
      const option = select.options[i];
      option.disabled = !available(choice.id);
      const best = session.best(choice.id);
      option.textContent =
        choice.name +
        (option.disabled
          ? " (locked)"
          : best
            ? " / " + best.difficultyId + " cleared"
            : "");
    });
  }
  progress.textContent =
    (session.completed ? "Campaign complete. " : "") +
    (message ? message + " " : "") +
    "Campaign progress resets when the page reloads.";
}
updateSelection();
mode.addEventListener("change", () => updateSelection(), {
  signal: events.signal,
});
controls.addEventListener(
  "submit",
  (event) => {
    event.preventDefault();
    if (mode.value !== "campaign" && mode.value !== "preview") return;
    if (mode.value === "campaign") {
      let run;
      try {
        run = session.prepare(
          map.select.value,
          difficulty.select.value,
          weapon.select.value,
        );
      } catch (error) {
        updateSelection(
          error instanceof Error ? error.message : "Invalid campaign selection",
        );
        return;
      }
      run.activate();
      current = mountGame(host, run.configuration, (outcome) => {
        const update = run.finish(outcome);
        if (update)
          updateSelection(
            update.unlocked.length
              ? "Unlocked " +
                  update.unlocked.join(" and ") +
                  ". Choose a map or restart to replay."
              : "",
          );
      });
      updateSelection();
    } else {
      const value = preview.select.value;
      if (!previewChoices.some((choice) => choice.id === value)) return;
      const [site, id] = value.split("/");
      const choice = previewWeapons.find((w) => w.id === (id ?? site));
      if (value !== "mvp" && !choice) return;
      const configuration = !choice
        ? mvpRun
        : site === "pumping-station" || site === "freight-depot"
          ? bossPreview(site, choice)
          : previewRun(choice);
      session.retire();
      current = mountGame(host, configuration);
    }
    button.blur();
  },
  { signal: events.signal },
);
function dispose() {
  session.retire();
  events.abort();
  current();
  controls.remove();
}
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
