# BETA 1.91 — visual interface pass

- Alternate-only SVG frame, button and medallion artwork, 10 glyphs, dialogue and thought presentation, seven interaction types, navigation and portal accents, discovery and committee magic effects, journal/menu and both mini-game interfaces.
- The mini-game launchers pass the active graphics mode, and the standalone default remains original.
- Four additional office dialogue lines in Russian, English and Spanish. The final checkpoint follows the actual last line. No new plot permissions or flags.
- Corrected Katrin/Irel speaker-specific pose selection in the reception and wired Kelt's portrait selection for when artwork is supplied.
- Existing scene and character bitmap artwork is not falsely marked as redrawn by this interface patch. Full redraw, missing poses and gaze corrections still outstanding. Runtime visual review required.

# BETA 1.94 — 4K asset coverage and independent sprites

- All 35 gameplay background file IDs now resolve to individual 3840 × 2160 images in the alternate pack. Committee plan remains the original schematic. Existing four committee redraws preserved.
- Newly installed redrawn backgrounds: hall (3 languages), guard corridor (3 languages), administrative desk (3 languages), secretariat. Localized brass labels retained.
- Original-composition 4K upscales, not newly redrawn: locations/beta-directorate.webp, locations/beta-kelt-door.webp, locations/beta-kelt-office.webp, locations/committee-reception.webp, locations/guard-close-en.webp, locations/guard-close-es.webp, locations/guard-close-ru.webp, locations/guard-empty.webp, locations/interrogation-dark.webp, locations/interrogation-door-en.webp, locations/interrogation-door-es.webp, locations/interrogation-door-ru.webp, locations/interrogation-entry-en.webp, locations/interrogation-entry-es.webp, locations/interrogation-entry-ru.webp, locations/interrogation-room.webp, locations/repeat-dark.webp, locations/repeat-lit.webp, locations/seated.webp, locations/switch-dark.jpg, locations/switch-lit.webp.
- Remaining native Alan and Katrin poses installed from separate extracted alpha sprites; full-length Katrin, Alan 5 additional emotions, Katrin 10 additional poses. Irel full-length alias added. Kelt and earlier alternate assets retained.
- No original image or stable version modified. Alternate menu upscaled to 4K.

# BETA 1.95 — arcane UI and magic refinement

- Alternate pack only: darker engraved dialogue and thought panels, warm metallic interaction medallions, violet portal arcs and glints (existing arrow and clipping retained), layered blue-green vestibule magic, refined door crystal.
- Original graphics, stage layout, scene state and stable game files unchanged. Reduced-motion handling retained.
- No new character or background bitmap redraws in this patch. Facial gaze and canonical art remain outstanding. Browser visual validation still required.

# BETA 1.96 — dialogue art integration

- Alternate Katrin dialogue uses transparent seated portraits, contextual gesture/explain/clasped/warning poses during Linkor and call scenes, and Irel surprise for the access exchange. Full-standing Katrin background-bearing artwork is no longer the reception fallback.
- Speaker-side correction and consistent anchored portraits; Veran's full-length welcome pose used at office exit. Existing sprite identities preserved. Alternate assets warmed and readiness events batched.
- New beta sessions default to alternate art; an explicit existing graphics choice is retained. Stable files unchanged.
- This is integration of existing art, not a new bitmap redraw or facial gaze correction. Browser visual testing and complete art replacement remain outstanding.

# BETA 1.97 — optional full-length Katrin cutout

- Added a hand-traced clipping silhouette of existing full-length artwork to the alternative pose catalogue. Not a new redraw; optional only until the edge quality is visually checked. Existing bitmap retained.

# BETA 1.98 — six newly drawn portrait assets

- Installed separate Irel neutral, explain and surprise; Veran welcome and thoughtful; Katrin handover. Previous poses preserved as alternatives where replaced.

# BETA 1.99 — visual continuity and interaction fixes

- Avoid duplicate Linkor in the handover scene once the drawn handover sprite is loaded; keep the standalone effect with fallback artwork.
- Access door uses current scene art and matching destination art, including changes to the graphics pack; updates on image readiness.
- Committee map and interaction previews use the alternate engraved theme; refined access glow. Original graphics retained.
- Syntax checked for modified JS; full browser and artistic review remain required. No further bitmap redraws in 1.99.

# BETA 2.00 — shared interaction positions and background swap

