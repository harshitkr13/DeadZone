import {
  CampaignSession,
  campaignMaps,
  difficulties,
} from "../content/campaign";
import { GameAudio } from "../audio/audio";
import { audioDefaults, saveAudio } from "../audio/preferences";
import { previewWeapons } from "../content/contentPreview";
import { ProgressionStorage } from "../content/progressionStorage";
import { SIMULATION_HZ } from "../core/fixedStepClock";
import { createHud, shopOffers, atWaveLimit, type Actions } from "./combatHud";
import { defaults, readPreferences, savePreferences } from "./preferences";
import "../styles/production.css";

type Screen =
  | "title"
  | "mode"
  | "setup"
  | "loading"
  | "active"
  | "pause"
  | "settings"
  | "help"
  | "shop"
  | "result"
  | "confirm";
export function startInterface(host: HTMLElement) {
  let gameplay: Promise<typeof import("../core/mountGame")> | undefined;
  let startGeneration = 0;
  function loadGameplay() {
    return (gameplay ??= import("../core/mountGame").catch((error: unknown) => {
      gameplay = undefined;
      throw error;
    }));
  }

  function prefetchGameplay() {
    void loadGameplay().catch(() => {});
  }

  const audio = new GameAudio();
  const local = () => window.localStorage;
  const storage = new ProgressionStorage(local),
    session = new CampaignSession(storage.load());
  let prefs = readPreferences(local),
    screen: Screen = "title",
    stop: (() => void) | undefined,
    mode: "campaign" | "endless" = "campaign";
  let mapId: string = campaignMaps[0].id,
    weaponId: string = previewWeapons[0].id,
    difficultyId = "normal";
  let pausedActions: Actions | undefined,
    resumable = true,
    shopKey = "",
    shopPending: Parameters<Actions["shop"]>[0] | undefined;
  const modal = document.createElement("dialog");
  modal.className = "game-menu";
  modal.setAttribute("aria-labelledby", "screen-title");
  const paper = document.createElement("article");
  modal.append(paper);
  host.append(modal);
  const apply = () => {
    host.classList.toggle("reduce-motion", prefs.reducedMotion);
    host.classList.toggle("large-hud", prefs.largeHud);
  };
  apply();
  function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text: string,
    parent: HTMLElement = paper,
  ) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(
    label: string,
    act: () => void,
    primary = false,
    parent: HTMLElement = paper,
  ) {
    const b = element("button", label, parent);
    b.type = "button";
    b.className = primary ? "primary" : "";
    b.onclick = () => {
      audio.play("click", 1);
      act();
    };
    return b;
  }
  function open(id: Screen, title: string, kicker: string) {
    screen = id;
    const hud = host.querySelector<HTMLElement>(".combat-hud");
    if (hud) hud.inert = true;
    modal.dataset.screen = id;
    paper.replaceChildren();
    element("small", kicker).className = "eyebrow";
    const h = element("h1", title);
    h.id = "screen-title";
    h.tabIndex = -1;
    if (!modal.open) modal.showModal();
    h.focus();
  }
  function focus(label: string) {
    [...paper.querySelectorAll("button")]
      .find((b) => b.textContent === label)
      ?.focus();
  }
  function active() {
    screen = "active";
    modal.close();
    const hud = host.querySelector<HTMLElement>(".combat-hud");
    if (hud) hud.inert = false;
    host.querySelector("canvas")?.focus();
  }
  function leave() {
    startGeneration++;
    stop?.();
    stop = undefined;
    session.retire();
    pausedActions = undefined;
    shopPending = undefined;
    shopKey = "";
  }
  const status = () =>
    ({
      empty: "No saved runs",
      saved: "Progress saved",
      unsaved: "Save pending",
      unavailable: "Storage unavailable · progress in memory",
      incompatible: "Incompatible save preserved",
      recovered: "Invalid save ignored",
      reset: "Progress reset",
    })[storage.status];
  function retrySave(redraw: () => void) {
    if (storage.canRetry)
      button("Retry save", () => {
        storage.retry();
        redraw();
      });
  }
  function title() {
    audio.menu();
    leave();
    open("title", "DEADZONE", "Survival operations");
    const play = button("Play", modes, true);
    play.onpointerenter = prefetchGameplay;
    play.onfocus = prefetchGameplay;
    button("Settings", () => settings(false));
    button("How to Play", help);
    const foot = element(
      "footer",
      campaignMaps.filter((m) => session.best(m.id)).length +
        " / " +
        campaignMaps.length +
        " sites cleared",
    );
    element("span", "Build 0.1.0", foot);
  }
  function modes() {
    prefetchGameplay();
    open("mode", "Select mode", "Operations");
    button(
      "Campaign",
      () => {
        mode = "campaign";
        setup();
      },
      true,
    );
    element("p", "Clear each site to open the next operation.");
    const endless = button("Endless", () => {
      if (session.completed) {
        mode = "endless";
        setup();
      }
    });
    endless.disabled = !session.completed;
    element(
      "p",
      session.completed
        ? "Survive successive waves and improve your record."
        : "Locked · Clear all three campaign sites.",
    );
    element("p", status());
    retrySave(modes);
    button("Reset progress", () =>
      confirmAction(
        "Reset saved progression?",
        "This removes local campaign unlocks and Endless records.",
        () => {
          session.reset();
          storage.reset();
          mapId = campaignMaps[0].id;
          weaponId = previewWeapons[0].id;
          modes();
        },
        modes,
        "Reset progress",
      ),
    );
    button("Back", () => {
      title();
      focus("Play");
    });
  }
  function confirmAction(
    titleText: string,
    detail: string,
    yes: () => void,
    no: () => void,
    label: string,
  ) {
    open("confirm", titleText, "Confirmation");
    element("p", detail);
    button(
      "Cancel",
      () => {
        no();
        focus(label);
      },
      true,
    ).focus();
    button(label, yes);
  }
  function settings(fromPause: boolean) {
    open("settings", "Settings", "Interface preferences");
    const volumes = { ...audio.levels };
    const applySetting = () => {
      audio.configure(volumes);
      const saved = saveAudio(volumes, local);
      apply();
      note.textContent =
        savePreferences(prefs, local) && saved
          ? "Preferences saved"
          : "Preferences applied for this session · storage unavailable";
    };
    const checkbox = (name: string, key: keyof typeof prefs) => {
      const l = element("label", name);
      l.className = "preference";
      const i = document.createElement("input");
      i.type = "checkbox";
      i.checked = prefs[key];
      l.append(i);
      i.onchange = () => {
        prefs[key] = i.checked;
        applySetting();
      };
      return i;
    };
    const motion = checkbox("Reduce motion", "reducedMotion"),
      size = checkbox("Large combat HUD", "largeHud");
    const muteLabel = element("label", "Mute audio");
    muteLabel.className = "preference";
    const mute = document.createElement("input");
    mute.type = "checkbox";
    mute.checked = volumes.mute;
    muteLabel.append(mute);
    mute.onchange = () => {
      volumes.mute = mute.checked;
      applySetting();
      audio.play("click", 1);
    };
    const resetters: (() => void)[] = [];
    for (const [key, label] of [
      ["master", "Master volume"],
      ["music", "Music volume"],
      ["effects", "Sound effects volume"],
    ] as const) {
      const row = element("label", label);
      row.className = "preference audio-level";
      const range = document.createElement("input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.setAttribute("aria-label", label);
      const value = document.createElement("span");
      row.append(range, value);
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
        applySetting();
      };
      range.onchange = () => audio.play("click", 1);
    }

    button("Reset to defaults", () => {
      prefs = { ...defaults };
      Object.assign(volumes, audioDefaults);
      mute.checked = false;
      resetters.forEach((fn) => fn());
      motion.checked = false;
      size.checked = false;
      applySetting();
    });
    const note = element("output", "");
    note.setAttribute("aria-live", "polite");
    button("Back", () => {
      if (fromPause) pause();
      else title();
      focus("Settings");
    });
  }
  function help() {
    open("help", "How to play", "Field manual");
    for (const [keys, action] of [
      ["W A S D", "Move"],
      ["Shift", "Sprint while stamina lasts"],
      ["Mouse", "Aim at the ground"],
      ["Left click", "Fire · hold for automatic weapons"],
      ["R", "Reload or request emergency ammunition"],
      ["Esc", "Pause"],
    ]) {
      const row = element("div", "");
      row.className = "binding";
      element("kbd", keys, row);
      element("span", action, row);
    }
    element(
      "p",
      "Collect dropped supplies. Between waves, buy ammunition, healing or damage upgrades. Clear a campaign site to unlock the next.",
    );
    element(
      "p",
      "Behind cover, an upward chevron marks you, a downward chevron marks an enemy and a plus marks supplies. A nearby Rusher also gets a downward chevron.",
    );
    button("Back", () => {
      title();
      focus("How to Play");
    });
  }
  function setup() {
    open("setup", "Run setup", mode === "campaign" ? "Campaign" : "Endless");
    function select(
      name: string,
      choices: readonly { id: string; name: string }[],
      current: string,
      reason: (id: string, i: number) => string,
      change: (id: string) => void,
    ) {
      const l = element("label", name);
      l.className = "choice";
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", name);
      l.append(sel);
      choices.forEach((x, i) => {
        const locked = reason(x.id, i);
        const opt = new Option(x.name + (locked ? " · " + locked : ""), x.id);
        opt.disabled = !!locked;
        sel.add(opt);
      });
      sel.value = current;
      sel.onchange = () => {
        change(sel.value);
        details();
      };
    }
    select(
      "Site",
      campaignMaps,
      mapId,
      (id, i) =>
        session.canStartMap(id) ? "" : "Clear " + campaignMaps[i - 1].name,
      (id) => (mapId = id),
    );
    select(
      "Difficulty",
      difficulties,
      difficultyId,
      () => "",
      (id) => (difficultyId = id),
    );
    select(
      "Weapon",
      previewWeapons,
      weaponId,
      (id, i) =>
        session.canUseWeapon(id) ? "" : "Clear " + campaignMaps[i - 2].name,
      (id) => (weaponId = id),
    );
    const site = element("p", ""),
      gear = element("p", ""),
      challenge = element("p", "");
    function details() {
      const m = campaignMaps.find((x) => x.id === mapId),
        w = previewWeapons.find((x) => x.id === weaponId),
        d = difficulties.find((x) => x.id === difficultyId);
      if (!m || !w || !d) return;
      const best = session.best(m.id);
      site.textContent =
        m.name +
        " · " +
        m.half * 2 +
        " × " +
        m.half * 2 +
        " site · " +
        m.solids.length +
        " obstacles · " +
        (best ? "Cleared on " + best.difficultyId : "Uncleared");
      gear.textContent =
        w.name +
        " · " +
        w.damage +
        (w.firing === "spread"
          ? " damage per pellet × " + w.spread.rays + " · "
          : " damage · ") +
        w.capacity +
        " magazine · " +
        w.reserve +
        " reserve";
      challenge.textContent =
        d.name +
        " · Enemy health ×" +
        d.health +
        " · damage ×" +
        d.damage +
        " · spawn interval ×" +
        d.interval +
        " · " +
        d.reward +
        " supplies per pickup";
      if (mode === "endless")
        site.textContent +=
          " · Best wave " +
          (session.bestEndless(m.id, d.id)?.completedWaves ?? 0);
    }
    details();
    button("Start run", start, true);
    button("Back", () => {
      modes();
      focus(mode === "campaign" ? "Campaign" : "Endless");
    });
  }
  function pause() {
    if (!pausedActions) return;
    open("pause", "Paused", "Operation suspended");
    const b = button(
      "Resume",
      () => {
        if (!resumable) return;
        active();
        pausedActions?.toggle();
      },
      true,
    );
    b.disabled = !resumable;
    button("Settings", () => settings(true));
    button("Restart", () =>
      confirmAction(
        "Restart this run?",
        "Your current attempt will be lost.",
        start,
        pause,
        "Restart",
      ),
    );
    button("Main menu", () =>
      confirmAction(
        "Abandon this run?",
        "Saved records will be preserved.",
        title,
        pause,
        "Main menu",
      ),
    );
  }
  const hud = createHud(
    (actions, ready) => {
      pausedActions = actions;
      resumable = ready;
      if (screen === "active" || screen === "shop") pause();
      else if (screen === "pause") {
        const b = paper.querySelector("button");
        if (b) b.disabled = !ready;
      }
    },
    (p, c, actions) => {
      if (screen !== "active" && screen !== "shop") return;
      const r = p.run;
      const key = [
        r.wave,
        r.currency,
        r.damageLevel,
        p.health,
        p.combat.reserve,
        r.shopMessage,
      ].join("/");
      if (screen === "shop" && key === shopKey) return;
      const previous = shopPending;
      shopKey = key;
      shopPending = undefined;
      open("shop", "Wave " + r.wave + " cleared", "Intermission");
      element("h2", r.currency + " supplies");
      element("p", r.shopMessage || "Prepare for the next wave.");
      function order(id: Parameters<Actions["shop"]>[0]) {
        if (shopPending) return;
        shopPending = id;
        actions.shop(id);
        for (const b of paper.querySelectorAll("button")) b.disabled = true;
      }
      for (const o of shopOffers(p, c)) {
        const why =
          o.cap || (r.currency < o.price ? "Insufficient supplies" : "");
        const b = button(o.name + " · " + o.price + " supplies", () =>
          order(o.id),
        );
        b.dataset.action = o.id;
        b.disabled = !!why;
        element("small", o.effect + (why ? " · " + why : ""));
      }
      if (c.endless) element("p", "Uncollected drops expire on advance.");
      const limit = atWaveLimit(p, c);
      const next = button(
        limit ? "Wave limit reached" : "Start next wave",
        () => order("next"),
        true,
      );
      next.disabled = limit;
      next.dataset.action = "next";
      button("Pause", actions.toggle);
      if (previous) {
        const offer = paper.querySelector<HTMLButtonElement>(
          '[data-action="' + previous + '"]:not(:disabled)',
        );
        (offer ?? (next.disabled ? undefined : next))?.focus();
      }
    },
    () => {
      if (screen === "shop") {
        shopKey = "";
        shopPending = undefined;
        active();
      }
    },
  );
  function startFailed(message: string, restore = setup) {
    restore();
    element("p", message).role = "alert";
    focus(restore === setup ? "Start run" : "Restart");
  }

  async function start() {
    if (screen === "loading" || screen === "active") return;
    const fromPause = screen === "pause" || screen === "confirm";
    const restore = fromPause ? pause : setup;
    const generation = ++startGeneration;
    open("loading", "Preparing run", "Operations");
    element("p", "Loading gameplay...").setAttribute("role", "status");
    button("Cancel", () => {
      startGeneration++;
      restore();
    });
    let mountGame;
    try {
      ({ mountGame } = await loadGameplay());
    } catch {
      if (generation !== startGeneration) return;
      startFailed(
        "Gameplay could not load. Try starting again or reload.",
        restore,
      );
      return;
    }
    if (generation !== startGeneration) return;
    let run;
    try {
      run = session.prepare(mapId, difficultyId, weaponId, mode);
    } catch {
      startFailed("Invalid or locked selection", restore);
      return;
    }
    leave();
    run.activate();
    active();
    const attempt = run;
    let improved = false;
    stop = mountGame(
      host,
      run.configuration,
      (outcome) => {
        const update = attempt.finish(outcome);
        if (!update) return;
        if (update.changed) {
          improved = true;
          storage.save(session.records());
        }
        if (outcome.outcome === "wave-clear") return;
        const result = () => {
          open(
            "result",
            outcome.outcome === "victory"
              ? "Site secured"
              : mode === "endless"
                ? "Endless run ended"
                : "Defeated",
            mode + " / " + attempt.configuration.map.name,
          );
          element(
            "h2",
            attempt.configuration.weapon.name + " · " + difficultyId,
          );
          for (const [n, v] of [
            ["Waves cleared", outcome.completedWaves],
            ["Eliminations", outcome.eliminations],
            [
              "Simulation time",
              (outcome.ticks / SIMULATION_HZ).toFixed(1) + " s",
            ],
          ]) {
            const row = element("div", "");
            row.className = "binding";
            element("span", String(n), row);
            element("b", String(v), row);
          }
          element(
            "p",
            [
              improved ? "New personal best" : "Record unchanged",
              ...update.unlocked.map((x) => "Unlocked " + x),
              status(),
            ].join(" · "),
          );
          retrySave(result);
          button("Retry", start, true);
          button("Main menu", title);
        };
        leave();
        result();
      },
      hud,
      () => screen === "active",
      audio,
      startFailed,
    );
    const canvas = host.querySelector("canvas");
    if (canvas) {
      canvas.tabIndex = -1;
      canvas.focus();
    }
  }
  modal.onkeydown = (event) => {
    if (
      screen !== "shop" ||
      event.repeat ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return;
    const shortcuts: Record<string, string> = {
      Digit1: "ammo",
      Digit2: "heal",
      Digit3: "damage",
      KeyN: "next",
    };
    const id = shortcuts[event.code];
    if (!id) return;
    event.preventDefault();
    paper
      .querySelector<HTMLButtonElement>('[data-action="' + id + '"]')
      ?.click();
  };
  modal.oncancel = (e) => {
    e.preventDefault();
    if (screen === "pause" && resumable) {
      active();
      pausedActions?.toggle();
    } else if (
      screen === "settings" ||
      screen === "help" ||
      screen === "mode" ||
      screen === "setup"
    )
      focusAndClick("Back");
    else if (screen === "confirm" || screen === "loading")
      focusAndClick("Cancel");
    else if (screen === "shop") focusAndClick("Pause");
  };
  function focusAndClick(name: string) {
    [...paper.querySelectorAll("button")]
      .find((b) => b.textContent === name)
      ?.click();
  }
  title();
  return () => {
    leave();
    audio.dispose();
    modal.remove();
    host.classList.remove("reduce-motion", "large-hud");
  };
}
