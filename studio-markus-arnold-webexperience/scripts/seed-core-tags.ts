/* One-time: fills the new "Core tags" field of the four existing projects with first
   suggestions taken from their scope. Edit them in the Studio afterwards.
   Run from the Studio folder:  npx sanity exec scripts/seed-core-tags.ts --with-user-token */
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2026-12-12'})

const TAGS: Record<string, string[]> = {
  egym: ['ID', 'UX', 'CMF'],
  urbanite: ['ID', 'Research', 'Detailing'],
  qbo: ['ID', 'CMF', 'Series'],
  huawei: ['ID', 'R&D', 'Concept'],
}

const projects = await client.fetch<{_id: string; slug: string; coreTags?: string[]}[]>(
  `*[_type == "project" && !(_id in path("drafts.**"))]{_id, "slug": slug.current, coreTags}`,
)

const tx = client.transaction()
for (const p of projects) {
  const tags = TAGS[p.slug]
  if (!tags || p.coreTags?.length) continue // keep anything already set by hand
  tx.patch(p._id, (patch) => patch.set({coreTags: tags}))
  console.log(`${p.slug}: ${tags.join(', ')}`)
}
await tx.commit()
console.log('Done.')