- Created interaction coordinates x/y shared per scene. Legacy alternate overrides migrated on load/import; built-in alternate wins if legacy copies disagree. Other visual styling and native controls remain pack-specific.
- Hide original scene while alternate manifest/image is loading; reveal only after decode; reject stale completions. Missing/failed replacements retain original fallback.
- Syntax and migration regression checked; iPad Safari visual confirmation remains outstanding.

# BETA 2.01 — generated art integration

- 40 actual WebP files: 10 transparent character crops, 27 UI assets, three 4K background images. New Alan/Irel poses in catalogue and guard conversation, new dialogue frame/name/advance and action states; directional arrows and swipe mechanics retained. Russian guard close-up and Veran office mapped; grand hall is an optional custom scene asset, not a replacement for the approved domed common hall. Other languages retain their existing close-up art.
- Alternate backgrounds preload in batches and swap after decode while retaining the previous image. Custom scenes inherit missing backgrounds/layers; fallback notice by version label. Existing saves not deleted.
- Syntax validation only; full Safari/gameplay and remaining character/location art review outstanding.

# BETA 2.02 — live portrait and interaction cleanup

- Adjusted Alan canvas and Irel, Veran and Katrin portrait framing, preserving aspect ratio, with a lower eye line for seated Katrin. Irel guard portrait is now an editor target. Kept explicit manual editor transforms.
- Use consistent rem201 Irel art in dialogue; older portraits remain available in the extra catalogue where already listed. Some emotion keys share the thinking pose pending new distinct redraws. Veran and Katrin retain existing artworks; their full style redraw is outstanding.
- Replaced alternate portal with vertical violet/blue vortex, moving currents, sparks, runes and traveling chevrons. Original portal retained for original graphics. Replaced alternate power button with clean transparent vector states; removed conflicting forced background and box-shadow. Other look controls have no rectangular shadow.
- JS syntax verified; browser visual verification and complete redraw remain outstanding.

# BETA 2.03 — calibrated dialogue portraits

- Ten replacement Alan and Irel sprites on a common 900x1200 alpha canvas, aligned by facial landmarks and preserving aspect ratio. Existing rem201 pose keys are retained; rem201 bitmap files are not deleted.
- Alan and Irel use the same stage baseline and comparable portrait scale in scripted dialogue, with Irel's eye line lower. Existing editor transforms remain available. Existing Veran and seated Katrin framing adjusted, not redrawn. Multiple Irel emotion keys still share a pose. Full browser visual verification outstanding.

# BETA 2.04 — open luminous scene controls

- Replaced alternate inspection, dialogue, action and power plates with transparent vector outlines, gold soft bloom and clean active state. Straight scene arrows have two disconnected hollow shapes without a circular frame, preserving direction and editor rotation. Existing portal and swipe mechanics retained; hidden markers remain dotted and unfilled.
- Suppressed native Safari tap highlight, rectangular button backgrounds and box shadows for scene controls. Editor previews use matching outlines. Original graphics untouched. Syntax verified; iPad Safari visual confirmation outstanding.

# BETA 2.05 — hall reference tracing

- Reconstructed the actual reference crop: distinct notched chevron and concave dart, thin gold ring and larger magnifier, rounded dialogue bubble with three dots, power ring. Added matching action, dotted discovery, swipe and dialogue-next artwork. Translucent interiors are confined to the drawn outlines; native rectangular tap flash suppressed. Portal simplified to the reference's blue-white elliptical energy ring. Existing geometry of the original pack and editor coordinates preserved. In-game visual equality is not claimed: only the reference crop was inspected; actual iPad visual verification remains outstanding.

# BETA 2.06 — main menu first-paint guard

- Prevent original menu background, labels and composition-specific effects from appearing while alternative artwork or local background overrides are loading. Reveal the selected menu after image decode; discard stale image completions. Preserve original mode and intentional missing-art fallback, including languages without alternative menu artwork.
- Original and stable artwork, saved settings and scene data are unchanged. Browser/iPad visual verification remains outstanding.

# BETA 2.07 — single camera handoff

- Freeze the outgoing alternate background at its own camera transform while the incoming art decodes. Apply the current transform only to the matching decoded image; synchronize native camera style changes in the same mutation cycle rather than a delayed frame. Wait for the first visible background before scripted near-walk, and keep the already-visible arrival layer until the destination background is installed (bounded wait).
- Original images, footsteps, camera paths, saved positions and story routing retained. No new artistic transition preset installed. iPad visual verification remains outstanding.

# BETA 2.08 — approved painted interaction atlas

