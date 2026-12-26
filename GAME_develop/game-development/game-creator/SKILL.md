---
name: game-creator
description: >-
  Build complete, good-looking, playable 2D or 3D games step by step, adding one feature or graphics term at a time. Use whenever the user wants to make a game (fighter jet, racing, floating island, platformer, shooter, any genre), improve game graphics, make a scene look realistic or cinematic, or mentions terms like PBR, shaders, volumetric clouds, god rays, bloom or procedural terrain.
---

# Game Creator

Make a game that plays well first, then make it beautiful one layer at a time. Adding many effects at once hides which one broke the picture or the frame rate.

## Step 1: Brief
Settle genre, one-sentence core loop, target device, engine and art style. If the user did not say, state these defaults and continue: a browser game in Three.js (exact version pinned), desktop keyboard controls, 60 FPS, stylised realism, all assets generated in code.

## Step 2: Playable greybox
Plain shapes only. It needs: movement, camera, a goal, a way to fail, restart, pause and a small HUD. Use delta time. Do not start graphics until the loop can be played from start to finish.

## Step 3: Game feel
Tune acceleration, turning, camera lag, hit feedback and sound. Keep tuning numbers together in one config block.

## Step 4: Visual layers, one term per step
Order them: shapes and terrain, materials, lighting and shadows, world detail, water and atmosphere, particles, post-processing. Read `references/terms.md` for the term being added.

For every term:
1. Say what will visibly change.
2. Add only that term, with an on/off key so before and after can be compared.
3. Run it, check for errors, look at it if the tools allow, and note FPS.
4. If it costs too much, use the cheaper version and say so.
5. Keep earlier features working.

If asked for everything at once, still build in this order and check between layers.

## Step 5: Performance and finish
Use instancing for repeated objects, level of detail for distant ones and pooling for bullets and particles. Offer low and high quality settings. Add title, pause and game-over screens.

## Honesty
Call an effect by its real name. A scrolling texture is not a fluid simulation, and extra ambient light is not global illumination. Say which effects are approximations. Never report a frame rate or a visual check that did not happen.

## References
- `references/terms.md`: what each term does, its prompt and its cheaper version.
- `references/prompts.md`: starter prompts, three full game roadmaps and fix-it prompts.
