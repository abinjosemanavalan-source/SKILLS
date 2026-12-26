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

# Term library
To use a term, paste: "Add only [TERM] to my game. [PROMPT] Keep everything else working, add a key to toggle it, and tell me the FPS cost."

Each line: **Term**: prompt. *Cheaper:* fallback.

## Shapes and world
- **Procedural noise**: vary height, colour and dust using layered noise with a fixed seed. *Cheaper:* one small noise texture.
- **Ridged fractal terrain**: build sharp mountain ridges from several octaves of inverted absolute noise. *Cheaper:* fewer octaves, coarser far mesh.
- **Triplanar mapping**: texture steep cliffs from three axes so they do not stretch. *Cheaper:* vertex colours by slope.
- **Procedural foliage**: generate trees, grass and ivy with varied size, rotation and colour, placed by slope and height. *Cheaper:* crossed flat cards.
- **Instancing**: draw repeated trees, rocks and lamps with instanced meshes. *Cheaper:* fewer objects.
- **Procedural city**: lay out roads first, then buildings with varied height, roofs and lit windows. *Cheaper:* boxes with window textures.
- **Procedural architecture**: assemble columns, arches and statues from reusable parts with marble material. *Cheaper:* simple fluted cylinders.
- **World dressing**: add lamps, flags, signs and people that give a sense of scale. *Cheaper:* a few near the player's path.
- **Level of detail**: swap to simpler models with distance, without visible popping. *Cheaper:* hide small far objects.

## Surfaces
- **PBR materials**: give each surface base colour, metalness and roughness, plus an environment map so metal has something to reflect. *Cheaper:* one shared environment map, no extra textures.
- **Normal maps**: add cracks, rivets and panel lines without extra geometry. *Cheaper:* normals only on close objects.
- **Roughness variation**: make paint glossy, scratches dull and dirt matte. *Cheaper:* one value per material.
- **Clearcoat**: add a glossy lacquer layer to car or jet paint. *Cheaper:* lower roughness.
- **Subsurface scattering**: let backlight glow through flags and leaves. *Cheaper:* add emissive tint when backlit.
- **Decals**: add markings, skid marks and scorch marks, with a limit on how many exist. *Cheaper:* textured flat quads.

## Light and shadow
- **HDR environment lighting**: light the scene from a sky so colours match it. *Cheaper:* hemisphere light.
- **Soft shadows**: ground objects with filtered sun shadows and no shadow acne. *Cheaper:* round blob shadow.
- **Cascaded shadow maps**: keep near shadows sharp across a large world. *Cheaper:* one shadow box following the player.
- **Ambient occlusion**: darken corners and contact points subtly. *Cheaper:* baked vertex darkening.
- **Global illumination**: bounce light using probes or baked lightmaps and state which method is used. *Cheaper:* environment plus hemisphere light.
- **Atmospheric scattering**: make the sky change with sun height and tint distant hills. *Cheaper:* gradient sky and matching fog.

## Water and reflections
- **Ocean wave spectrum**: move the sea with many waves from a spectrum (FFT), with foam on crests. *Cheaper:* a few summed Gerstner waves.
- **Planar reflection**: mirror the scene in flat ice or calm water at reduced resolution. *Cheaper:* environment map.
- **Screen-space reflections**: reflect visible objects on wet surfaces and fade out at screen edges. *Cheaper:* environment map.
- **Flow maps**: make water follow the river and fall shape. *Cheaper:* scrolling texture.

## Air and particles
- **Volumetric fog**: thicken air with distance and height, lit by the sun. *Cheaper:* exponential fog.
- **Volumetric clouds**: ray march layered 3D noise at low resolution. *Cheaper:* soft cloud billboards.
- **Ray-marched vapor**: add dense vapor around wingtips in hard turns, inside a small bounding volume. *Cheaper:* ribbon trails.
- **God rays**: stream sunlight past columns or clouds, fading when the sun is hidden. *Cheaper:* transparent light cones.
- **Particle simulation**: add exhaust, dust, sparks, smoke and mist from a pooled system. *Cheaper:* fewer, larger sprites.
- **Heat haze**: distort the view just behind engines. *Cheaper:* skip it.

## Camera and finish
- **Bloom**: glow only very bright parts such as engines and lamps. *Cheaper:* glow sprites.
- **Anamorphic lens**: add thin horizontal flares on bright lights, kept subtle. *Cheaper:* one flare sprite.
- **Tone mapping**: apply ACES or AgX once at the end, then set exposure.
- **Colour grading**: give one consistent mood without crushing shadows.
- **Anti-aliasing**: remove jagged edges with MSAA, SMAA or TAA. *Cheaper:* FXAA.
- **Depth of field**: blur the background in menus and replays only.
- **Motion blur**: add slight blur at high speed with an option to turn it off.

## Game feel and logic
- **Camera spring**: follow smoothly and widen the view a little at speed.
- **Screen shake**: short, small shake on impacts with an option to turn it off.
- **Arcade flight model**: thrust, drag, lift, banked turns and a gentle stall.
- **Drift handling**: separate forward and sideways grip, with a boost reward.
- **Rubber banding**: keep rivals close without obvious cheating.
- **Enemy state machine**: patrol, chase, attack and retreat, with a warning before attacks.
- **Object pooling**: reuse bullets and effects.
- **Spatial audio**: place engine and impact sounds in the world, with pitch tied to speed.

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
