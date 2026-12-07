# Notes for Claude

- **One Stop Center rule:** every Sekolah Tinta app and video must support the
  One Stop Center (https://akmalhakim-96.github.io/OneStopCenter/, repo akmalhakim-96/OneStopCenter).
  Apps link to it (here: the `.osc` card in `index.html`). Videos say the app is
  available in the One Stop Center and point to the general One Stop Center video.
- Student data never goes into this repo (it is public). Data is read live from the
  Google Sheet through `apps-script/Code.gs`.
- On each release, bump `APP_VERSION` / `APP_DEPLOYED` in `index.html` and add a row to `VERSION.md`.
