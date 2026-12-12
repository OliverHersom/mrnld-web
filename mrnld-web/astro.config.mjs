// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import sanity from '@sanity/astro';

// astro.config runs before Astro loads .env, so read the PUBLIC_ values with Vite's loadEnv
const { PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET } = loadEnv(
  process.env.NODE_ENV ?? 'development',
  process.cwd(),
  ''
);

// https://astro.build/config
export default defineConfig({
  // about.html / contact.html like the v05 site, so the menu's relative links keep working
  build: { format: 'file' },
  integrations: [
    sanity({
      projectId: PUBLIC_SANITY_PROJECT_ID,
      dataset: PUBLIC_SANITY_DATASET,
      apiVersion: '2026-12-12',
      useCdn: false, // static build: always read fresh published content at build time
    }),
  ],
});
