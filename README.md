# Playground Sessions

A simple indie-website for avant-garde happenings.
Built with Eleventy (static site generator), Nunjucks templates, SCSS, and vanilla JS.

Live: https://playyground.xyz/

## How It Works

- **Content** lives in `src/_data/*.yml` (pages) and `src/events/*.md` (event posts). Everything is written in French and English; the FR/EN flag at the bottom left, under the music player, switches language and remembers the choice.
- **Templates** are Nunjucks: one `.njk` per page in `src/`, plus the shared site shell (`base.njk`) and event page (`post.njk`) in `src/_includes/`. Eleventy compiles everything into `_site/`.
- **Styles** are written in SCSS under `styles/` and compiled to `styles.css` (built, not committed).
- **Navigation**: every page is a real page at its own URL. `scripts/spa.js` intercepts nav links, fetches the next page and swaps only its `<main>`, so the rest of the shell, and the music, carries on without a reload.
- **Images** uploaded through the CMS are saved, as they are, in `assets/images/`. At build time, every image a page uses is resized into small WebP copies (400, 800 and 1600px wide, in `_site/img/`) and loads lazily, so visitors download only the size their screen needs. The settings are at the top of `.eleventy.js`.
- **Video**: the intro video is `assets/video/background-video1.mp4` (720p, no sound track), with `poster.jpg`, its first frame, shown until it starts playing. Keep a replacement small; the 1080p original was three times the size for no visible difference.
- **Audio**: one background track plays from the player at the bottom left of the window. The markup is in `base.njk`, the behaviour in `scripts/audio.js` and the styles in `styles/_audio.scss`; its place at the window's edge, shared with the language flag, is in `styles/_flags.scss`. To change the track, put the file in `assets/audio/` and update the `<audio>` element's `src` in `base.njk`.
- **Deployment** is automatic — pushing to `main` triggers a GitHub Actions build and deploys to GitHub Pages.

## Local Development

```bash
git clone https://github.com/MemorySounds/playground.git
cd playground
npm install
npm run dev
```

`npm run dev` watches SCSS for changes and runs the Eleventy dev server simultaneously. The site is available at `http://localhost:8080`.

Other useful commands:

```bash
npm run build        # full production build (CSS + Eleventy)
npm run build:css    # compile SCSS only
npm run build:11ty   # run Eleventy only
```

## Project Structure

```
src/                  # page templates (.njk) and content
  _data/              # page content as YAML (editable via CMS)
  _includes/          # base.njk (site shell) and post.njk (event page)
  events/             # event posts as Markdown (editable via CMS)
  admin/              # Sveltia CMS: config and preview templates
styles/               # SCSS partials, compiled to styles.css
scripts/
  spa.js              # page navigation, mobile menu, language toggle
  audio.js            # audio player
assets/               # images, audio, video
_site/                # compiled output (do not edit directly)
```

## CMS — Content Management

Non-technical editors can manage content via Sveltia CMS at `/admin/`.
Authentication is handled by a Cloudflare Worker (`sveltia-cms-auth`) using a GitHub OAuth App. Saved changes commit directly to `main` and trigger an automatic redeploy.

The editor's live previews are built in `src/admin/preview.js`, which copies the page templates and `base.njk`. When you change one of those, update the preview to match.
