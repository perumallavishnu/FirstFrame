# Lens and camera teardown

Method from the [teardown skill](../.claude/skills/teardown/SKILL.md) (installed at commit a91262a):
- **Reference first:** Canon's product photos, plus three real lens front views supplied by the project owner.
- **One number drives each part:** the iris is set by the f-number, the zoom ring and inner barrel by the focal length.
- **The part doing the work opens up:** the iris visibly closes as you stop down.
- **Before and after:** each change is checked on matching frames.

Date: 2026-12-10.

## What a lens front is made of (outside in)

| # | Part | What it looks like in a real photo | Model |
|---|---|---|---|
| 1 | Filter-thread rim | A fine raised border at the very edge | `LENS_BezelLipOuter`, gloss black, so it catches a thin highlight |
| 2 | Front ring | Matte black. Carries `CANON LENS <model>` in light grey capitals, with the filter size (φ49mm and so on) upside down at the bottom | `LENS_PrintFront` and `LENS_PrintFilter`, bent around the ring by `ring_text()` |
| 3 | Inner border | A second raised lip round the glass | `LENS_BezelLipInner` |
| 4 | Retaining ring | A polished ring holding the front element | `LENS_RetainRing` |
| 5 | Front element | Dark glass with a green or teal cast from multi-coating, and window reflections | `LENS_FrontElement`: see-through physical material with a clear top coat and thin-film iridescence |
| 6 | Element and spacer rings | Thin concentric circles stepping down into the barrel, each with a bright inner edge | `LENS_InnerRim0..6`, satin dark metal |
| 7 | Inner elements | Amber or green reflections deeper in | `LENS_InnerGlass` and `LENS_Elements`, faint see-through glass |
| 8 | Iris | Dark, near-black blades forming a 7- or 9-sided opening, which shrinks and turns as you stop down | Built live per lens as a charcoal annulus (`#26272b`) with a darker seam on each blade edge and a black backing ring. The opening scales with 1/N; the blade count comes from Canon's specs |

## Barrel (rear to front)

| Part | Detail | Model |
|---|---|---|
| Bayonet and contacts | Metal mount with three tabs and 12 gold contacts | `LENS_Bayonet`, `LENS_Contacts` |
| Mount index | Red dot | `LENS_MountIndex` |
| Fixed barrel | Smooth matte polymer, with "Canon" and the focal length printed | `LENS_Barrel`, `LENS_Print*` |
| Zoom ring | Raised rubber ribs, with a focal-length scale band | `LENS_ZoomRing`, 96 raised ribs (all zoom lenses) |
| Control or focus ring | Fine diamond knurl: small pyramids in a crosshatch, the grip Canon uses on RF control rings | `LENS_ControlRing`, a real diamond pattern cut into the mesh: 80 cells around, 1.5 mm pitch, 0.22 mm deep (all lenses) |
| Inner barrel | Slides forward when zooming or unparking | `LENS_InnerBarrel` |

## Iris blade counts (Canon specifications)

| Lens | Blades |
|---|---|
| RF-S18-45mm F4.5-6.3 IS STM | 7 |
| RF50mm F1.8 STM | 7 |
| RF-S55-210mm F5-7.1 IS STM | 7 |
| RF-S10-18mm F4.5-6.3 IS STM | 7 |
| RF-S18-150mm F3.5-6.3 IS STM | 7 |
| RF16mm F2.8 STM | 7 |
| RF28mm F2.8 STM | 7 |
| RF35mm F1.8 MACRO IS STM | 9 |
| RF85mm F2 MACRO IS STM | 9 |
| RF100-400mm F5.6-8 IS USM | 9 |

## Problems found, and the fix for each

| Problem (before) | Cause | Fix (after) |
|---|---|---|
| Only the kit lens showed the rings, coating and depth; the RF 50 and other shelf lenses showed a flat disc | Each shelf lens has "educational" element discs wider than its front glass, opaque, sitting just behind it | Element discs and the inner glass are now faint see-through glass; the depth rings and the iris show through on every lens |
| Changing the aperture did nothing visible from the front | The live iris was hidden behind those discs, and behind a fixed decorative octagon | The fixed octagon is gone and the live iris is visible. It closes and turns with the f-number, as a real lens does |
| Shelf lenses had smooth zoom and focus rings | Only the kit lens had raised geometry; the others had a texture only | Raised ribs and knurl on every lens |
| The hero story swapped lenses and snapped back | A second swap at 90% scroll with no transition | One swap, while the lens is pulled out; it stays to the end (fixed in the previous release) |

## Checked after the fix (RF 50, head-on, in the browser)
- **f/1.8:** the iris is open wider than the smallest inner ring, so no blades show (true of a real lens wide open).
- **f/5.6:** the blades close into the centre.
- **f/16:** only a small dark hole is left.
- The iris opening radius in the scene measured 11.6 mm at f/1.8 and 1.3 mm at f/16, scaling with 1/N.
- The blades are clamped to the iris housing, so none of them pass through the barrel.

## Grips by lens type
- **Zoom lenses** (RF-S 18-45 kit, RF-S 10-18, RF-S 18-150, RF-S 55-210, RF 100-400): a wide rubber zoom ring with raised ribs, plus the knurled control ring.
- **Primes** (RF 16, RF 28, RF 35 Macro, RF 50, RF 85 Macro): no zoom ring; the knurled control or focus ring is the only grip.
- The knurl is geometry, not a texture, so it catches light as the lens turns.

## Still approximate
- The RF 85 and RF 100-400 have no Canon product photos, so their outlines come from published dimensions.
- Element positions and sizes inside each lens are illustrative. Canon does not publish optical diagrams for these lenses at this level of detail.
