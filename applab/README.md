# App Lab runtime assets

This directory contains the App Lab browser runtime used by the Code.org project exporter.

- `applab-api.js` is the complete upstream App Lab webpack bundle. The runtime is fetched as one file; there are no `runtime/applab-api.part-XX.js` fragments.
- `CSS/`, `assets/`, and the Font Awesome WOFF2 files are the runtime styles and resources.
- The App Lab API bundle is mirrored from `WatermelonKatanaDevs/TurboWarp` at commit `03dc3fa99f99b53572256075049809332b5a8665`.

The exporter rewrites Code.org-relative runtime URLs for standalone project archives. The bundle calls the page's `window.inject()` hook after `DOMContentLoaded`, allowing the exported project to initialize its storage adapter and load its local project source. Project data is stored through the shared `wkstorage.js` client library.
