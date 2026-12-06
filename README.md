# nitro-ui-gravity

Shake the phone and a [NitroUI](https://nitro-ui.com) screen falls apart. Its views drop under real physics from [Rapier](https://rapier.rs), the Rust physics engine, and pile up at the bottom. Tilt the phone and the pile slides; shake it and the views rattle about like things in a box. Round views roll and pills rock, pinned views swing from their pins, joined views hang from each other like the links of a chain, and a fall rewinds home the way it came. Grab one and throw it, pull one back in a sling and let it fly, hold a finger on empty space to open a black hole that swirls everything in, and hear and feel every landing. Lay phones edge to edge, side by side or one above another, and a view flicked off one screen lands on the next.

> [!WARNING]
> An experiment, not meant for apps in production. It's for NitroUI 0.3 on iOS and Android, and NitroUI itself is in alpha.

<img alt="The demo app on an iPhone simulator, on its four screens, each falling. First Home, just dropped: a wrecking ball on a chain swings down from a girder at the top left, as the candy-coloured letters of GRAVITY fly about, and the widgets, a notification, app icons, a Tap me mid-air button, a switch and a frame-rate chip at 59 fps tip and tumble. Then Settings with its screws loosened: rows hang crooked, each from one of its screws, propped on each other, the last one tipped steeply. Then the Galton board, with coloured balls pouring through rows of pinned pegs towards the bins at the bottom. Last, the Tower blasted apart: pillars, slabs and green bug tiles fly up and away, while an orange ball still sits in a wooden slingshot on the left." src="docs/fall.png">

## Using it

It isn't on npm, as it's an experiment. To try it in an app, pack it from this repo, which builds the Rust library for iOS and Android first and needs the tools under [Build and test](#build-and-test), then add the tarball:

```sh
git clone https://github.com/priemskiyyy/nitro-ui-gravity
cd nitro-ui-gravity/package && npm pack
cd <your app> && pnpm add <path to>/nitro-ui-gravity/package/nitro-ui-gravity-0.1.0.tgz
```

Then run `nitro-ui prepare` (an app made with `create-nitro-ui` runs it on `pnpm install`) and rebuild the app. The tarball carries the Rust library built for iOS 16 and later, on devices and on simulators on Apple silicon and Intel Macs, and for Android 8 and later, on arm64 phones and emulators and on x86_64 emulators, so the app itself needs no Rust.

```tsx
import { Gravity } from "nitro-ui-gravity";

// Refs to NitroUI views, as <View ref={…}> gives them.
const fall = Gravity.drop([card, button, chip]);

fall.toss(); // every view jumps, each its own way, before it falls
fall.add([confetti]); // more views join the fall
fall.blast(x, y); // everything flies away from a point in the window
fall.pin(shelf, 12, 20); // hangs from a point of its own, like a screw through it
fall.pin(shelf, 300, 20); // a second pin holds it still
fall.unpin(shelf); // every pin comes out, and it drops
fall.join(lamp, shelf, 20, 0); // hangs from another falling view, like the next link of a chain
fall.setDensity(anvil, 10); // ten times as heavy for its size: it shoves the others aside
fall.steady(); // no spin to start with, so a stack laid out to stand stands
fall.sling(stone); // held where it is until a finger pulls it back and lets go
fall.setGravityScale(0.17); // the Moon's; 0 floats
fall.setBounciness(0.9); // from 0 to 1
fall.setTimeScale(0.25); // slow motion
fall.setSoundVolume(1); // knocks on hard landings; falls start silent
fall.getFrameRate(); // 120 while things move on a ProMotion screen, about 15 at rest

// Later: the fall plays backwards, like a tape rewinding, and resolves once the views are home.
await fall.rewind();
// Or they fly straight home.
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
- **Shapes.** A view falls as its rectangle with its corners rounded by its `cornerRadius`, so a round view is a ball and a pill-shaped one a capsule. A view rounded on only some corners still falls rounded on all four.
- **Fingers.** A finger that drags a falling view holds it by that point, and throws it when it lets go. A view in the sling flies the other way instead, unless it's let go within 20 points of where it sat, when it goes back in. A finger held still for a moment on empty space opens a black hole under it, which follows it and closes when it lifts. Taps, and touches on anything that takes touches of its own, like a button, reach the screen as they always did.
- **Sound.** Knocks mix with other apps' audio. On iOS they follow the silent switch: if the app hasn't set its audio session's category, the first knock sets it to ambient, and an app that chose one keeps it. On Android they play as a game's sounds, at the media volume.
- **Simulators** have no motion sensors and no Taptic Engine. Gravity stays straight down, shakes never come and landings aren't felt, which is why the demo has a button for everything. Android emulators have sensors you set by hand, and they start upright.

## Throwing to other phones

Every phone running the app on the same Wi-Fi that joins a group of the same name links to every other one. A fall opens an edge onto a phone in the group, and a view that leaves through it lands on that phone.

```tsx
import { Gravity } from "nitro-ui-gravity";

const table = Gravity.join("table"); // 1 to 20 letters, digits and dashes
table.getPhones(); // [{ id, name }]: the other phones linked now
table.addOnChangeListener((phones) => {});
table.send("hello"); // to every other phone linked now, at most 1000 bytes
table.addOnMessageListener((message, from) => {});

// This phone's right edge touches the left edge of the phone `id`, with 1.5 cm of bezels between the screens.
const fall = Gravity.drop(cards);
fall.openEdge("RIGHT", table, id, 1.5);

table.close();
```

- **Finding each other.** Bonjour on iOS and network service discovery on Android, then a TCP connection straight between the two phones: no server and no account. Any number of phones can join. Of each two, the one with the smaller id connects, so they link once, and a phone that leaves and comes back is linked again. Wi-Fi that keeps devices from seeing each other, as many office networks do, keeps the phones apart too.
- **On iOS** the app's Info.plist lists `_nitrogravity._tcp` among its `NSBonjourServices` and has an `NSLocalNetworkUsageDescription`, and the first group asks for access to the local network.
- **The same views.** Every phone drops the same views in the same order, as a throw names a view by its place in the fall. Lay out the views that start on another phone off the screen: once an edge opens, they wait out of the fall until one is thrown in.
- **Edges.** Left, right, top and bottom, each onto one phone, all through one group, and open until the fall is restored. A view that goes out through one is thrown to the phone across it with its speed and spin, and comes in there where it went out along the edge. That's measured in centimetres, from the bottom of a side edge or the middle of the top and bottom, so phones of different sizes line up, and a view keeps its real speed between screens of different densities. With the floor open, views fall through to the phone below, and one thrown up from there too slowly to rise in falls back. A view thrown to a phone that isn't linked comes straight back in.

### Shared values, hooks and Simulcast

`createGroup` puts a group behind observable values, each `{ get, subscribe }` for `useSyncExternalStore`, and adds values every phone shares: Reanimated's shared values, shared between phones rather than threads. Nothing touches the network until `join`, so the values can be read, set and rendered before any phone is found.

```tsx
import { createGroup, useGroupValue, usePhones } from "nitro-ui-gravity";

const table = createGroup("table", {
  holder: {
    initial: "",
    parse: (data) => (typeof data === "string" ? data : undefined),
  },
});
table.join();

const DealButton = () => {
  const phones = usePhones(table);
  const [holder, setHolder] = useGroupValue(table.value("holder"));
  // …setHolder(table.id.get()) sets it on every phone, and re-renders each one that reads it.
};

table.publish("cheers", { loud: true }); // JSON, to every other phone linked now
const stop = table.subscribe("cheers", (data, from) => {});
const group = table.native.get(); // the Group underneath, or null before joining
if (group !== null) fall.openEdge("RIGHT", group, id, 1.5);
```

- **Values** come from their definitions: each one's type is its `initial` value's, and `parse` reads what another phone sent, so a value from an older or newer app can't hold the wrong type. Setting one sets it on every phone. Where two phones set it at about the same time, the same write wins on all of them, the later by a Lamport clock and then the phone with the larger id, and a phone that links later catches up.
- **Hooks.** `useGroupValue(value)` gives the value and its setter, like `useState`, `usePhones(group)` the other phones linked, and `useGroupId(group)` this phone's id, or "" before it joins.
- **Simulcast.** `nitro-ui-gravity/simulcast` has `phoneGroup(group)`, an adapter that makes the phones a [Simulcast](https://github.com/priemskiyyy/simulcast) provider with no server: `new RealtimeClient({ adapter: phoneGroup(table) })`, then `useChannel` from `@priemskiyyy/simulcast-react` as with any other. Connecting joins the group, the session is `connected` while another phone is linked, and publishing goes through `table.publish`.

## How it works

- **One call into Rust a frame.** Each display frame, the module advances the world and has it write every view's pose into one buffer that Swift owns. Nothing is copied, and no call is made for each view.
- **Fixed steps.** Rapier steps 1/120 of a second at a time and carries the rest over, so a fall plays out the same at 60 Hz and at 120 Hz. After a long frame it simulates at most four steps, and the fall slows down for a moment instead of falling further behind.
- **A pile at rest costs next to nothing.** Once every body sleeps, the display link drops to 15 Hz, and no pose is read or drawn until the phone tilts by more than its sensor's jitter, 0.02 g, which wakes the pile.
- **Transforms on top of transforms.** A pose becomes a turn and a shift on top of the transform the view already had, which NitroUI uses for styles such as a scale. Falling views are drawn above their siblings, and one spring animation brings them all back.
- **Scale.** 100 points make a metre and gravity is twice Earth's, so views fall like furniture rather than crumbs, and cross the screen in under a second. The world's y axis points down too, so Rapier's angles turn the way UIKit's do.
- **No tunnelling.** The walls are ten metres thick, continuous collision detection stops a view flung hard from passing through another between two steps, and nothing goes faster than 30 metres a second, however hard it's thrown.
- **A little spin.** Each view starts with a small spin of its own, spread out by the golden ratio, so a row doesn't fall as one block. There's no randomness: the same fall plays out the same way every time.
- **Shaking.** What pulls the views is gravity plus the phone's own acceleration, which is what loose things in a box feel, so a shake throws them about. A hand's tremble, under 0.1 g, goes unfelt, so a pile in a held phone can sleep, and the pull stops at 4 g, as a hard shake reads past 8.
- **Rounded bodies.** A body is a ball when a view's radius reaches half of both its sides, give or take half a point for layout's rounding, a capsule when it reaches half of one, a rounded rectangle when it's anything more than 0, and a plain box otherwise. Balls and capsules are their own shapes, which Rapier handles more cheaply than a rectangle with no flat sides left.
- **Pins.** A pin is a revolute joint between the view and the walls, at the point given, so two of them leave a view no way to move. UIKit converts the point through the view's transform, so it's found wherever the view has fallen to. A motor that holds the spin at nothing, but softly, is the pin's friction: a view swings past hanging once and comes to rest in about two seconds.
- **Joins.** A join is a pin between two views instead of between a view and the walls, at the point given on both, and the two stop colliding, so links of a chain can overlap without pushing each other apart. Rapier solves joints a step at a time, so a chain stretches a little under a heavy weight, and less when its links are heavy too: the demo's, eight times as dense as a view, stretch at most 2.3 points under a ball at 25.
- **Density.** A view is as dense as the next until it's told otherwise, so a big one is heavier than a small one. Gravity, blasts, tosses and black holes move a heavy view as fast as a light one, as gravity moves a hammer and a feather in a vacuum, so density changes only what views do to each other.
- **Slings.** The sling is a pin through the view's centre where it sat. A finger takes the pin out, and letting go sets the view moving at 12 metres a second for every metre between it and that spot, towards it and on past, or puts the pin back if it's within 20 points. The band is a shape layer just behind the view, among the views around it, redrawn each frame until the view is thrown.
- **Rewinding.** Every frame drawn while something moves keeps its poses, for the last 20 seconds of motion: about a megabyte for 40 views at 120 Hz. A rewind plays them backwards three times as fast, eased in and out, in half a second to a second and a half, and skips the time the pile lay still. Then the views settle into their places, which layout may have moved.
- **Holding.** A held view hangs from a critically damped spring at the point the finger took it, so it follows without wobbling, and one held by a corner hangs turned.
- **Blasts and tosses.** A blast sets every view moving away from its point: 14 metres a second near it, half that 2.5 metres away. A toss throws each view up at between 3 and 6 metres a second, its speed spread by the golden ratio like its spin, so neighbours fly apart and tumble into each other.
- **Black holes.** A black hole pulls at three times gravity from anywhere on the screen, so views fly to it even straight up. A third of the pull turns sideways, so they swirl clockwise, and a drag against their speed makes them spiral in rather than orbit. Within 60 points the pull fades to nothing at the centre, which lets them come to rest there instead of jittering across it.
- **Slow motion.** The time scale shrinks the time each frame adds to the world, and the steps stay the same size, so a fall in slow motion is the same fall, only slower.
- **Feeling landings.** Each frame, the world reports its hardest impact: the biggest change in a view's speed in one step, beyond what gravity adds, and which view it was. Above a metre a second it becomes a tap from the Taptic Engine, harder for harder hits, at most twenty a second.
- **Hearing landings.** The knock is made in code when sound is first turned on, so there's no sound file: a click, then three resonances at frequencies that aren't multiples of each other, which is what makes it sound like wood. Eight voices play it through varispeeds, louder for harder hits, lower for bigger views, and lower still in slow motion, as a slowed recording would sound. One audio engine serves every fall, and pauses when none has its sound on.
- **Bounciness.** Two touching things bounce as much as the bouncier of the two, and the walls don't bounce at all, so a view's own bounciness decides.
- **Sensors.** One motion manager for the app, as Apple asks, running at 60 Hz only while a fall or a shake listener needs it. A shake is a jolt of more than 2 g on top of gravity, at most once a second.

## On Android

The same Rust core, built as a static library for each ABI and linked into NitroUI's runtime, under the same TypeScript spec. Kotlin does what Swift does on iOS, and where Android works differently:

- **One call into Rust a frame, again.** Kotlin calls the core through a small JNI bridge, and the poses come back in one float array, three floats a view, without a copy. The frame clock is the Choreographer, and at rest it asks for a frame every 55 milliseconds, which comes to about 15 a second.
- **A layer for each falling view.** On a Galaxy A14, a cheap phone with a MediaTek Helio G80 and a 60 Hz screen, views first fell at 12 to 25 frames a second. Android draws a view again through its new transform every frame, and text turned to a new angle misses the glyph cache, so every glyph was rasterized again, colour emoji decompressed too, and every box shadow blurred again. Now each falling view gets a hardware layer while it falls: it's drawn once and the layer turns, as iOS turns a view's backing store. The A14 holds 60 frames a second on all four screens, the Galton board's 98 bodies included, with one to three frames in a hundred late. A layer clips what's drawn outside its view, so a box shadow is cut to the view's outline until it lands.
- **In the background**, a fallen screen costs the A14 no more than one still up: no frames are drawn and no motion is read.
- **Above the rest.** A falling view is raised by a hundredth of a pixel, so Android draws it after its siblings, and the shadow that would cast is hidden.
- **Touches.** Android has no gesture recognizers on the window, so the module sits in the activity window's callback while a fall is on, and sees every touch before the views do. A grab or a black hole that starts takes the rest of the touch, and the views see it cancelled.
- **Links.** A group says it's there as `<name>_<id>` under `_nitrogravity._tcp`. On a link, each message is its length in two bytes, then a byte for its kind: a hello with the group's name, the phone's id and its name, sent first; a throw; or a message from the app. A hello from another group, or from another phone than the one connected to, closes the link, and the newest link to a phone replaces older ones.
- **Throws** are 32 bytes: the view's place in the fall and how many views the fall has, where along the edge it went out, how fast it was going out and along, in centimetres, and its angle and spin. A phone showing a different number of views ignores it.
- **Points on views.** A pin's or a join's point is found from the view's pose, as its body has it, so a view's own scale doesn't count.
- **The band** is drawn in the overlay of the view's parent, above every view in it, the slung one too, so its strands stop at the view's edge, as if they held it from behind.
- **Taps back** through Android's haptic feedback, which needs no permission and follows the phone's own setting for touch vibration. It has no strength to set, so harder landings get firmer effects: three of them.
- **Knocks** are eight AudioTracks holding the knock, and the rate each plays it at sets its pitch.
- **Sensors.** Gravity and linear acceleration, which phones without a gyroscope, as many cheap ones are, still have, worked out from the accelerometer. A phone with only an accelerometer splits its reading with a low-pass filter. Android's signs are the opposite of iOS's, and the readings are in metres per second squared.

## The demo

- Five screens, under the switcher at the top: **Home**, **Settings**, a **Board**, a **Tower** and **Throw**. Switching from a fallen screen rewinds it first.
- **Drop it** tosses the screen into the air and lets it fall, as shaking does, and **⏪ Rewind** plays the fall backwards to put it back. Once it's down, a shake throws it about instead.
- **Home** has a wrecking ball: eight links joined into a chain, pinned to a girder, with a ball 25 times as dense as a view at the end. It lies along the girder until the screen drops, then swings down through the letters. Tapping a link breaks the chain there.
- **Settings** works: its rows set the gravity, slow motion and sound, even while they hang. Turning **Screws** off throws the rows up, and each comes down hanging from one of its two screws, propped on its neighbours. Tapping a hanging row pulls out its last screw. Turning it back on rewinds.
- The **Board** is a Galton board made of views: 59 pegs pinned through their centres, rails and bin walls pinned at both ends, and a hopper of 30 balls that pours through them into a bell curve. Tapping a peg pulls it out.
- The **Tower** is three storeys of blocks with a bug in each and one on the roof, and a heavy ball in a slingshot. Its fall is on, steadied, whenever the tower is up, so the tower stands until something hits it and the ball is always ready: pull it back and let go. **⏪ Rewind** builds the tower again.
- **Throw** puts the home screen's widgets on every phone on the Wi-Fi with the demo open there, all in one group. Lay the phones edge to edge, then tap the bar in the middle of an edge on one phone and the bar on the edge it touches on another: both turn green, and a card flicked off that edge lands on the other phone. Tapping a green bar parts the edges again. One phone holds the cards, 🃏 **Deal here** brings them to another, and ⏪ **Rewind** on any phone brings every card home. Who holds the cards and which edges touch are values the phones share through `createGroup`, and the rewind goes out on a Simulcast channel.
- The mode button switches between Earth, the Moon, Zero-G and Bouncy, and 🐢 turns slow motion on and off.
- 🎉 pours twenty round emoji into the fall with `fall.add`, up to five times. They fade away when the screen is put back.
- 💥 blasts from the middle of the floor, and tapping a card blasts from that card, dropping the screen first if it's still up.
- Holding a finger on empty space opens a black hole. Drag it around and the pile follows.
- The frame-rate chip reads `fall.getFrameRate()` four times a second, falling with the rest: the screen's rate while things move, about 15 once they rest, and 0 before the drop, since nothing runs.
- The "Tap me mid-air" counter and the airplane switch keep working wherever they land.
- A settings row takes taps on its icon and labels, beside its switch rather than around it: on Android, NitroUI fires a view's tap gesture along with its children's, so a switch's tap would press its row too.
- The demo stays in portrait on Android too, as tilting the phone steers the pile. NitroUI 0.3 also leaves some views waiting on a layout after its activity is recreated, so turning the phone to landscape and back would leave the screen black.

## What's here

| Path             |                                                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`, `tests/` | The Rust crate: the world (`world.rs`) and its C functions (`abi.rs`), tested through those functions.                                                                                       |
| `include/`       | The C header and module map that Swift imports as `GravityCore`.                                                                                                                             |
| `package/`       | The Nitro module: its TypeScript spec (`src/`), the Swift (`ios/`) and the Kotlin and JNI (`android/`) that implement it, and `Package.swift`.                                               |
| `example/`       | The demo app, with its iOS and Android projects, and the module's tests, which run inside it (`__tests__/`).                                                                                 |
| `scripts/`       | `build-ios.sh` builds the crate into `package/Frameworks/GravityCore.xcframework`, `build-android.sh` into `package/android/libs`, and `third-party-notices.mjs` lists the crates they link. |

## Build and test

Rust from [rustup](https://rustup.rs), Node 24, pnpm 10, [Bun](https://bun.sh) 1.4 (NitroUI's CLI runs on it), and Xcode for iOS, or JDK 17 and the Android SDK with its NDK, as Android Studio installs them, for Android.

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

And for Android:

```sh
rustup target add aarch64-linux-android x86_64-linux-android
scripts/build-android.sh       # the static libraries the module links
cd example
pnpm android --device <serial> --release   # builds the demo and opens it on that phone or emulator
pnpm test:android --device <serial>        # the module's tests, inside the demo
```

`adb devices` lists phones and emulators with their serials. The tests that link groups need the demo to take connections on the Wi-Fi's address. On a Mac with its firewall on, a simulator's app can't, so those fail there and pass on an Android emulator or phone. The tests expect gravity straight down, as on a simulator, so run them on an emulator or on a phone standing upright.

`xcrun simctl list devices` lists simulators with their UDIDs, and the team ID is in Xcode under Settings, Accounts. `npm pack` in `package/` builds the xcframework and the Android libraries first, then packs what an app installs. After changing Cargo.lock, `node scripts/third-party-notices.mjs` writes the package's notices again.

## License

MIT. Rapier is Apache-2.0, and NitroUI is MIT.
