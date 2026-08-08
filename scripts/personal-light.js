/**
 * Personal Light — FoundryVTT Module
 * v1.1.0 — v14 compatible (ApplicationV2), extinguish on incapacitated,
 * stealth auto-dim, per-actor default preset.
 */

const MODULE_ID = "personal-light";

// ─── Light Source Presets ────────────────────────────────────────────────────
const PRESETS = {
  torch: {
    label: "Torch",
    icon: "fa-fire",
    bright: 20, dim: 40,
    color: "#ff9329", alpha: 0.6,
    angle: 360, rotation: 0,
    animation: { type: "torch", speed: 5, intensity: 5 },
  },
  candle: {
    label: "Candle",
    icon: "fa-candle-holder",
    bright: 5, dim: 10,
    color: "#ffaa44", alpha: 0.4,
    angle: 360, rotation: 0,
    animation: { type: "torch", speed: 8, intensity: 7 },
  },
  lanternOpen: {
    label: "Hooded Lantern (Open)",
    icon: "fa-lightbulb",
    bright: 30, dim: 60,
    color: "#ffcc66", alpha: 0.5,
    angle: 360, rotation: 0,
    animation: { type: "torch", speed: 2, intensity: 2 },
  },
  lanternClosed: {
    label: "Hooded Lantern (Closed)",
    icon: "fa-lightbulb",
    bright: 0, dim: 5,
    color: "#ffaa44", alpha: 0.4,
    angle: 360, rotation: 0,
    animation: { type: "none", speed: 5, intensity: 5 },
  },
  lightSpell: {
    label: "Light Spell",
    icon: "fa-sun",
    bright: 20, dim: 40,
    color: "#ffffff", alpha: 0.5,
    angle: 360, rotation: 0,
    animation: { type: "pulse", speed: 3, intensity: 3 },
  },
  danceOfLights: {
    label: "Dancing Lights",
    icon: "fa-sparkles",
    bright: 0, dim: 10,
    color: "#aaddff", alpha: 0.4,
    angle: 360, rotation: 0,
    animation: { type: "fairy", speed: 5, intensity: 5 },
  },
  bullseye: {
    label: "Bullseye Lantern",
    icon: "fa-flashlight",
    bright: 60, dim: 120,
    color: "#ffdd88", alpha: 0.6,
    angle: 53, rotation: 90,
    animation: { type: "torch", speed: 2, intensity: 2 },
    followRotation: true,
  },
  custom: {
    label: "Custom",
    icon: "fa-sliders",
    bright: 20, dim: 40,
    color: "#ffffff", alpha: 0.5,
    angle: 360, rotation: 0,
    animation: { type: "none", speed: 5, intensity: 5 },
  },
};

const ANIM_TYPES = [
  { value: "none",         label: "None" },
  { value: "torch",        label: "Torch (flicker)" },
  { value: "pulse",        label: "Pulse" },
  { value: "chroma",       label: "Chroma" },
  { value: "wave",         label: "Wave" },
  { value: "fog",          label: "Fog" },
  { value: "sunburst",     label: "Sunburst" },
  { value: "dome",         label: "Light Dome" },
  { value: "emanation",    label: "Emanation" },
  { value: "hexa",         label: "Hex Dome" },
  { value: "ghost",        label: "Ghostly Light" },
  { value: "energy",       label: "Energy Field" },
  { value: "roiling",      label: "Roiling Mass" },
  { value: "hole",         label: "Black Hole" },
  { value: "fairy",        label: "Fairy Light" },
  { value: "bewitching",   label: "Bewitching Wave" },
  { value: "vortex",       label: "Vortex" },
  { value: "witchwave",    label: "Witch Wave" },
  { value: "rainbowswirl", label: "Rainbow Swirl" },
];

