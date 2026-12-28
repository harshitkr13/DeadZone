import { GameAudio } from "./audio/audio";
import { ProgressionStorage } from "./content/progressionStorage";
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

const storage = new ProgressionStorage(() => window.localStorage);
const session = new CampaignSession(storage.load());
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
  { id: "endless", name: "Endless" },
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
const reset = document.createElement("button");
reset.type = "button";
reset.textContent = "Reset progress";
const retry = document.createElement("button");
retry.type = "button";
retry.textContent = "Retry save";
controls.append(button, reset, retry);
const progress = document.createElement("output");
progress.className = "campaign-progress";
progress.setAttribute("aria-live", "polite");
controls.append(progress);
host.append(controls);

const audio = new GameAudio();
let current = mountGame(
  host,
  undefined,
  undefined,
  undefined,
  undefined,
  audio,
);
const events = new AbortController();
function updateSelection(message = "") {
  const campaign = mode.value === "campaign" || mode.value === "endless";
  const endless = mode.value === "endless";
  mode.options[2].disabled = !session.completed;
  mode.options[2].textContent = session.completed
    ? "Endless"
    : "Endless (locked)";
  reset.hidden = !campaign;
  retry.hidden = !campaign || !storage.canRetry;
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
  const best = endless
    ? session.bestEndless(map.select.value, difficulty.select.value)
    : undefined;
  const saveStatus = {
    empty: "No saved progress.",
    saved: "Progress saved on this browser.",
    unsaved: "Progress is unsaved. Earlier progress may return on reload.",
    unavailable: "Storage unavailable. Progress is held in memory.",
    incompatible: "Incompatible save preserved. Progress is held in memory.",
    recovered: "Invalid save ignored. Started with default progress.",
    reset: "Saved progress reset.",
  }[storage.status];
  progress.textContent = [
    session.completed
      ? "Campaign complete."
      : "Clear all campaign maps to unlock Endless.",
    best ? "Best: wave " + best.completedWaves + "." : "",
    message,
    saveStatus,
  ]
    .filter(Boolean)
    .join(" ");
}
updateSelection();
for (const select of [mode, map.select, difficulty.select])
  select.addEventListener("change", () => updateSelection(), {
    signal: events.signal,
  });
retry.addEventListener(
  "click",
  () => {
    storage.retry();
    updateSelection();
    if (retry.hidden) button.focus();
  },
  { signal: events.signal },
);
reset.addEventListener(
  "click",
  () => {
    if (!window.confirm("Reset DeadZone campaign unlocks and endless records?"))
      return;
    session.reset();
    const removed = storage.reset();
    mode.value = "campaign";
    map.select.value = "salvage-yard";
    weapon.select.value = "starter-pistol";
    current = mountGame(
      host,
      undefined,
      undefined,
      undefined,
      undefined,
      audio,
    );
    updateSelection(removed ? "" : "Only in-memory progress was reset.");
  },
  { signal: events.signal },
);
controls.addEventListener(
  "submit",
  (event) => {
    event.preventDefault();
    if (
      mode.value !== "campaign" &&
      mode.value !== "preview" &&
      mode.value !== "endless"
    )
      return;
    if (mode.value !== "preview") {
      let run;
      try {
        run = session.prepare(
          map.select.value,
          difficulty.select.value,
          weapon.select.value,
          mode.value,
        );
      } catch (error) {
        updateSelection(
          error instanceof Error ? error.message : "Invalid campaign selection",
        );
        return;
      }
      run.activate();
      current = mountGame(
        host,
        run.configuration,
        (outcome) => {
          const update = run.finish(outcome);
          if (update) {
            if (update.changed) storage.save(session.records());
            if (update.changed || update.unlocked.length)
              updateSelection(
                update.unlocked.length
                  ? "Unlocked " +
                      update.unlocked.join(" and ") +
                      ". Choose a map or restart to replay."
                  : "",
              );
          }
        },
        undefined,
        undefined,
        audio,
      );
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
      current = mountGame(
        host,
        configuration,
        undefined,
        undefined,
        undefined,
        audio,
      );
    }
    button.blur();
  },
  { signal: events.signal },
);
function dispose() {
  session.retire();
  events.abort();
  current();
  audio.dispose();
  controls.remove();
}
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
