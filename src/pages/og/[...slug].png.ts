// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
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
