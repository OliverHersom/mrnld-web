/**
 * One-off: shorter Scope entries, now shown as tag pills under each case title.
 * Run: npx sanity exec scripts/shorten-scope.ts --with-user-token
 * Patches the published project and its draft, if there is one.
 */
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2026-12-12'})

const SCOPE: Record<string, string[]> = {
  egym: ['Pitch', 'Research', 'Ideation', 'Workshops', 'Strategy', 'Concept', 'CMF', 'Consulting'],
  urbanite: ['Trend Research', 'Ideation', 'Storytelling', 'Detailing'],
  qbo: ['Ideation', 'Concept', 'Accessories', 'CMF', 'Implementation'],
  huawei: ['Concept', 'Tech Exploration', 'Design Validation'],
}

const docs: {_id: string; slug: string}[] = await client.fetch(
  `*[_type == "project" && slug.current in $slugs]{_id, "slug": slug.current}`,
  {slugs: Object.keys(SCOPE)},
  {perspective: 'raw'},
)

const tx = client.transaction()
for (const d of docs) tx.patch(d._id, (p) => p.set({scope: SCOPE[d.slug]}))
await tx.commit()
console.log(`Shortened scope on ${docs.length} document(s): ${docs.map((d) => d._id).join(', ')}`)
