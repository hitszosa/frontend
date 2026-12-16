import process from 'node:process';
import { URL } from 'node:url';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';
import { shikiThemes } from '@hitszosa/ui/client/shiki';

const rawSiteUrl = process.env.SITE_URL?.trim() || 'https://www.osa.moe';
try {
  new URL(rawSiteUrl);
} catch {
  throw new Error('SITE_URL must be a valid absolute URL');
}
const site = rawSiteUrl.replace(/\/+$/, '');

export default defineConfig({
  site,
  integrations: [mdx({ remarkPlugins: [remarkGfm] })],
  markdown: {
    shikiConfig: { themes: shikiThemes },
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
