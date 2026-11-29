import type { APIRoute } from 'astro';
import { getAllOgPages, renderOgPng, type OgPage } from '../../lib/og';

export async function getStaticPaths() {
  const pages = await getAllOgPages();
  return pages.map((page) => ({
    params: { slug: page.slug },
    props: { page },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOgPng((props as { page: OgPage }).page);
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
