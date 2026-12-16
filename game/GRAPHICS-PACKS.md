# BETA 1.82 — Графические комплекты

- Original and alternative pack IDs, background keys and built-in alternate art are preserved.
- Named packs use independent background/menu keys, scene layer arrays and element visual overrides. Missing overrides fall back to original artwork. The original interaction definitions, text, actions, routes and state remain shared.
- Pack registry and scene overrides are included in constructor project export/publication. No existing published project or original art is overwritten by this code change.
- A new pack is empty until artwork is supplied; this is infrastructure, not a complete graphical remaster. Native SVG/CSS effects, full per-pack dialogue layout and a general per-pack asset manifest are not yet independently authorable.
