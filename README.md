# DRL Control

Bluetooth control app for the WS2812B daytime running light in a KTM 390 Adventure headlight
(ESP32-C3 controller, 35 outer + 30 inner LEDs). Firmware lives in
[bike-drl-controller](https://github.com/jayasuryashaju/bike-drl-controller).

- **Phone:** full-screen app with a bottom tab bar. Open the site in Chrome on Android and tap **Install**
  (or the browser menu → *Install app*). On iPhone, Safari has no Web Bluetooth: use the Bluefy browser.
- **Computer:** three-pane desktop layout. Chrome or Edge on Windows/macOS/ChromeOS can install it as a
  windowed app from the address bar.
- The headlight preview is drawn from a photo of the real unit and shows the live LED colours while
  connected (about 11 frames a second, smoothed between frames).
- Works offline after the first visit (service worker). Firmware updates are downloaded from the
  firmware repo's `ui/firmware/manifest.json`, checked against its SHA-256, and sent over Bluetooth.

## Files

| Path | What it is |
|---|---|
| `index.html` | App shell and screens |
| `css/app.css` | Layout: phone first, desktop three-pane at ≥ 980 px |
| `js/app.js` | Bluetooth protocol, settings, firmware updates, navigation |
| `js/headlight.js` | Canvas renderer for the 390 Adventure headlight |
| `sw.js` | Offline cache: bump `VERSION` on each release |
| `render.yaml` | Render static-site Blueprint |

## Run locally

```
python -m http.server 8766
```

Then open http://localhost:8766 (Web Bluetooth works on `localhost` and on HTTPS).

## Deploy

The Render site (`drl-control`, from `render.yaml`) was created from the public repo URL, so Render
doesn't see pushes on its own. After pushing, open the site in the Render dashboard and choose
**Manual Deploy → Deploy latest commit**. To make it automatic, connect your GitHub account in Render
(the service's *Settings → Repository*) and it will redeploy on every push to `main`.
