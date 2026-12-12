/**
 * One-off: the home grid is now built from the projects (hero image + "More grid tiles").
 * Copies the Home page's grid tiles into their projects' gridImages. Tiles that only repeat
 * the project's hero shot are skipped (the hero is a grid tile by itself now).
 * Label / year are kept only where they differ from the project's own grid name / last year.
 * The Home page's gridTiles stay as they are (hidden, read-only in the Studio) as a backup.
 * Run: npx sanity exec scripts/move-grid-tiles.ts --with-user-token
 */
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2026-12-12'})

// 1-based tile numbers on the Home page that show the same shot as their project's hero
const SAME_AS_HERO = new Set([4 /* EGYM */, 7 /* Qbo */])

type Tile = {_key: string; label?: string; year?: string; image?: Record<string, unknown>; project?: {_ref: string}}
type Project = {_id: string; brand: string; title: string; shortTitle?: string; year?: string}

const tiles: Tile[] = (await client.fetch(`*[_id == "homePage"][0].gridTiles`)) ?? []
const projects: Project[] = await client.fetch(`*[_type == "project" && !(_id in path("drafts.**"))]{_id, brand, title, shortTitle, year}`)
const byId = new Map(projects.map((p) => [p._id, p]))
const lastYear = (y?: string) => (y?.match(/\d{4}/g) ?? [y ?? '']).pop() ?? ''

const extras = new Map<string, object[]>()
tiles.forEach((t, i) => {
  const p = t.project && byId.get(t.project._ref)
  if (!p || !t.image || SAME_AS_HERO.has(i + 1)) return
  const name = p.shortTitle || `${p.brand} ${p.title}`
  extras.set(p._id, [
    ...(extras.get(p._id) ?? []),
    {
      _key: t._key,
      _type: 'gridImage',
      image: t.image,
      ...(t.label && t.label !== name ? {label: t.label} : {}),
      ...(t.year && t.year !== lastYear(p.year) ? {year: t.year} : {}),
    },
  ])
})

const drafts: string[] = await client.fetch(`*[_id in $ids]._id`, {ids: projects.map((p) => `drafts.${p._id}`)})
const tx = client.transaction()
for (const [id, list] of extras) {
  for (const doc of [id, `drafts.${id}`]) if (doc === id || drafts.includes(doc)) tx.patch(doc, (p) => p.set({gridImages: list}))
}
await tx.commit()
for (const [id, list] of extras) console.log(`${id}: ${list.length} extra tile(s)`)
