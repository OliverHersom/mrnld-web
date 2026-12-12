/* Content from Sanity, read at build time. Every query is shaped so the v05 scripts
   (case-modal.js, menu.js, logo-row.js) get the same data they used to read from projects.js. */
import { sanityClient } from 'sanity:client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { defineQuery } from 'groq';

const builder = createImageUrlBuilder(sanityClient);

/** Image URL with hotspot/crop applied; `auto=format` serves WebP/AVIF where supported. */
export function imageUrl(source: unknown, width: number): string {
  if (!source || !(source as { asset?: unknown }).asset) return '';
  return builder.image(source as never).width(width).fit('max').auto('format').quality(82).url();
}

const IMAGE = `{ ..., "alt": coalesce(alt, "") }`;

export const SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  name, siteTitle, description, email, linkedinUrl
}`);

export const PROJECTS_QUERY = defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderNumber asc, _createdAt asc){
  _id,
  "id": slug.current,
  title, shortTitle, brand, client, year, role, studio,
  "scope": coalesce(scope, []),
  "awards": coalesce(awards, []),
  heroImage ${IMAGE},
  "challenge": coalesce(challenge, []),
  "imageSection": coalesce(imageSection[] ${IMAGE}, []),
  "solution": coalesce(solution, []),
  "result": coalesce(result, []),
  "features": coalesce(features[]{ _key, label, meta, text, image ${IMAGE} }, []),
  "gallery": coalesce(gallery[]{ _key, size, image ${IMAGE} }, []),
  video { alt, aspectRatio, "url": file.asset->url }
}`);

export const HOME_QUERY = defineQuery(`*[_id == "homePage"][0]{
  "tiles": coalesce(gridTiles[]{
    _key, label, year, image ${IMAGE},
    "project": project->slug.current,
    "client": coalesce(project->client, project->brand),
    "tags": coalesce(project->coreTags[0...3], [])
  }, []),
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
  year?: string; role?: string; studio?: string; scope: string[]; awards: string[];
  heroImage: Img; challenge: string[]; imageSection: Img[]; solution: string[]; result: string[];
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
      hero: img(p.heroImage, 2400),
      story: { challenge: p.challenge, solution: p.solution, result: p.result },
      features: p.features.map((f) => ({ label: f.label, meta: f.meta, text: f.text, image: img(f.image, 1800) })),
      imageSection: section.map((i) => img(i, section.length > 1 ? 1600 : 2400)),
      gallery: gallery.map((g) => ({ ...img(g.image, g.size === 'quarter' ? 1200 : 2000), span: g.size || 'wide' })),
      video: p.video?.url ? { src: p.video.url, alt: p.video.alt ?? '', aspect: p.video.aspectRatio || '16 / 9' } : undefined,
    };
  });
}

export const footerLabel = (p: Project) => p.shortTitle || `${p.brand} ${p.title}`;