const BULLSEYE_DIRS = [
  { value: 0,   label: "↑ North" },
  { value: 45,  label: "↗ Northeast" },
  { value: 90,  label: "→ East" },
  { value: 135, label: "↘ Southeast" },
  { value: 180, label: "↓ South" },
  { value: 225, label: "↙ Southwest" },
  { value: 270, label: "← West" },
  { value: 315, label: "↖ Northwest" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getFlag(token, key)          { return token.document.getFlag(MODULE_ID, key); }
async function setFlag(token, key, v) { return token.document.setFlag(MODULE_ID, key, v); }
function isLightActive(token)         { return !!getFlag(token, "active"); }
function getChosenPreset(token)       { return getFlag(token, "preset") ?? getActorDefaultPreset(token) ?? "torch"; }

function getActorDefaultPreset(token) {
  return token.document.actor?.getFlag(MODULE_ID, "defaultPreset") ?? null;
}

function buildLightConfig(token) {
  const presetId = getChosenPreset(token);
  const base = foundry.utils.deepClone(PRESETS[presetId] ?? PRESETS.torch);
  if (presetId === "custom") {
    const saved = getFlag(token, "customConfig") ?? {};
    foundry.utils.mergeObject(base, saved);
  }
  if (presetId === "bullseye") {
    const savedDir = getFlag(token, "bullseyeDirection");
    if (savedDir !== undefined && savedDir !== null) base.rotation = Number(savedDir);
  }
  return base;
}

// ─── Apply / Remove Light ────────────────────────────────────────────────────

async function applyLight(token, active) {
  if (active) {
    const cfg = buildLightConfig(token);
    const updateData = {
      "light.bright":              cfg.bright,
      "light.dim":                 cfg.dim,
      "light.color":               cfg.color,
      "light.alpha":               cfg.alpha,
      "light.angle":               cfg.angle ?? 360,
      "light.animation.type":      cfg.animation.type,
      "light.animation.speed":     cfg.animation.speed,
      "light.animation.intensity": cfg.animation.intensity,
    };
    if (cfg.followRotation) updateData["rotation"] = Number(cfg.rotation ?? 0);
    await token.document.update(updateData);
  } else {
    await token.document.update({
      "light.bright": 0, "light.dim": 0, "light.color": null,
      "light.alpha": 0.5, "light.angle": 360,
      "light.animation.type": "none",
      "light.animation.speed": 5,
      "light.animation.intensity": 5,
    });
  }
}

// ─── Token HUD Hook ──────────────────────────────────────────────────────────

Hooks.on("renderTokenHUD", (hud, htmlOrElement, data) => {
  const token = hud.object;
  const html = htmlOrElement instanceof HTMLElement ? $(htmlOrElement) : htmlOrElement;
  if (!token.isOwner) return;

  const active = isLightActive(token);
  const preset = PRESETS[getChosenPreset(token)] ?? PRESETS.torch;

  const btn = $(`
    <div class="control-icon personal-light-btn ${active ? "active" : ""}"
         title="Personal Light${active ? " — ON" : ""} (right-click to configure)">
      <i class="fas ${preset.icon}"></i>
    </div>
  `);

  btn.on("click", async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const nowActive = !isLightActive(token);
    await setFlag(token, "active", nowActive);
    await applyLight(token, nowActive);
    btn.toggleClass("active", nowActive);
    btn.attr("title", `Personal Light — ${nowActive ? "ON" : "OFF"} (right-click to configure)`);
  });

  btn.on("contextmenu", (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    new PersonalLightConfig(token).render({ force: true });
  });

  const leftCol = html.find(".col.left");
  const rightCol = html.find(".col.right");
  const anyCol   = html.find(".col");
  if (leftCol.length)       leftCol.append(btn);
  else if (rightCol.length) rightCol.append(btn);
  else if (anyCol.length)   anyCol.first().append(btn);
  else                      html.append(btn);
});

// ─── Extinguish on Incapacitated ─────────────────────────────────────────────

Hooks.on("updateActor", async (actor, changes) => {
  if (!game.user.isGM) return;
  const hpChange = foundry.utils.getProperty(changes, "system.attributes.hp.value");
  if (hpChange === undefined) return;
  if (hpChange > 0) return;

  // Find all active tokens on canvas for this actor
  for (const token of canvas.tokens.placeables) {
    if (token.document.actorId !== actor.id) continue;
    if (!isLightActive(token)) continue;
    await setFlag(token, "active", false);
    await applyLight(token, false);
    ui.notifications.info(`${token.name}'s light has been extinguished.`);
  }
});

// ─── Stealth Auto-Dim ────────────────────────────────────────────────────────

Hooks.on("updateActor", async (actor, changes) => {
  if (!game.user.isGM) return;
  // dnd5e stores stealth condition / hidden status differently per version;
  // we watch for the Hidden condition being applied (conditionId = "hidden" in dnd5e 2024)
  const conditions = foundry.utils.getProperty(changes, "system.conditions");
  if (!conditions) return;

  const isHidden = !!conditions["hidden"] || !!conditions["invisible"];
  for (const token of canvas.tokens.placeables) {
    if (token.document.actorId !== actor.id) continue;
    if (!isLightActive(token)) continue;
    const currentPreset = getChosenPreset(token);
    if (isHidden && currentPreset !== "lanternClosed") {
      await setFlag(token, "presetBeforeStealth", currentPreset);
      await setFlag(token, "preset", "lanternClosed");
      await applyLight(token, true);
      ui.notifications.info(`${token.name}'s light has been dimmed for stealth.`);
    } else if (!isHidden) {
      const prev = getFlag(token, "presetBeforeStealth");
      if (prev) {
        await setFlag(token, "preset", prev);
        await setFlag(token, "presetBeforeStealth", null);
        await applyLight(token, true);
      }
    }
  }
});

// ─── Configuration Dialog (ApplicationV2) ────────────────────────────────────

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

class PersonalLightConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(token, options = {}) {
    super(options);
    this.token = token;
  }

  static DEFAULT_OPTIONS = {
    id: "personal-light-config",
    window: { title: "Personal Light Configuration" },
    position: { width: 440, height: "auto" },
    form: { handler: PersonalLightConfig.#onSubmit, submitOnChange: false, closeOnSubmit: true },
    tag: "form",
  };

  static PARTS = {
    form: { template: `modules/${MODULE_ID}/templates/config.html` },
  };

  async _prepareContext(options) {
    const presetId     = getChosenPreset(this.token);
    const customConfig = getFlag(this.token, "customConfig") ?? {};
    const custom       = foundry.utils.mergeObject(
      foundry.utils.deepClone(PRESETS.custom), customConfig, { inplace: false }
    );
    const savedDir     = getFlag(this.token, "bullseyeDirection") ?? PRESETS.bullseye.rotation;
    const actorDefault = getActorDefaultPreset(this.token);

    return {
      presets:      Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label, selected: id === presetId })),
      selectedPreset: presetId,
      custom,
      animTypes:    ANIM_TYPES.map(a => ({ ...a, selected: a.value === (custom.animation?.type ?? "none") })),
      bullseyeDirs: BULLSEYE_DIRS.map(d => ({ ...d, selected: d.value === savedDir })),
      actorDefault,
    };
  }

  static async #onSubmit(event, form, formData) {
    const data     = formData.object;
    const token    = this.token;
    const presetId = data["preset"];

    await setFlag(token, "preset", presetId);

    // Save as actor default if checked
    if (data["saveAsDefault"] && token.document.actor) {
      await token.document.actor.setFlag(MODULE_ID, "defaultPreset", presetId);
      ui.notifications.info(`Personal Light: "${PRESETS[presetId]?.label}" saved as default for ${token.document.actor.name}.`);
    }

    if (presetId === "bullseye") {
      await setFlag(token, "bullseyeDirection", Number(data["bullseye.direction"]));
    }

    if (presetId === "custom") {
      await setFlag(token, "customConfig", {
        bright: Number(data["custom.bright"]),
        dim:    Number(data["custom.dim"]),
        color:  data["custom.color"],
        alpha:  Number(data["custom.alpha"]),
        animation: {
          type:      data["custom.animation.type"],
          speed:     Number(data["custom.animation.speed"]),
          intensity: Number(data["custom.animation.intensity"]),
        },
      });
    }

    if (isLightActive(token)) await applyLight(token, true);
    ui.notifications.info(`Personal Light: preset set to "${PRESETS[presetId]?.label ?? presetId}".`);
  }

  _onRender(context, options) {
    const html = $(this.element);

    const toggleSections = () => {
      const sel = html.find('[name="preset"]').val();
      html.find(".custom-section").toggle(sel === "custom");
      html.find(".bullseye-section").toggle(sel === "bullseye");
    };
    html.find('[name="preset"]').on("change", toggleSections);
    toggleSections();

    html.find(".range-row input[type=range]").on("input", function () {
      $(this).siblings(".range-value").text($(this).val());
    });
  }
}

// ─── Module Init ─────────────────────────────────────────────────────────────

Hooks.once("init", () => console.log(`${MODULE_ID} | Initializing Personal Light`));
Hooks.once("ready", () => console.log(`${MODULE_ID} | Personal Light ready`));
