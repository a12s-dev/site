// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.
import { cloudinary } from '../config/site.config';

/**
 * Build-time Cloudinary Admin API loader for the Blog Image Board.
 *
 * Uses GitHub Actions secrets (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
 * `CLOUDINARY_API_SECRET`) strictly on the build host; only public delivery URLs
 * and parsed filename metadata are emitted into the static HTML.
 *
 * Supports both images and videos (`.mp4`, `.webm`, `.mov`) named:
 *   `[board/]<romname>-<android-version>-<iteration>`
 */

export interface CloudinaryShot {
  id: string;
  mediaType: 'image' | 'video';
  thumb: string;
  full: string;
  title: string;
  rom: string;
  romLabel: string;
  android: string;
  iteration: number;
  width?: number;
  height?: number;
  date: string;
}

interface AdminResource {
  public_id: string;
  resource_type?: 'image' | 'video';
  version: number;
  format?: string;
  width?: number;
  height?: number;
  created_at?: string;
  context?: {
    custom?: {
      rom?: string;
      android?: string;
      iteration?: string;
      caption?: string;
    };
  };
}

const ROM_LABELS: Record<string, string> = {
  lineageos: 'LineageOS',
  evox: 'Evolution X',
  infinity: 'Project Infinity X',
  crdroid: 'crDroid',
  penguin: 'Penguin OS',
  muru: 'Muru',
  sukisu: 'SukiSU Ultra',
  kernelsu: 'KernelSU',
  twrp: 'TWRP',
  magisk: 'Magisk',
  aosp: 'AOSP',
  oneui: 'One UI',
  gsi: 'GSI',
};

function prettyRom(slug: string): string {
  return ROM_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

function formatDate(iso?: string): string {
  if (!iso) return 'Live';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(iso));
  } catch {
    return 'Live';
  }
}

function toShot(item: AdminResource, cloudName: string, type: 'image' | 'video'): CloudinaryShot {
  const custom = item.context?.custom ?? {};
  const base = item.public_id.split('/').pop() ?? item.public_id;
  const match = base.match(/^([a-z0-9]+)-(\d+(?:\.\d+)?)-(\d+)$/i);

  const rom = (custom.rom || match?.[1] || 'rom').toLowerCase();
  const android = custom.android || match?.[2] || '';
  const iteration = Number(custom.iteration || match?.[3] || 1);
  const romLabel = prettyRom(rom);
  const ext = item.format || (type === 'video' ? 'mp4' : 'jpg');
  const title = custom.caption || `${romLabel}${android ? ` · Android ${android}` : ''} #${iteration}`;
  const encodedCloud = encodeURIComponent(cloudName);

  const thumb =
    type === 'video'
      ? `https://res.cloudinary.com/${encodedCloud}/video/upload/f_jpg,q_auto,w_900,so_auto/v${item.version}/${item.public_id}.jpg`
      : `https://res.cloudinary.com/${encodedCloud}/image/upload/f_auto,q_auto,w_900/v${item.version}/${item.public_id}.${ext}`;

  const full =
    type === 'video'
      ? `https://res.cloudinary.com/${encodedCloud}/video/upload/f_auto,q_auto/v${item.version}/${item.public_id}.${ext}`
      : `https://res.cloudinary.com/${encodedCloud}/image/upload/f_auto,q_auto/v${item.version}/${item.public_id}.${ext}`;

  return {
    id: `${type}:${item.public_id}`,
    mediaType: type,
    thumb,
    full,
    title,
    rom,
    romLabel,
    android,
    iteration,
    width: item.width,
    height: item.height,
    date: formatDate(item.created_at),
  };
}

export async function getCloudinaryBoardShots(): Promise<CloudinaryShot[]> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || cloudinary.cloudName;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const boardTag = cloudinary.boardTag || 'board';

  if (!cloudName || !apiKey || !apiSecret) return [];

  const auth = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`;
  const headers = { Authorization: auth, 'User-Agent': 'varifocal-site' };
  const c = encodeURIComponent(cloudName);
  const t = encodeURIComponent(boardTag);

  const queries: Array<{ url: string; type: 'image' | 'video' }> = [
    { url: `https://api.cloudinary.com/v1_1/${c}/resources/image/tags/${t}?max_results=500&context=true&tags=true`, type: 'image' },
    { url: `https://api.cloudinary.com/v1_1/${c}/resources/image/upload?prefix=${encodeURIComponent(`${boardTag}/`)}&max_results=500&context=true&tags=true`, type: 'image' },
    { url: `https://api.cloudinary.com/v1_1/${c}/resources/video/tags/${t}?max_results=500&context=true&tags=true`, type: 'video' },
    { url: `https://api.cloudinary.com/v1_1/${c}/resources/video/upload?prefix=${encodeURIComponent(`${boardTag}/`)}&max_results=500&context=true&tags=true`, type: 'video' },
  ];

  const byId = new Map<string, CloudinaryShot>();

  for (const q of queries) {
    try {
      const res = await fetch(q.url, { headers, signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;
      const data = (await res.json()) as { resources?: AdminResource[] };
      for (const item of data.resources ?? []) {
        const key = `${q.type}:${item.public_id}`;
        if (!byId.has(key)) {
          byId.set(key, toShot(item, cloudName, q.type));
        }
      }
    } catch {
      // Keep build resilient offline.
    }
  }

  return [...byId.values()].sort(
    (a, b) => Number(b.android || 0) - Number(a.android || 0) || a.rom.localeCompare(b.rom) || a.iteration - b.iteration,
  );
}
