# Pair Dikha!

A funny ghost game for you and your friends, in the browser. One of you is not real: only its feet are backwards.

This is version 0.1, the first small playable version. It is a separate game, not a part of Last One Fired.

## Put it online (free)

1. Make a **new** repository on GitHub, for example `pair-dikha`.
2. Upload everything from this folder. You do not need `node_modules` or `dist`.
3. On Vercel choose **Add New > Project** and pick the new repository. Vercel finds the Vite settings by itself. Press **Deploy**.

## Try it on your own computer

Install Node.js 20.19 or newer, open a terminal in this folder and run:

    npm install
    npm run dev

## Friends in different homes or on a college network

Some networks do not let two players connect directly. Then open `src/relay.js` and follow the steps in the file.
Paste only the relay list there, never an account password or a secret key.

## Keys

| Key | What it does |
| --- | --- |
| W A S D | walk |
| Mouse | look (click the picture first) |
| E | hand: pick up, put in. Hold to search and to push |
| Space | PAIR DIKHA! |
| F | torch |
| 1 2 3 4 | your four lines |
| 5 | wave |
| Q | hop |

On a phone the buttons are on the screen. Hold the phone sideways.

## Full screen

The game goes to full screen when you start. The button at the top right switches it on and off.
On an iPhone, Safari does not allow this: tap Share, then **Add to Home Screen**, and open the game from the new icon.

## Slow computer?

The game makes the picture simpler by itself. You can also choose **Low** under your name or in the pause menu.

## Where things are

- `src/game/rules.js` the rules, the bhoot and the computer friend
- `src/game/map.js` the plan of the haveli
- `src/game/house.js` how the haveli looks
- `src/game/game.js` what you see and do
- `src/net/room.js` rooms with a code
- `src/ui` menus and buttons

## Thanks

Walking and waving animations: KayKit by Kay Lousberg (CC0). Fonts: Lilita One and Nunito (Open Font License). Made with Three.js, React and PeerJS.
