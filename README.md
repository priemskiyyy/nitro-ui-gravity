# nitro-ui-gravity

Shake the phone and a [NitroUI](https://nitro-ui.com) screen falls apart. Its views drop under real physics from [Rapier](https://rapier.rs), the Rust physics engine, pile up at the bottom and slide around as the phone tilts. Shake again and they fly back.

> [!WARNING]
> An experiment, not meant for apps in production. It's for NitroUI 0.3 on iOS only, and NitroUI itself is in alpha.

<img alt="The demo app on an iPhone simulator, at four moments of one fall. First the screen at rest: a header with a Drop everything button, then cards, tiles and chips in rows. Then twice mid-fall, the pieces tipping at different angles as they drop. Last, the pieces piled along the bottom edge, while the header and its button, now Put it all back, stay where they were." src="docs/fall.png">

## Using it

```tsx
import { Gravity } from "nitro-ui-gravity";

// Refs to NitroUI views, as <View ref={…}> gives them.
const fall = Gravity.drop([card, button, chip]);

// Later: the views fly back, and the promise resolves once they're home.
await fall.restore();

const subscription = Gravity.addOnShakeListener(() => {
  // The phone was shaken.
});
subscription.remove();
```

The views stay real views while they fall. Physics moves them through their transforms, never through layout, so the rest of the screen doesn't move, and they still answer taps. The demo's "Tap me mid-air" button keeps counting wherever it lands.

- **What can fall.** Views on screen, each with a size, each listed once, and none falling already. `drop` throws otherwise.
- **Where they fall.** Within the window, between walls along its edges. A parent that clips its children cuts falling views off, so drop views whose parent covers the screen. The demo puts every piece in one full-screen view.
- **How long.** A fall keeps itself alive until it's restored, even if JavaScript lets go of it, so views are never left lying where they fell. Restoring again waits for the same flight back.
- **Layout while falling.** Layout can still move a view's place while it falls: the view stays where physics put it, and flies back to its new place. Don't change a falling view's scale, rotation or translation styles, though: restoring puts back the transform the view had when it was dropped.
- **Simulators** have no motion sensors. Gravity stays straight down and shakes never come, which is why the demo also has a button.

## How it works

- **One call into Rust a frame.** Each display frame, the module advances the world and has it write every view's pose into one buffer that Swift owns. Nothing is copied, and no call is made for each view.
- **Fixed steps.** Rapier steps 1/120 of a second at a time and carries the rest over, so a fall plays out the same at 60 Hz and at 120 Hz. After a long frame it simulates at most four steps, and the fall slows down for a moment instead of falling further behind.
- **A pile at rest costs next to nothing.** Once every body sleeps, the display link drops to 15 Hz, and no pose is read or drawn until the phone tilts by more than its sensor's jitter, 0.02 g, which wakes the pile.
- **Transforms on top of transforms.** A pose becomes a turn and a shift on top of the transform the view already had, which NitroUI uses for styles such as a scale. Falling views are drawn above their siblings, and one spring animation brings them all back.
- **Scale.** 100 points make a metre and gravity is twice Earth's, so views fall like furniture rather than crumbs, and cross the screen in under a second. The world's y axis points down too, so Rapier's angles turn the way UIKit's do.
- **No tunnelling.** The walls are ten metres thick, and continuous collision detection stops a view flung hard from passing through another between two steps.
- **A little spin.** Each view starts with a small spin of its own, spread out by the golden ratio, so a row doesn't fall as one block. There's no randomness: the same fall plays out the same way every time.
- **Sensors.** One motion manager for the app, as Apple asks, running at 60 Hz only while a fall or a shake listener needs it. A shake is a jolt of more than 2 g on top of gravity, at most once a second.

## What's here

| Path             |                                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/`, `tests/` | The Rust crate: the world (`world.rs`) and its C functions (`abi.rs`), tested through those functions.     |
| `include/`       | The C header and module map that Swift imports as `GravityCore`.                                           |
| `package/`       | The Nitro module: its TypeScript spec (`src/`), the Swift that implements it (`ios/`) and `Package.swift`. |
| `example/`       | The demo app, and the module's tests, which run inside it (`__tests__/`).                                  |
| `scripts/`       | `build-ios.sh` builds the crate into `package/Frameworks/GravityCore.xcframework`.                         |

## Build and test

Rust from [rustup](https://rustup.rs), Node 24, pnpm 10, [Bun](https://bun.sh) 1.4 (NitroUI's CLI runs on it) and Xcode.

```sh
rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
cargo test                     # the physics, through its C functions
cargo clippy --all-targets -- -D warnings
scripts/build-ios.sh           # the xcframework the module links
pnpm install                   # also generates the module's bindings, with nitro-ui prepare
pnpm typecheck && pnpm lint && pnpm format:check
cd example
pnpm start                     # serves the demo's JavaScript, in a terminal of its own
pnpm ios --device <UDID>       # builds the demo and opens it on that simulator
pnpm test --device <UDID>      # the module's tests, inside the demo on that simulator
pnpm device <team ID>          # a Release build on the iPhone connected by cable
```

`xcrun simctl list devices` lists simulators with their UDIDs, and the team ID is in Xcode under Settings, Accounts.

## License

MIT. Rapier is Apache-2.0, and NitroUI is MIT.
