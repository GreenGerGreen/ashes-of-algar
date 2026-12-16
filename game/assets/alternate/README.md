# Alternative art pack

The switch selects separate drawings, not color filters. Add finished art under this directory and register the original asset paths in manifest.json. Empty entries fall back to normal art. Do not copy an original image merely to fill the manifest.

Example (paths illustrative; not present):

```json
{"format":"algar-alternate-art-v1","menu":{"ru":{"src":"assets/alternate/menu/background-ru.webp","bakedLabels":true}},"assets":{"assets/locations/committee-common.webp":"assets/alternate/locations/committee-common.webp","assets/characters/alan/pose-1.webp":"assets/alternate/characters/alan/pose-1.webp"}}
```

Scene images should be 16:9, preferably 3840 × 2160. Character pose images must retain alpha, facing, and alignment of the corresponding existing sprite; preserve dimensions/padding for Alan's canvas. All seven Alan poses need separate images. Other actor sprites are mapped by original path. No new reference JPEGs are included yet.
