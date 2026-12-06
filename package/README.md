# nitro-ui-gravity

Shake the phone and a [NitroUI](https://nitro-ui.com) screen falls apart. Its views drop under real physics from [Rapier](https://rapier.rs), the Rust physics engine, and pile up at the bottom. Tilt the phone and the pile slides. Grab a view and throw it, hang views from pins and from each other, pull one back in a sling, and rewind the fall home.

> [!WARNING]
> An experiment, not meant for apps in production. It's for NitroUI 0.3 on iOS and Android, and NitroUI itself is in alpha.

<img alt="The demo app on an iPhone simulator, on its four screens, each falling: Home with a wrecking ball swinging through its letters, Settings rows hanging from their screws, a Galton board of pinned pegs with balls pouring through, and a tower of blocks blasted apart beside a slingshot." src="https://raw.githubusercontent.com/priemskiyyy/nitro-ui-gravity/main/docs/fall.png">

## Using it

It isn't on npm, as it's an experiment. Pack it from [the repo](https://github.com/priemskiyyy/nitro-ui-gravity) with `npm pack` in `package/`, which builds the Rust library for iOS and Android first, then add the tarball to an app with `pnpm add <path to the tarball>`.

Then run `nitro-ui prepare` (an app made with `create-nitro-ui` runs it on `pnpm install`) and rebuild the app. The tarball carries the Rust library built for iOS 16 and later, on devices and on simulators on Apple silicon and Intel Macs, and for Android 8 and later, on arm64 phones and emulators and on x86_64 emulators, so the app itself needs no Rust.

```tsx
import { Gravity } from "nitro-ui-gravity";

// Refs to NitroUI views, as <View ref={…}> gives them.
const fall = Gravity.drop([card, button, chip]);

fall.toss(); // every view jumps, each its own way, before it falls
fall.pin(shelf, 12, 20); // hangs from a point of its own, like a screw through it
fall.join(lamp, shelf, 20, 0); // hangs from another falling view, like the next link of a chain
fall.sling(stone); // held where it is until a finger pulls it back and lets go

// Later: the fall plays backwards, like a tape rewinding, and resolves once the views are home.
await fall.rewind();
```

The [repository](https://github.com/priemskiyyy/nitro-ui-gravity) has the whole API, how it works, and a demo app with four screens to drop.

## License

MIT. The prebuilt libraries link Rapier and the crates it uses, under the licences in `THIRD-PARTY-NOTICES.md`.
