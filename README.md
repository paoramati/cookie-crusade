# Cookie Crusade

A browser tower defense game. Kitchen gadgets defend the cookie jar from waves of gummy blobs crawling along a cutting-board path.

Play it: https://paoramati.github.io/cookie-crusade/

It is written in TypeScript and built with Vite, with no runtime dependencies apart from Google Fonts. It plays with a mouse and keyboard on a computer, and with touch on a phone or tablet.

## Gadgets

Five gadgets are sold in the shop:

| Gadget | Cost | What it does |
|---|---|---|
| Pepper Shaker | $120 | Fast single shots; upgrades add pierce |
| Toast Popper | $260 | Lobs toast that splashes on landing |
| Ice Tray | $200 | Pulses to slow and chip nearby gummies |
| Microwave | $450 | Zaps several gummies at once |
| Bakery | $300 | Does not attack; bakes coins during a wave |

Every gadget has three upgrades. Selling one returns 70% of everything spent on it.

### Fusing

Put two gadgets next to each other on the board, select one, and choose **Fuse** ($600) to turn it into a stronger fused gadget. The other one is used up. There are 15 fused gadgets, and they are not sold in the shop. Some examples:

- Bakery + any attacker: a money-making version of it (Coin Cannon, Donut Launcher, Ice Cream Truck, Golden Zapper).
- Bakery + Bakery: Cookie Factory.
- Two of the same attacker: Gatling Shaker, Mega Toaster, Blizzard Machine or Thunder Oven.
- Two different attackers: Ice Shooter, Plasma Zapper, Mega Cube Launcher, Fire Oven and more. Try them and see.

## Gummies

- **Red:** basic.
- **Orange:** fast.
- **Green:** tough.
- **Purple:** splits into three reds when popped.
- **Blue jawbreaker:** armoured, can't be slowed, and splits into greens.
- **Crowned boss:** arrives every 10th wave and splits into jawbreakers.

Clear wave 30 to win, then keep going in endless mode.

## Controls

On a computer:

- Click a gadget in the shop, then click the counter to place it. Holding `Shift` while placing keeps placing the same gadget.
- Click a placed gadget for its popup (upgrade, sell, fuse). Double-click it for the full menu.
- Keys: `1` to `5` pick a gadget, `Space` starts a wave, `Esc` cancels.

On a phone or tablet:

- Drag a gadget from the shop onto the counter. The gadget floats above your finger so you can see where it will land. Letting go off the board cancels it.
- Or tap a gadget, then touch the board to aim and let go to place it. A quick tap places it under your finger.
- Tap a placed gadget for its popup. Selling takes two taps, so you can't do it by accident.
- There is a fullscreen button, and the screen stays awake while you play. Turn the phone sideways for a bigger board.

On both:

- Use the buttons to change speed (1x, 2x, 3x), turn auto-start on or off, and mute the sound.

## Install it as an app

The game can be installed so it has its own icon and plays fullscreen, even offline.

- **Chromebook, Windows, Mac (Chrome or Edge):** open the game, then click the install icon at the right end of the address bar.
- **Android:** open the game in Chrome, then menu, "Install app" (or "Add to Home screen").
- **iPhone or iPad:** open it in Safari, tap Share, then "Add to Home Screen".

The build names the offline cache after the files in it, so updates are picked up by themselves.

## Play locally

```sh
git clone https://github.com/paoramati/cookie-crusade.git
cd cookie-crusade
npm install
node dev.js       # then open http://localhost:5173
```

## Working on it

See [HACKING.md](HACKING.md) for the edit-and-reload workflow (`node dev.js`), where the code lives and the three `TWEAK ME` spots that are the easiest places to change things. [IDEAS.md](IDEAS.md) is the wish list. Changes go on a branch and are merged to `main` through a pull request that needs review.
