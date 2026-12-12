/* One-time import of the v05 site's content into Sanity.
   Reads the old projects.js + the texts of v05's pages and writes content.ndjson,
   whose image/file fields point at the original files on disk (`_sanityAsset`),
   so `sanity dataset import` uploads them.

   Run:  node build-ndjson.mjs "<path to 'mrnld website experience 2.0'>"
   Then (from the Studio folder): npx sanity dataset import ../content-import/content.ndjson production --missing
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';

const OLD = resolve(process.argv[2] || '');
if (!existsSync(join(OLD, 'v05', 'index.html'))) {
  console.error('Pass the path of the old site folder (the one that contains v05/).');
  process.exit(1);
}

const key = () => randomUUID().replace(/-/g, '').slice(0, 12);
const asset = (kind, ...parts) => {
  const p = join(OLD, ...parts);
  if (!existsSync(p)) throw new Error(`Missing file: ${p}`);
  return `${kind}@${pathToFileURL(p).href}`;
};
const image = (alt, ...parts) => ({ _type: 'image', _sanityAsset: asset('image', ...parts), alt });
const caseImage = (src, alt) => image(alt, 'assets', 'img', ...`${src}.jpg`.split('/'));

/* ---------- projects (from the shared js/projects.js) ---------- */
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(OLD, 'js', 'projects.js'), 'utf8'), sandbox);
const OLD_PROJECTS = sandbox.window.PROJECTS;

const SHORT = { egym: 'EGYM Smart Strength', urbanite: 'Sennheiser Urbanite', qbo: 'Qbo You-rista', huawei: 'Huawei R&D' };
const projectId = {};

const projects = OLD_PROJECTS.map((p, i) => {
  const _id = randomUUID(); // generated id; referenced by the home grid below
  projectId[p.id] = _id;
  const doc = {
    _id,
    _type: 'project',
    title: p.title,
    slug: { _type: 'slug', current: p.id },
    orderNumber: i + 1,
    brand: p.client,
    ...(p.client2 ? { client: p.client2 } : {}),
    shortTitle: SHORT[p.id],
    tagline: p.tagline,
    year: p.year,
    role: p.role,
    studio: p.studio,
    scope: p.scope,
    awards: p.awards,
    heroImage: caseImage(p.hero.src, p.hero.alt),
    challenge: p.story.challenge,
    solution: p.story.solution,
    result: p.story.result,
    features: p.features.map((f) => ({
      _key: key(), _type: 'feature', label: f.label, ...(f.meta ? { meta: f.meta } : {}), text: f.text,
      image: caseImage(f.image.src, f.image.alt),
    })),
    gallery: p.gallery.map((g) => ({ _key: key(), _type: 'galleryItem', size: g.span, image: caseImage(g.src, g.alt) })),
  };
  if (p.video) {
    doc.video = {
      _type: 'caseVideo',
      file: { _type: 'file', _sanityAsset: asset('file', 'assets', 'video', `${p.video.src}.mp4`) },
      alt: p.video.alt,
      aspectRatio: p.video.aspect,
    };
  }
  return doc;
});

/* ---------- home grid: the 9 tiles of v05, row by row ---------- */
const grid = (file, label, year, project, alt) => ({
  _key: key(), _type: 'gridTile', label, year,
  project: { _type: 'reference', _ref: projectId[project] },
  image: image(alt, 'v05', 'images', 'grid', file),
});
const homePage = {
  _id: 'homePage',
  _type: 'homePage',
  gridTiles: [
    grid('huawei-matebook-fold.jpg', 'Huawei MateBook Fold', '2023', 'huawei', 'Huawei MateBook Fold'),
    grid('qbo-system.jpg', 'Qbo You-rista', '2013', 'qbo', 'Qbo coffee machine with milk frother and app'),
    grid('urbanite-campaign.jpg', 'Sennheiser Urbanite', '2015', 'urbanite', 'Urbanite campaign posters on a construction hoarding'),
    grid('egym-press.jpg', 'EGYM Smart Strength', '2019', 'egym', 'Athlete training on an EGYM smart strength machine'),
    grid('huawei-matepad.jpg', 'Huawei MatePad Edge', '2023', 'huawei', 'Huawei tablet with glowing rear light'),
    grid('qbo-machines.jpg', 'Qbo You-rista', '2013', 'qbo', 'Qbo machines in grey, black and red'),
    grid('qbo-latte.jpg', 'Qbo You-rista', '2013', 'qbo', 'Qbo machine with a latte macchiato'),
    grid('urbanite-lifestyle.jpg', 'Sennheiser Urbanite', '2015', 'urbanite', 'Woman wearing Urbanite headphones against a graffiti wall'),
    grid('huawei-mateview.jpg', 'Huawei MateView', '2021', 'huawei', 'Huawei MateView monitor on a desk'),
  ],
  introImages: [
    { _key: key(), ...image('Athlete training on an EGYM smart strength machine', 'v05', 'images', 'grid', 'egym-press.jpg') },
    { _key: key(), ...image('Woman wearing Urbanite headphones against a graffiti wall', 'v05', 'images', 'grid', 'urbanite-lifestyle.jpg') },
    { _key: key(), ...image('Qbo machines in grey, black and red', 'v05', 'images', 'grid', 'qbo-machines.jpg') },
  ],
};

/* ---------- about / contact / settings (texts of v05's pages) ---------- */
const stat = (figure, description) => ({ _key: key(), _type: 'stat', figure, description });
const aboutPage = {
  _id: 'aboutPage',
  _type: 'aboutPage',
  statement: 'is an industrial designer for fitness, audio and consumer electronics. Previously @ Huawei R&D.',
  bio: [
    'With ten years in industrial design, I have worked with brands like EGYM, Sennheiser, Tchibo and Huawei — from research and ideation to CMF and serial development.',
    'My work has been recognised with the iF Gold Award and the Red Dot Design Award.',
    'Before Huawei’s Advanced Industrial Design team I worked at Phoenix Design and Designaffairs (now Accenture Song), from pitch and research to CMF and implementation.',
  ],
  portrait: image('Markus Arnold sitting on a black chair in a grey studio', 'v05', 'images', 'portrait.jpg'),
  stats: [
    stat('+15 years', 'industry experience'),
    stat('+9 years', 'agency experience'),
    stat('6 years', 'corporate experience'),
    stat('+40 projects', 'professional experience'),
    stat('+8 years', 'creative lead'),
    stat('8 people', 'largest project team managed'),
    stat('9', 'design awards'),
    stat('250k', 'largest single budget responsibility'),
    stat('500k', 'biggest annual budget responsibility'),
  ],
};
const contactPage = {
  _id: 'contactPage',
  _type: 'contactPage',
  highlight: 'Let’s talk',
  statement: 'about your next product — projects, collaborations or just a question.',
};
const siteSettings = {
  _id: 'siteSettings',
  _type: 'siteSettings',
  name: 'Markus Arnold',
  siteTitle: 'Markus Arnold — Industrial Design',
  description: 'Industrial design portfolio — EGYM, Sennheiser, Qbo, Huawei.',
  // email / linkedinUrl: still open in v05 (href="#"), fill them in the Studio
};

const docs = [siteSettings, ...projects, homePage, aboutPage, contactPage];
const out = join(import.meta.dirname, 'content.ndjson');
writeFileSync(out, docs.map((d) => JSON.stringify(d)).join('\n') + '\n', 'utf8');
console.log(`Wrote ${docs.length} documents to ${out}`);
