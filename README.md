# Code.org export runtimes

Runtime files used by the WatermelonKatana Code.org project exporter.

## App Lab

- `applab/runtime/applab-api.part-XX.js` stores the upstream App Lab runtime bundle in ordered pieces. The exporter concatenates parts `00` through `31` into `turbowarp/applab/applab-api.js` in the generated project.
- `applab/CSS/`, `applab/assets/`, and the Font Awesome `.woff2` files provide styles, Blockly assets, and icons.
- `applab/sandbox.js` is the standalone sandbox bootstrap.
- `applab/ale.js` provides the Font Awesome icon-name map used while preparing the exported App Lab screen.
- The App Lab data adapter uses the shared `wkstorage.js` client library. App Lab key/value and table operations are mapped to that library; the project server does not implement a separate storage backend.

The App Lab API bundle and resources are mirrored from `WatermelonKatanaDevs/TurboWarp`. The API bundle is pinned in `applab/README.md` to the source revision used for the mirror.

## Game Lab

- `gamelab/` contains the Game Lab API, p5 runtime, stylesheet, and project code runner.
- `wkstorage.js` is shared by Game Lab and App Lab projects.
- `index.js` is the small Node.js static-file server included in exported Editor projects.
