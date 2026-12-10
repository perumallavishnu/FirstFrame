# Camera simulators: what the best ones do, and where FirstFrame falls short

Researched 2026-12-09. Each claim about another product comes from its own public page, linked at the end.

## The field

| Simulator | What the scene is made of | Controls | Learning structure | What stands out |
|---|---|---|---|---|
| **CamSim** (camsim.damoat.com) | Real places captured as HDR panoramas (16 scenes) | 37 real bodies, 142 real lenses, P/A/S/M/Bulb, metering, face and eye AF, IS, ND filters, flash with high-speed and slow sync | 29 lessons in 2 courses. Practice missions are checked against the photo you take. You predict the result before shooting, and older lessons come back on a spaced-review schedule | Photos are "developed from physics": bokeh shaped by the aperture blades, long-exposure ghosts, noise that grows with ISO and smaller sensors, histogram and shot data on review. Saved photos carry camera and lens data |
| **Photography Icon** | 8 real photographs, each with an estimated depth map | Third-stop aperture, shutter 1/8000 to 30 s, ISO 50 to 51200, metering, focus distance, focal length, white balance in Kelvin, ND 3/6/10, handheld or tripod, four sensor sizes | 21 challenges ("Blur the background", "Keep the stars as points") that pass only with a good exposure | Recomputes the real photo from depth and optics formulas instead of blurring it. Coach panel shows near and far sharp limits. Honest "what the simulator cannot show" section |
| **SuperSnimki games** | Member photos and generated scenes | Expopara: zoom, aperture, shutter, AF/MF, tripod | 19 small games, scores up to 100, leaderboards, achievements | "Develop": match a reference image by editing. "Guess the settings": answers come from real EXIF. Login needed to score |
| **Camera Simplified** | Not stated | Aperture, shutter, ISO, exposure scale, A/S/M modes | Challenges with a target-look reference image, a final quiz, XP | Live feedback in words, such as "Background is still quite sharp" |
| **PixelKey exposure game** | 5 real photo briefs | Aperture, shutter, ISO, meter | Scored out of 100 for exposure and for meeting the brief | Short, focused rounds |
| **Lens simulators** (Nikon, Canon, Prospekt, Peter Wey) | Real photos | Focal length, sensor format | None | Compare field of view across focal lengths and sensor sizes |

## What the best ones share
1. **Real light, not drawn light.** CamSim shoots real HDR places; Photography Icon re-develops real photos from a depth map. Neither applies a blur filter to a cartoon scene.
2. **A test that checks the photo, not the slider.** The challenge passes when the picture has the property you were asked for, and the exposure is right.
3. **Feedback in plain words** at the moment you change something, plus a review screen with a histogram and shot data.
4. **Prediction and repetition.** CamSim asks you to predict the result first, and brings old lessons back later.
5. **Honesty about limits.**

## Where FirstFrame stands

### What we already do better than all of them
- **A photo-accurate camera you physically operate.** Nobody else has the real body, its buttons, its menus on the rear screen, its ports, the battery and card coming out, and lenses that fit the mount. CamSim and the others give you sliders; we give you the camera you would buy.
- **One state for everything.** The menu, the dial, the 3D camera and the simulator all change the same settings.
- **Free and open,** with no adverts and no login. CamSim and Photography Icon carry adverts; SuperSnimki needs an account to score.

### Gaps, worst first
1. **The scenes look like a toy.** Our scenes are procedural shaders and simple 3D models. The best simulators use real photographs or real HDR captures. This is the gap you named, and it is the biggest one.
2. **No "match this photo" test.** None of the leaders has quite the exam you described (show the target photo, recreate it with aperture, shutter and ISO), so this would set us apart. SuperSnimki does it only for editing.
3. **Motion is fake.** Real shutter-speed practice needs real movement. Nobody uses real video frames for this yet, so it is open ground for us.
4. **No lens-for-the-job or weather teaching.** Lens simulators show field of view only. Nobody teaches which of *your* lenses to take for portraits, sport, landscapes, macro or the night sky, or what to do in rain, fog, snow, harsh sun or humid air.
5. **Thin feedback.** We score missions, but we don't say in words what is wrong while you adjust, and there is no near/far sharpness readout.
6. **No prediction or spaced review.**
7. **Missing controls the leaders have:** white balance in Kelvin, ND filters, focus distance with a sharp-zone readout, and handheld versus tripod.