- Installed the actual approved gold/teal artwork as 30 aligned transparent atlas cells and nine separate arrow, portal and rotated switch state images. Reference rows serve as normal, hover and active visuals. Eye replaces magnifier; hand uses simplified open palm; arrow geometry retains native direction and editor rotation. Power retains active glow. Preloaded assets and no rectangular backing.
- Portal uses teal illustrated oval plus interpolated brightness, counter-moving currents and twinkling sparks; these animations are authored to match the still reference, not copied from an existing animation. Switch artwork rotated for original vertical swipe mechanic, sphere changes ends with direction. Scene coordinates and original graphics retained. Editor thumbnails share atlas. No character or scene changes. Preserves 2.07 camera handoff. Syntax checked; live visual validation on iPad not yet performed.

# BETA 2.09 — per-arrow scene transition settings

- Arrow editor: automatic, original/scripted, cinematic fade, blue-green magic ripple, one gentle approach, mist and no added effect. 200–1800 ms duration, 0–100% intensity, preview on current scene without travel. Automatic uses original scripted behavior for existing native arrows, cinematic for configured destinations, ripple for portal shape. Shared across graphics packs; stored per scene and element, included in import/export and undo.
- Effects use one temporary stage layer and wait for the destination art. Existing scripted footsteps are not replaced; the gentle approach preset is a visual effect, not a new walking route or sound. Reduced-motion mode skips new live effects. Stable files unchanged; iPad testing pending.

# BETA 2.10 — consistent arrow glow and settings polish

- Comic arrows share a visible idle gold glow, including planned destination markers; touch devices no longer use sticky hover art for standard arrows. Pointer/keyboard active states and explicit editor opacity/glow settings are retained. Original pack retains its existing appearance and destination state behavior; portal mechanics unchanged.
- Built-in graphics names are fixed to «Оригинал» and «Комикс», retaining their original IDs for saved scene data. Existing built-in legacy names are normalized, including imported backups; custom packs keep names and remain renameable.
- Opening settings focuses the dialog title, not the native language select. Language selection opens only by deliberate user interaction. JS syntax and pack migration regression checked; iPad Safari visual testing pending.

# BETA 2.11 — physical arrow feedback across both graphics packs

- Original and Comic non-portal arrows use constant idle brightness; independent idle pulse phases and sticky CSS hover/focus/active art no longer alter brightness. Press feedback follows actual pointer or keyboard events, cleared on release, cancel, drag, focus loss, scene removal or graphics change. Planned destination markers retain routing behavior but no longer dim the arrow. Explicit editor filters/opacity on buttons preserved. Portals retain their own effects.
- Syntax and simulated pointer lifecycle verified. Actual iPad Safari rendering remains to be verified.

# BETA 2.12 — restore synchronized arrow breathing

- Both built-in graphics packs again have a gentle 2.8-second gold glow pulse. A single absolute-time phase on the stage is inherited by every standard arrow, including newly created scene markers; no per-arrow idle animation can drift or restart after tapping. Portals retain their existing effects. Explicit physical press feedback from 2.11 remains separate; release returns to the current shared phase. Stops when motion is disabled, reduced motion requested, or scene/page hidden. Editor transforms and explicit per-button glow retained. Syntax and shared phase math checked; iPad visual confirmation outstanding.

# BETA 2.13 — restore the original expanding arrow outline

- Restored the original algar-arrow-echo endpoints (2.4 s, scale 1.03 to 1.24, opacity .9 to .4) using the shared phase clock. The filled arrow no longer changes brightness during idle. Original uses its actual existing SVG echo path; Comic uses the matching vector outline behind the painted arrow, not a circle. No per-arrow animation restart on touch. Press feedback, editor transforms, portal behavior and reduced-motion support are retained. The Comic outline is a vector approximation of painted art; actual iPad visual confirmation outstanding.

# BETA 2.14 — separate menu art and typeset buttons

- Source menu plate shapes are extracted into independent transparent Canvas-generated image URLs, with the original blank international plate art and Comic enamel repaired only under its lettering. Backdrop plate areas are reconstructed separately; original source illustrations remain unmodified. Live HTML buttons retain the original controller and translations. Comic settings has its own pointed gold/teal frame. The pre-existing non-Russian fallback illustration is retained; Comic plate styling is applied to it. Custom uploaded menu backgrounds are left unmodified. Failed extraction falls back to the existing menu. No scene or arrow changes. Actual iPad Safari rendering and the reconstructed areas require visual confirmation.
