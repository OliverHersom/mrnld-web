# mrnld — portfolio site + Sanity Studio

- `mrnld-web/`: Astro site (static). Content is read from Sanity at build time.
- `studio-markus-arnold-webexperience/`: Sanity Studio (project `1wmwmo8c`, dataset `production`).
- `content-import/`: the one-time script that moved the v05 content into Sanity.

## Run locally

```
npm --prefix mrnld-web run dev                               # site: http://localhost:4321
npm --prefix studio-markus-arnold-webexperience run dev     # studio: http://localhost:3333
```

## Deploy

`.github/workflows/deploy.yml` builds `mrnld-web` and deploys it to GitHub Pages on every push to `main`,
on demand (Actions → Deploy site → Run workflow), and when a Sanity webhook sends a
`repository_dispatch` event of type `sanity-publish` after content is published.
