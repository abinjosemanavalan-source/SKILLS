---
name: game-development
description: >-
  Design, prototype, build, debug and optimize 2D or 3D games in Godot, Unity, Unreal or web engines. Use whenever the user mentions a game idea, player movement, collisions, enemies or game AI, levels, game UI, or low FPS or stutter.
---

# Game Development Workflow

## Establish the target
Identify the engine and version, target platform, 2D/3D scope, input method, performance target, and current project structure. Do not assume an engine if the project already specifies one.

## Design
- Convert the game idea into a small playable core loop.
- Define player actions, game state, win/lose conditions, and progression.
- Prefer a playable vertical slice before adding large content systems.
- Document assumptions and keep scope realistic.

## Implementation
- Follow the engine's established scene, component, node, and resource conventions.
- Separate input, gameplay rules, presentation, and persistence where practical.
- Use deterministic and testable logic for core mechanics.
- Handle pause, restart, scene transitions, and invalid states.
- Avoid expensive per-frame work when event-driven updates are suitable.

## Common pitfalls
- Scale movement and timers by delta time so speed does not depend on frame rate.
- Run physics in the fixed step (Godot `_physics_process`, Unity `FixedUpdate`), but catch one-off button presses where they cannot be missed.
- Check the engine version before using an API: Godot 3 and 4 differ considerably.
- Pool objects that are spawned very often, if profiling shows it matters.
- Keep tuning values (speed, jump height, damage) editable, not buried in code.

## Feel
Once the core loop works, check responsiveness. For platformers, consider coyote time and jump buffering. Give actions visible and audible feedback.

## Testing and optimization
- Test normal play, edge cases, input interruption, and scene reloads.
- Profile before optimizing; do not guess at bottlenecks.
- Check memory, draw calls, physics workload, and asset sizes as appropriate.
- Verify target-device controls, resolution, and frame rate.
- Report engine version, changed scenes/scripts, and test status.
