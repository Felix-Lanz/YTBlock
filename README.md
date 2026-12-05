# YTBlock — YouTube UI Blocker

A Chromium (Brave/Chrome/Edge 111+) and Firefox (128+) extension that hides distracting YouTube UI
elements. Unblocking anything is deliberately gated behind a **snooze delay** so
you can't cave on impulse.

## What it can block

Shorts (shelves, nav links, and the Shorts player itself), the home-feed
recommendation grid, the Subscriptions feed, up-next / related videos,
end-screen suggestions, comments, live chat, Explore & Trending, Playables,
community posts, the notification bell, and hover video previews.

## Hard daily time limit

Enable a daily budget (in minutes) in the popup. YTBlock accrues time only
while a YouTube tab is focused and visible; once you hit the budget, every
YouTube tab shows a full-page lockout until local midnight. Usage is shared
across tabs and resets each day.

The limit follows the same "stricter is free, looser is gated" rule as blocking:
turning the limit **on** or **lowering** the minutes is instant, while turning
it **off** or **raising** the minutes requires an open snooze window.

### Music is exempt

With **Don't limit music** on (the default), music neither uses up the budget
nor gets locked out once it's spent:

- everything on `music.youtube.com`, and
- `www.youtube.com` videos whose uploader put them in the **Music** category
  (read from YouTube's player data by `src/page-category.js`).

Other YouTube tabs still lock and pause as usual, so a music tab keeps playing
while the rest of YouTube is blocked. The category is uploader-set, so the odd
non-music video can slip through. Turning the exemption off is instant;
turning it back on while the limit is active needs an open snooze window.

## The snooze lock

- **Turning a block ON is instant** — being stricter never needs permission.
- **Turning a block OFF requires an open editing window.** To open it, press
  **Snooze**, then wait `snoozeDelayMinutes` (default 30). Once the wait
  elapses you get `unlockWindowMinutes` (default 5) to make changes, then
  everything re-locks automatically.
- The delay/window lengths can only be changed while nothing is blocked and
  the time limit is off, or during an open window — so you can't just set the
  delay to zero.

The countdown is stored persistently, so you can close the popup, come back
later, and the window will be open (or still counting) as expected.

## Install (unpacked)

### Chromium

1. Open `brave://extensions` (or `chrome://extensions`).
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder
   (`.../Extensions/YTBlock`).
4. Pin the extension and click its icon to choose what to block.

### Firefox (128+)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and pick this folder's `manifest.json`.
3. Pin the extension and open its popup. If it shows a **Grant access**
   banner, click it — Firefox lets you withhold/revoke the youtube.com
   permission, and nothing gets hidden without it. (You can also check it in
   `about:addons` → YTBlock → Permissions.)

Temporary add-ons are removed when Firefox restarts. For a permanent install,
package the folder (e.g. `npx web-ext build`) and sign it via
[addons.mozilla.org](https://addons.mozilla.org/developers/) (self-distribution
is fine), or use Firefox Developer Edition/Nightly with
`xpinstall.signatures.required` set to `false`.

Changes apply live on open YouTube tabs — no reload needed.

## Layout

```
manifest.json         MV3 manifest
src/elements.js       Element definitions + CSS/URL helpers (shared)
src/content.js        Injects hiding CSS, redirects blocked routes (e.g. /shorts/),
                      enforces the daily time limit
src/page-category.js  Runs in the page context; publishes the current video's
                      category so music can be exempted
src/popup.html/css/js Popup UI + snooze-lock state machine
icons/                Extension icons
```

## Notes

- Selectors track YouTube's current DOM. YouTube changes often; if something
  stops hiding, update the relevant entry's `css` array in `src/elements.js`.
- Uses `:has()` selectors (Firefox 121+) and a `"world": "MAIN"` content
  script (Chromium 111+, Firefox 128+).
- Storage is `chrome.storage.local` (per-browser, not synced). Firefox
  supports the `chrome.*` namespace, so the same code runs in both browsers.
- `browser_specific_settings` in the manifest is Firefox-only; Chromium shows
  a harmless "unrecognized manifest key" warning for it.
