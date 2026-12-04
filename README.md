# Cookie Crusade

A browser tower defense game. Kitchen gadgets defend the cookie jar from waves of gummy blobs crawling along a cutting-board path.

It's a single `index.html` with no build step and no dependencies apart from Google Fonts. Open it in a browser to play.

## Gadgets

| Gadget | Cost | What it does |
|---|---|---|
| Pepper Shaker | $120 | Fast single shots; upgrades add pierce |
| Toast Popper | $260 | Lobs toast that splashes on landing |
| Ice Tray | $200 | Pulses to slow and chip nearby gummies |
| Microwave | $450 | Zaps several gummies at once |

Every gadget has three upgrades. Selling one returns 70% of everything spent on it.

## Gummies

- **Red:** basic.
- **Orange:** fast.
- **Green:** tough.
- **Purple:** splits into three reds when popped.
- **Blue jawbreaker:** armoured, can't be slowed, and splits into greens.
- **Crowned boss:** arrives every 10th wave and splits into jawbreakers.

Clear wave 30 to win, then keep going in endless mode.

## Controls

- Tap or click a gadget in the shop, then tap the counter to place it.
- Tap a placed gadget to upgrade or sell it.
- Keys: `1` to `4` pick a gadget, `Space` starts a wave, `Esc` cancels, and holding `Shift` while placing keeps placing the same gadget.
- Use the buttons to change speed (1x, 2x, 3x), turn auto-start on or off, and mute the sound.

## Play locally

```sh
git clone https://github.com/paoramati/cookie-crusade.git
cd cookie-crusade
open index.html   # or just double-click it
```
