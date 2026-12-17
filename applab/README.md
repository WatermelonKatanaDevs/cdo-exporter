# App Lab runtime assets

This directory contains the App Lab browser runtime used by the Code.org project exporter.

- `runtime/applab-api.part-XX.js` are consecutive UTF-8 pieces of the upstream App Lab runtime bundle, concatenated in numeric order by the exporter.
- `CSS/`, `assets/`, and the Font Awesome WOFF2 files are the runtime styles and resources.
- The App Lab API bundle is mirrored from `WatermelonKatanaDevs/TurboWarp` at commit `03dc3fa99f99b53572256075049809332b5a8665`.

The exporter rewrites Code.org-relative runtime URLs for standalone project archives. Project data is stored through the shared `wkstorage.js` client library.
