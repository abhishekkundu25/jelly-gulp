# Jelly Gulp

Eat small. Grow big. Swallow the whale.

**[Play it in your browser](https://abhishekkundu25.github.io/jelly-gulp/)**, on a computer or a phone.

![A small clear jelly fish opens its mouth for three striped ones, while a dark hunter with a golden tail comes nearer](public/preview.jpg)

You are a clear jelly fish, 3 cm long, and everything you eat can be seen in your belly. What glows fits into your mouth. What is dark hunts you, until you have grown: then it is food.

Each of the twelve levels has one great fish. Grow until its tail turns golden, swallow it from behind, and you change: longer fins, a crest, wings, lights of your own. The seas change with you, from a tide pool over a kelp forest, sugar ice and a wreck to the midnight water, where the only light is yours. At the end, at some 150 metres, the kraken waits.

A whole run takes about 25 minutes. The game keeps your place.

There are also 24 rare finds, from a rubber duck to a glass ship. Nobody meets all of them in one run.

## Play

| | |
|---|---|
| Swim | Point with the mouse, drag a finger, or use the arrow keys |
| Dash | Hold the mouse button, Space or Shift. On a phone a second finger or the button in the corner. It costs some of your size |
| Caught? | You are out again in a second, one pearl poorer. Three pearls are a level |
| Finds | F, or the button at the bottom |
| Pause | P or Escape |
| Sound | M, or the sign in the corner |

It works offline after the first visit. Nothing is tracked and nothing is sent anywhere.

## Work on it

It needs Node 26 and a browser with WebGL 2.

```sh
npm ci
npm run dev
npm test
npm run build
```

The flesh of the fish is a soft body, and the juice in their bellies and in the water is a liquid. Both are worked out in WebAssembly (`native/`, which needs Rust to be built anew) and drawn with WebGL 2 without any library. More about [how it hangs together](docs/frame.md), [the bodies](docs/body.md), [the juice](docs/juice.md), [the looks](docs/looks.md), [the places](docs/lands.md), [the kraken](docs/kraken.md) and [the speed](docs/speed.md).
