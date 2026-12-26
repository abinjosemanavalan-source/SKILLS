# Prompts (work with any AI)
Replace words in [brackets]. Send one prompt, test the game, then send the next. If the AI cannot see your files, paste the current code with each request.

## Master prompt
> You are my game developer. Build a [genre] game in [Three.js / Godot / Unity]. Core loop: [one sentence]. First make a playable greybox with controls, camera, goal, fail state, restart and HUD. Give complete runnable code and how to run it. Then wait. We will add one visual term at a time. Do not remove working features. Tell me which effects are approximations.

## Fighter jet
1. > Make a greybox jet game: arcade flight, chase camera, rings to fly through, terrain collision, speed and altitude HUD.

Then add one per turn: PBR materials and a detailed jet with real metal and paint, ridged fractal terrain, procedural foliage, particle simulation, procedural city, screen-space reflections, ocean wave spectrum, ray-marched vapor, volumetric clouds, god rays, anamorphic lens.

## Racing
1. > Make a greybox racing game: closed track, drift handling, 3 rivals, laps, checkpoints, timer and results screen.

Then add: procedural noise dust, normal maps for cracked rock, roughness for shiny metal and dull dirt, ambient occlusion, soft shadows, subsurface scattering on flags, planar reflection on ice, volumetric fog, bloom on engines, tone mapping.

## Floating island
1. > Make a greybox floating island I can walk around: third-person camera, bridges, collectibles, respawn when falling.

Then add: rocky cliffs, procedural architecture (columns, statues, marble), instanced foliage (trees, grass, ivy), world dressing (lamps, flags, people), flow maps and mist for the waterfall, global illumination, volumetric clouds, god rays, cinematic finish.

## For each new term
> Add only [TERM]. First say what I will see change. Keep a key to toggle it. Test it, list changed files, and give the FPS cost or say you could not measure it.

## Fix-it prompts
- **Black or blank screen:** > Read the console error [paste]. Find the cause before editing, then make the smallest fix.
- **Looks fake:** > Check scale, lighting direction, roughness values, contact shadows and tone mapping. Fix the biggest problem first.
- **Slow:** > Measure draw calls, triangles, shadow and post-processing cost. Optimise the largest one and compare before and after.
- **Controls feel bad:** > [Describe the feeling]. Adjust acceleration, turn rate and camera lag in one config block.
- **Something broke:** > It worked before [change]. Compare and fix that without rewriting the game.
- **Final polish:** > Play through from title to game over. List bugs by severity, then fix the worst three.
