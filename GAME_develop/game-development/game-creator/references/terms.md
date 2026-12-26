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
