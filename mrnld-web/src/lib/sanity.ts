/* Content from Sanity, read at build time. Every query is shaped so the v05 scripts
   (case-modal.js, menu.js, logo-row.js) get the same data they used to read from projects.js. */
import { sanityClient } from 'sanity:client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { defineQuery } from 'groq';

const builder = createImageUrlBuilder(sanityClient);

/** Image URL with the crop applied; `auto=format` serves WebP/AVIF where supported. */
export function imageUrl(source: unknown, width: number): string {
  if (!source || !(source as { asset?: unknown }).asset) return '';
  return builder.image(source as never).width(width).fit('max').auto('format').quality(82).url();
}

/** The Studio hotspot as a CSS object-position, so object-fit: cover keeps that point in view. */
export function focus(source: unknown): string {
  const h = (source as { hotspot?: { x?: number; y?: number } } | null)?.hotspot;
  if (!h || h.x == null || h.y == null) return '50% 50%';
  return `${Math.round(h.x * 1000) / 10}% ${Math.round(h.y * 1000) / 10}%`;
}

const IMAGE = `{ ..., "alt": coalesce(alt, "") }`;

export const SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  name, siteTitle, description, email, linkedinUrl
}`);

export const PROJECTS_QUERY = defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderNumber asc, _createdAt asc){
  _id,
  "id": slug.current,
  title, shortTitle, brand, client, year, role, studio,
  "coreTags": coalesce(coreTags[0...3], []),
  "scope": coalesce(scope, []),
  "awards": coalesce(awards, []),
  heroImage ${IMAGE},
  "gridImages": coalesce(gridImages[defined(image.asset)]{ _key, label, year, image ${IMAGE} }, []),
  "challenge": coalesce(challenge, []),
  "imageSection": coalesce(imageSection[defined(asset)] ${IMAGE}, []),
  "solution": coalesce(solution, []),
  "result": coalesce(result, []),
  "features": coalesce(features[]{ _key, label, meta, text, image ${IMAGE} }, []),
  "gallery": coalesce(gallery[defined(image.asset)]{ _key, size, image ${IMAGE} }, []),
  video { alt, aspectRatio, "url": file.asset->url }
}`);

export const HOME_QUERY = defineQuery(`*[_id == "homePage"][0]{
  "introImages": coalesce(introImages[] ${IMAGE}, [])
}`);

export const ABOUT_QUERY = defineQuery(`*[_id == "aboutPage"][0]{
  statement, "bio": coalesce(bio, []), portrait ${IMAGE},
  "stats": coalesce(stats[]{ _key, figure, description }, [])
}`);

export const CONTACT_QUERY = defineQuery(`*[_id == "contactPage"][0]{ highlight, statement }`);

export type Img = { asset?: unknown; alt: string } | null;

export interface Settings {
  name: string; siteTitle: string; description: string; email?: string; linkedinUrl?: string;
}

export interface Project {
  _id: string; id: string; title: string; shortTitle?: string; brand: string; client?: string;
  year?: string; role?: string; studio?: string; scope: string[]; coreTags: string[]; awards: string[];
  heroImage: Img; gridImages: { _key: string; label?: string; year?: string; image: Img }[]; challenge: string[]; imageSection: Img[]; solution: string[]; result: string[];
  features: { _key: string; label: string; meta?: string; text: string; image: Img }[];
  gallery: { _key: string; size: 'wide' | 'half' | 'quarter'; image: Img }[];
  video: { alt?: string; aspectRatio?: string; url?: string } | null;
}

const SETTINGS_FALLBACK: Settings = {
  name: 'Markus Arnold',
  siteTitle: 'Markus Arnold — Industrial Design',
  description: 'Industrial design portfolio.',
};

export async function getSettings(): Promise<Settings> {
  const s = await sanityClient.fetch(SETTINGS_QUERY);
  return { ...SETTINGS_FALLBACK, ...Object.fromEntries(Object.entries(s ?? {}).filter(([, v]) => v != null)) };
}

export async function getProjects(): Promise<Project[]> {
  return (await sanityClient.fetch(PROJECTS_QUERY)) ?? [];
}

/** The case-modal.js data shape (formerly window.PROJECTS in projects.js), with full image URLs. */
export function toCaseData(projects: Project[]) {
  const img = (i: Img, w: number) => ({ src: imageUrl(i, w), alt: i?.alt ?? '' });
  return projects.map((p) => {
    // image section between Challenge and Solution; empty → the first gallery image moves up
    const own = p.imageSection.length > 0;
    const section = own ? p.imageSection : p.gallery.slice(0, 1).map((g) => g.image);
    const gallery = own ? p.gallery : p.gallery.slice(1);
    return {
      id: p.id,
      client: p.brand,                     // the name shown in the case (Qbo, EGYM …)
      client2: p.client || undefined,      // who commissioned it, when different (Tchibo)
      title: p.title,
      year: p.year ?? '',
      role: p.role ?? '',
      studio: p.studio ?? '',
      scope: p.scope,
      awards: p.awards,
      hero: { ...img(p.heroImage, 2400), pos: focus(p.heroImage) },
      story: { challenge: p.challenge, solution: p.solution, result: p.result },
      features: p.features.map((f) => ({ label: f.label, meta: f.meta, text: f.text, image: img(f.image, 1800) })),
      imageSection: section.map((i) => img(i, section.length > 1 ? 1600 : 2400)),
      gallery: gallery.map((g) => ({ ...img(g.image, g.size === 'quarter' ? 1200 : 2000), span: g.size || 'wide' })),
      video: p.video?.url ? { src: p.video.url, alt: p.video.alt ?? '', aspect: p.video.aspectRatio || '16 / 9' } : undefined,
    };
  });
}

export const footerLabel = (p: Project) => p.shortTitle || `${p.brand} ${p.title}`;

/** One year for tiles: the last one of a range ("2018 – 2019" → "2019"). */
const lastYear = (y?: string) => (y?.match(/\d{4}/g) ?? [y ?? '']).pop() ?? '';

export type Tile = { key: string; label: string; year: string; image: Img; project: string; client: string; tags: string[] };

/** The home grid, built from the projects: every project's hero image, plus its extra grid images.
    Projects take turns (all heroes first, then each project's first extra, then its second …),
    so tiles of the same project are spread out instead of sitting side by side. */
export function gridTiles(projects: Project[]): Tile[] {
  const perProject = projects.map((p) => {
    const base = { project: p.id, client: p.client || p.brand, tags: p.coreTags };
    const label = footerLabel(p), year = lastYear(p.year);
    return [
      ...(p.heroImage?.asset ? [{ ...base, key: `${p._id}-hero`, label, year, image: p.heroImage }] : []),
      ...p.gridImages.map((g) => ({ ...base, key: g._key, label: g.label || label, year: g.year || year, image: g.image })),
    ];
  });
  const rounds = Math.max(0, ...perProject.map((t) => t.length));
  return Array.from({ length: rounds }, (_, i) => perProject.flatMap((t) => (t[i] ? [t[i]] : []))).flat();
}
