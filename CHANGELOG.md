# Changelog

All notable changes to Personal Light will be documented here.

## [1.1.0] - 2026-08-07
### Added
- Ported `PersonalLightConfig` from `FormApplication` to `ApplicationV2` for full v14 compatibility
- Replaced deprecated `colorPicker` Handlebars helper with native `<color-picker>` element
- Extinguish on incapacitated: light automatically turns off when a token drops to 0 HP
- Stealth auto-dim: light automatically switches to Hooded Lantern (Closed) when the Hidden/Invisible condition is applied, and restores the previous preset when removed
- Per-actor default preset: players can save their preferred preset to the actor so it persists if the token is replaced
- Minimum Foundry version raised to v12; verified on v14

## [1.0.0] - 2026-08-07
### Added
- Token HUD button to toggle personal light on/off (left-click)
- Right-click HUD button to open light configuration dialog
- Built-in presets: Torch, Candle, Hooded Lantern (Open), Hooded Lantern (Closed), Light Spell, Dancing Lights, Bullseye Lantern, Custom
- Bullseye Lantern: 53° directional cone with 8-direction compass picker, rotates with token facing
- Custom preset: full control over bright/dim radius, color, luminosity, and all Foundry animation types
- Per-token flag persistence across sessions
- Compatible with Foundry VTT v11, v12, and v13
