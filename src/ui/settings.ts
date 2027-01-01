import type { GameAudio } from "../audio/audio";
import { audioDefaults, saveAudio } from "../audio/preferences";
import {
  defaultGraphicsQuality,
  graphicsQualities,
  graphicsQualityLabel,
  isGraphicsQuality,
  type GraphicsQuality,
} from "../rendering/graphicsQuality";
import { saveGraphicsQuality } from "./graphicsPreferences";
import { defaults, savePreferences, type Preferences } from "./preferences";

interface SettingsOptions {
  readonly content: HTMLElement;
  readonly audio: GameAudio;
  readonly prefs: Preferences;
  readonly apply: () => void;
  readonly storage: () => Storage;
  readonly button: (
    label: string,
    action: () => void,
    primary: boolean,
    parent: HTMLElement,
  ) => HTMLButtonElement;
  readonly quality: GraphicsQuality;
  setQuality(quality: GraphicsQuality): boolean;
  activeQuality(): GraphicsQuality | undefined;
}

export function renderSettings(options: SettingsOptions) {
  const { content, audio, prefs, apply, storage } = options;
  const volumes = { ...audio.levels };

  function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text: string,
    parent = content,
  ) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }

  const graphicsLabel = element("label", "Graphics Quality");
  graphicsLabel.className = "choice";
  const quality = element("select", "", graphicsLabel);
  quality.setAttribute("aria-describedby", "graphics-quality-status");
  for (const value of graphicsQualities)
    quality.add(new Option(graphicsQualityLabel(value), value));
  quality.value = options.quality;
  const graphicsStatus = element("output", "");
  graphicsStatus.id = "graphics-quality-status";
  graphicsStatus.setAttribute("aria-live", "polite");

  function explainQuality(message = "") {
    const actual = options.activeQuality();
    graphicsStatus.textContent = [
      actual && actual !== quality.value
        ? "This run is using " + graphicsQualityLabel(actual) + " graphics."
        : "",
      message,
    ]
      .filter(Boolean)
      .join(" ");
  }

  function applyQuality() {
    if (!isGraphicsQuality(quality.value)) return;
    const selection = quality.value;
    const applied = options.setQuality(selection);
    const saved = saveGraphicsQuality(selection, storage);
    explainQuality(
      (applied
        ? graphicsQualityLabel(selection) + " selected."
        : "Selection will be tried on the next run.") +
        (saved
          ? ""
          : " Storage is unavailable. Selection applies for this session."),
    );
  }

  explainQuality();
  quality.onchange = applyQuality;
  const applyPreferences = () => {
    audio.configure(volumes);
    const saved = saveAudio(volumes, storage);
    apply();
    note.textContent =
      savePreferences(prefs, storage) && saved
        ? "Preferences saved"
        : "Preferences applied for this session · storage unavailable";
  };
  function checkbox(
    name: string,
    checked: boolean,
    change: (checked: boolean) => void,
  ) {
    const label = element("label", name);
    label.className = "preference";
    const input = element("input", "", label);
    input.type = "checkbox";
    input.checked = checked;
    input.onchange = () => {
      change(input.checked);
      applyPreferences();
    };
    return input;
  }
  const motion = checkbox("Reduce motion", prefs.reducedMotion, (checked) => {
    prefs.reducedMotion = checked;
  });
  const size = checkbox("Large combat HUD", prefs.largeHud, (checked) => {
    prefs.largeHud = checked;
  });
  const mute = checkbox("Mute audio", volumes.mute, (checked) => {
    volumes.mute = checked;
  });
  mute.addEventListener("change", () => audio.play("click", 1));
  const resetters: (() => void)[] = [];
  for (const [key, label] of [
    ["master", "Master volume"],
    ["music", "Music volume"],
    ["effects", "Sound effects volume"],
  ] as const) {
    const row = element("label", label);
    row.className = "preference audio-level";
    const range = element("input", "", row);
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.setAttribute("aria-label", label);
    const value = element("span", "", row);
    const refresh = () => {
      range.value = String(volumes[key]);
      value.textContent = range.value + "%";
      range.setAttribute("aria-valuetext", value.textContent);
    };
    refresh();
    resetters.push(refresh);
    range.oninput = () => {
      volumes[key] = range.valueAsNumber;
      refresh();
      applyPreferences();
    };
    range.onchange = () => audio.play("click", 1);
  }

  options.button(
    "Reset to defaults",
    () => {
      Object.assign(prefs, defaults);
      Object.assign(volumes, audioDefaults);
      mute.checked = false;
      resetters.forEach((refresh) => refresh());
      motion.checked = false;
      size.checked = false;
      quality.value = defaultGraphicsQuality;
      applyPreferences();
      applyQuality();
    },
    false,
    content,
  );
  const note = element("output", "");
  note.setAttribute("aria-live", "polite");
}
