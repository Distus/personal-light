/**
 * Personal Light — FoundryVTT Module
 * Adds a HUD toggle button so players can turn their token into a light source,
 * selecting from built-in presets or a fully custom configuration.
 */

const MODULE_ID = "personal-light";

// ─── Light Source Presets ────────────────────────────────────────────────────
const PRESETS = {
  torch: {
    label: "Torch",
    icon: "fa-fire",
    bright: 20,
    dim: 40,
    color: "#ff9329",
    alpha: 0.6,
    angle: 360,
    rotation: 0,
    animation: { type: "torch", speed: 5, intensity: 5 },
  },
  candle: {
    label: "Candle",
    icon: "fa-candle-holder",
    bright: 5,
    dim: 10,
    color: "#ffaa44",
    alpha: 0.4,
    angle: 360,
    rotation: 0,
    animation: { type: "torch", speed: 8, intensity: 7 },
  },
  lanternOpen: {
    label: "Hooded Lantern (Open)",
    icon: "fa-lightbulb",
    bright: 30,
    dim: 60,
    color: "#ffcc66",
    alpha: 0.5,
    angle: 360,
    rotation: 0,
    animation: { type: "torch", speed: 2, intensity: 2 },
  },
  lanternClosed: {
    label: "Hooded Lantern (Closed)",
    icon: "fa-lightbulb",
    bright: 0,
    dim: 5,
    color: "#ffaa44",
    alpha: 0.4,
    angle: 360,
    rotation: 0,
    animation: { type: "none", speed: 5, intensity: 5 },
  },
  lightSpell: {
    label: "Light Spell",
    icon: "fa-sun",
    bright: 20,
    dim: 40,
    color: "#ffffff",
    alpha: 0.5,
    angle: 360,
    rotation: 0,
    animation: { type: "pulse", speed: 3, intensity: 3 },
  },
  danceOfLights: {
    label: "Dancing Lights",
    icon: "fa-sparkles",
    bright: 0,
    dim: 10,
    color: "#aaddff",
    alpha: 0.4,
    angle: 360,
    rotation: 0,
    animation: { type: "fairy", speed: 5, intensity: 5 },
  },
  bullseye: {
    label: "Bullseye Lantern",
    icon: "fa-flashlight",
    bright: 60,
    dim: 120,
    color: "#ffdd88",
    alpha: 0.6,
    angle: 53,
    rotation: 90,
    animation: { type: "torch", speed: 2, intensity: 2 },
    followRotation: true,
  },
  custom: {
    label: "Custom",
    icon: "fa-sliders",
    bright: 20,
    dim: 40,
    color: "#ffffff",
    alpha: 0.5,
    angle: 360,
    rotation: 0,
    animation: { type: "none", speed: 5, intensity: 5 },
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getFlag(token, key) {
  return token.document.getFlag(MODULE_ID, key);
}

async function setFlag(token, key, value) {
  return token.document.setFlag(MODULE_ID, key, value);
}

function isLightActive(token) {
  return !!getFlag(token, "active");
}

function getChosenPreset(token) {
  return getFlag(token, "preset") ?? "torch";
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

    // In Foundry v13 light.rotation was removed; the cone follows token rotation.
    // Set token.rotation directly for directional presets.
    if (cfg.followRotation) {
      updateData["rotation"] = Number(cfg.rotation ?? 0);
    }

    await token.document.update(updateData);
  } else {
    await token.document.update({
      "light.bright":              0,
      "light.dim":                 0,
      "light.color":               null,
      "light.alpha":               0.5,
      "light.angle":               360,
      "light.animation.type":      "none",
      "light.animation.speed":     5,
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
  const presetId = getChosenPreset(token);
  const preset = PRESETS[presetId] ?? PRESETS.torch;

  const btn = $(`
    <div class="control-icon personal-light-btn ${active ? "active" : ""}"
         title="Personal Light${active ? " — ON" : ""} (right-click to configure)">
      <i class="fas ${preset.icon}"></i>
    </div>
  `);

  btn.on("click", async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const nowActive = !isLightActive(token);
    await setFlag(token, "active", nowActive);
    await applyLight(token, nowActive);
    btn.toggleClass("active", nowActive);
    btn.attr("title", `Personal Light — ${nowActive ? "ON" : "OFF"} (right-click to configure)`);
  });

  btn.on("contextmenu", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    new PersonalLightConfig(token).render(true);
  });

  const leftCol = html.find(".col.left");
  const rightCol = html.find(".col.right");
  const anyCol   = html.find(".col");

  if (leftCol.length)      leftCol.append(btn);
  else if (rightCol.length) rightCol.append(btn);
  else if (anyCol.length)   anyCol.first().append(btn);
  else                      html.append(btn);
});

// ─── Configuration Dialog ────────────────────────────────────────────────────

class PersonalLightConfig extends FormApplication {
  constructor(token, options = {}) {
    super({}, options);
    this.token = token;
  }

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "personal-light-config",
      title: "Personal Light Configuration",
      template: `modules/${MODULE_ID}/templates/config.html`,
      width: 420,
      height: "auto",
      closeOnSubmit: true,
    });
  }

  getData() {
    const presetId = getChosenPreset(this.token);
    const customConfig = this.token.document.getFlag(MODULE_ID, "customConfig") ?? {};
    const custom = foundry.utils.mergeObject(
      foundry.utils.deepClone(PRESETS.custom),
      customConfig,
      { inplace: false }
    );

    const animTypes = [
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

    return {
      presets: Object.entries(PRESETS).map(([id, p]) => ({
        id,
        label: p.label,
        icon: p.icon,
        selected: id === presetId,
      })),
      selectedPreset: presetId,
      custom,
      animTypes: animTypes.map(a => ({
        ...a,
        selected: a.value === (custom.animation?.type ?? "none"),
      })),
    };
  }

  async _updateObject(_event, formData) {
    const presetId = formData["preset"];
    await setFlag(this.token, "preset", presetId);

    if (presetId === "bullseye") {
      const dir = Number(formData["bullseye.direction"]);
      await setFlag(this.token, "bullseyeDirection", dir);
    }

    if (presetId === "custom") {
      const customConfig = {
        bright: Number(formData["custom.bright"]),
        dim: Number(formData["custom.dim"]),
        color: formData["custom.color"],
        alpha: Number(formData["custom.alpha"]),
        animation: {
          type:      formData["custom.animation.type"],
          speed:     Number(formData["custom.animation.speed"]),
          intensity: Number(formData["custom.animation.intensity"]),
        },
      };
      await setFlag(this.token, "customConfig", customConfig);
    }

    if (isLightActive(this.token)) await applyLight(this.token, true);

    ui.notifications.info(`Personal Light: preset set to "${PRESETS[presetId]?.label ?? presetId}".`);
  }

  activateListeners(html) {
    super.activateListeners(html);

    const toggleSections = () => {
      const sel = html.find('[name="preset"]').val();
      html.find(".custom-section").toggle(sel === "custom");
      html.find(".bullseye-section").toggle(sel === "bullseye");
    };
    html.find('[name="preset"]').on("change", toggleSections);
    toggleSections();

    // Pre-select saved bullseye direction
    const savedDir = getFlag(this.token, "bullseyeDirection") ?? PRESETS.bullseye.rotation;
    html.find('[name="bullseye.direction"]').val(String(savedDir));

    // Live slider labels
    html.find("input[type=range]").on("input", function () {
      $(this).next(".range-value").text($(this).val());
    });
  }
}

// ─── Module Init ─────────────────────────────────────────────────────────────

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing Personal Light module`);
});

Hooks.once("ready", () => {
  console.log(`${MODULE_ID} | Personal Light ready`);
});