## The plan

### 1. Real scenes instead of toy 3D (fixes gaps 1 and 3)
Replace the procedural scenes with three kinds of real material, all free to use:
- **Real HDR places** from [Poly Haven](https://polyhaven.com/hdris), which publishes its HDR panoramas under CC0. HDR keeps the true brightness range, so an overexposed sky really blows out and a night street really goes noisy when you push ISO.
- **Real video for movement.** Clips filmed at 60 frames per second or higher, such as a waterfall, traffic, a cyclist or a spinning fan. The shutter speed then decides how many real frames are blended: 1/1000 s takes one frame, 1/30 s blends two, one second blends sixty. That gives real motion blur, made from real movement.
- **A depth map for every scene**, so the background blur grows with the aperture and the focus distance as it does through a real lens. Depth comes from a depth-estimation model run once on our machine, or from Blender for scenes we build ourselves.

The simulator engine stays ours. It develops each frame with the same exposure, noise, white balance and lens maths we already have, now fed by real images.

### 2. "Shot match" exam (gap 2)
- You see a target photo taken in the simulator with hidden settings.
- You recreate it with aperture, shutter and ISO (and focus and zoom later on).
- The score is split by skill: brightness (stops apart), background blur (aperture), motion (shutter) and grain (ISO). Each part gets a sentence saying what to change.
- After the attempt, the target's settings are revealed next to yours.
- Three levels: one setting differs, then two, then all three.

### 3. Lens and weather lessons (gap 4)
- **Which lens for which photography,** using the ten lenses on our shelf: portraits, street, landscape, architecture, sport and wildlife, macro, food, travel, astrophotography and events. Each lesson ends with a simulator task using that lens.
- **Weather and light:** rain, fog and mist, snow, harsh midday sun, overcast, golden hour, night, humid air and cold. For each one: the focal length, aperture, shutter and exposure-compensation choices that work, plus how to protect the camera.
- **The honest part:** reviews and retailers list the EOS R100 and the RF-S kit lenses as **not weather sealed**. The weather lessons say so plainly and teach protection (rain cover, lens hood, no lens changes in rain or fog, letting the camera warm up inside a sealed bag to avoid condensation), rather than implying the kit can take a downpour.
- Weather also goes into the simulator: rain that freezes into drops at 1/1000 s and streaks at 1/60 s, fog that lowers contrast, and snow that fools the meter into grey.

### 4. Feedback and memory (gaps 5 and 6)
- A live coach line in plain words ("The background is still sharp. Open the aperture to f/4 or lower").
- A near/far sharp-zone readout when focusing.
- Predict-before-you-shoot prompts in lessons, and a short review queue of earlier lessons.

### 5. Missing controls (gap 7)
White balance in Kelvin, ND 3/6/10 stops, focus distance, and handheld or tripod (with the 1/focal-length shake rule).

### 6. A professional learning-platform look
The cinematic shell stays for the home page, but the learning areas (Academy, lessons, simulator, exams) get a calmer, denser layout built for studying:
- a course sidebar with progress;
- clear lesson structure;
- a new type pairing that doesn't come from the default AI font list;
- more generous, consistent spacing.

This follows the antislop-ui and awwwards guidance.

## Order and effort
| Phase | Work | Size |
|---|---|---|
| A | Look and layout redesign of the learning areas | Medium |
| B | Shot match exam on the current engine | Small to medium |
| C | Lens and weather lessons, with weather effects in the simulator | Medium |
| D | Real scenes: HDR places, real video for motion, depth maps | Large |
| E | Coach line, sharp-zone readout, prediction and review, missing controls | Medium |

Phase D needs downloads (Poly Haven HDRIs, free-licence video clips and a depth-estimation model), so each batch is listed with its source, licence and size for approval before anything is fetched.

## Update, December 2026: real footage and the five reference simulators

Studied for teaching ideas (no code, images or text copied):

| Simulator | What it teaches well | What FirstFrame took from it |
|---|---|---|
| [Canon Outside of Auto](https://www.canon.ca/CanonOutsideOfAuto/play) | M, Tv and Av with a "why use this mode" panel, an exposure meter aiming at zero, a timed six-round challenge where hints and reveals cost time | A "use it when" line under every mode; the Shot Match Challenge (six targets, two minutes each, hint −20 s, reveal −40 s) |
| [CameraSim](https://www.camerasim.com/) | Lighting, distance and focal-length sliders, a tripod toggle that removes shake but not subject blur, a balance between light and settings | The exposure balance in the Exposure tab: scene light on one pan, aperture + shutter + ISO on the other |
| [Andersen Images](http://www.andersenimages.com/tutorials/exposure-simulator/) | A viewfinder meter from −3 to +3 that blinks beyond the range; "brighter / darker" labels on each slider | The −3..+3 meter under the balance blinks when off the scale; every control has a "− … / + …" note |
| [dima.fi exposure](https://dima.fi/exposure/) | Light-level presets with an EV readout | Light presets in the Scene tab, bright sun EV 15 down to candle EV 3, with the scene EV shown |
| [Be The Camera](https://bethecamera.com/) | Real photographs with a cut-out foreground, focus between near and far, noise that depends on sensor size | Real footage with a depth map per clip, so focus and background blur follow real distances |

### How real footage works (`js/footage.js`)
- Six Pexels clips (waterfall, candle, night street, cyclist, jets, beach portrait), trimmed to 3–8 s, H.264 with a keyframe every 8 frames for fast seeking.
- Each clip is a three.js surface displaced by a Depth Anything V2 depth map (inverse depth mapped to a near–far range per clip), so the existing thin-lens renderer gives real depth of field. Clips with unreliable depth (cyclist, jets) are flat at the subject distance.
- Live view samples a ring of the last 16 frames. A capture first seeks through the real frames inside the exposure (up to 96, at 960×540), converts them to linear light, expands clipped highlights (inverse tone mapping, per clip), and averages them into up to 8 time slices that the renderer spreads over the shutter time.
- Panning slides each frame by the subject's own motion between frames, so a panned subject stays sharp while the background streaks.
- Zoom lenses stop at the focal length that matches the clip's field of view (`minF`), and the subject distance comes from the depth map.

### Limits, stated in the app
Fixed field of view, no walking around a recording, clipped video highlights only partly recovered, machine-estimated depth.

## Sources
- [CamSim](https://camsim.damoat.com/)
- [Photography Icon camera simulator](https://photographyicon.com/camera-simulator/)
- [SuperSnimki games](https://supersnimki.ru/en/games) and [their overview article](https://supersnimki.ru/en/journal/photo-how-to/6985-games-for-photographers-18-eye-and-hand-trainers-on-supersnimki)
- [Camera Simplified playground](https://camerasimplified.com/playground)
- [PixelKey exposure triangle game](https://pixelkeyai.com/tools/photography-games/exposure-triangle)
- [camerasimulator.online](https://www.camerasimulator.online/)
- [Adorama: online camera simulators](https://www.adorama.com/alc/9-online-camera-simulators-to-help-your-photography-skill)
- [Nikon lens simulator, DIY Photography](https://www.diyphotography.net/use-nikons-lens-simulator-to-pick-your-next-lens-non-nikon-shooters-too/)
- [Camera weather sealing limits, KEH](https://www.keh.com/expert-advice/?p=59856)
- [Protecting gear in snow, Popular Photography](https://www.popphoto.com/how-to-properly-protect-your-camera-gear-when-shooting-photos-in-snow)
- [Canon EOS R100 review, Photography Blog](https://www.photographyblog.com/reviews/canon_eos_r100_review/image_quality) (R100 and RF-S zooms not weather sealed)
