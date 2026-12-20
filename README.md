# Turaco Research website

A static website for Turaco Research with a model catalog, individual releases, research and data resources, a blog, community information, and a Cameroon Pidgin speech playground. The website uses Node.js 20 or newer. Shadcn Button and Badge render into static HTML at build time. Theme controls and the demo use browser modules.

## Run locally

From the project directory:

```sh
npm ci
npm run dev
npm test
```

Open [the local preview](http://127.0.0.1:4173/). Set `PORT` to change the preview port. The dev server automatically uses compatible model files from the companion `pocket-tts-training/browser-runtime/model-assets` checkout when available. `TURACO_NANO_ASSETS` can point at an alternative copy of that directory.

## Build and host

Run `npm ci` and `npm run build` and serve `dist/` from the root of an HTTPS static host. Preserve route directories and their `index.html` files, return `404.html` for missing pages, serve `.wasm` as `application/wasm` and keep `sw.js` revalidatable. The static host requires no API credentials.

### Search and link previews

Vercel builds this project with `npm run build` and serves `dist/`. The build reads `VERCEL_PROJECT_PRODUCTION_URL` for the public origin. To choose a custom domain later, set `SITE_URL` to its full HTTPS origin and rebuild. On another static host, set `SITE_URL` in the build environment.

The production build writes a sitemap, canonical URLs, structured data and a 1200 × 630 share image for each page. Preview deployments and unconfigured local builds carry a `noindex` directive. Images are rendered locally from the bundled typefaces, artwork and release metadata.

### Browser inference

Turaco Nano uses the release's Q8 model and the Phonon 0.7.1 WASM runtime. The first generation loads about 180 MB of data plus the runtime. Complete model downloads are cached separately from the versioned playground shell. On supported browsers, reload the playground offline after the first successful generation to reuse those files. Personal browser storage settings can evict cached files. Sample audio plays immediately. Custom text runs on the browser CPU. Each waveform displays the actual audio, supports seeking, and generated speech can be saved as WAV.

### Model catalog and downloads

Publish a public model under `turaco-research` on Hugging Face. Once the Hub lists it, visitors see it in Latest releases, the Models menu on every page and the model catalog. The site checks the public API on page load, follows pagination and sorts by repository creation time. No token, paid plan or redeploy is required. Set the model card’s `pipeline_tag` and language tags for accurate filtering and summaries.

New entries open the Hugging Face model card. To give a release a dedicated page, custom copy or a demo, add its details to `src/content.mjs` and its dated counts and revision to `src/release-snapshot.json`. These entries render at build time with share images and remain visible without JavaScript or when the Hub is unavailable.

Download totals sum the Hub’s rolling 30-day counts across public repositories. Repeat downloads can contribute to the total.

- [Turaco Research on Hugging Face](https://huggingface.co/turaco-research)
- [Hugging Face download counting](https://huggingface.co/docs/hub/models-download-stats)

### Media and research provenance

The Hugging Face mark is supplied by Hugging Face. The visual mark is a website treatment pending the project's formal logo. Listening examples come from the pinned Nano and CSM releases, transcoded from WAV to MP3 for the site. Phonon and the adapted Clevaway playground code retain their license notices under `public/engine/`. Font licenses are under `public/assets/`. The released model files and their licenses stay on Hugging Face.
