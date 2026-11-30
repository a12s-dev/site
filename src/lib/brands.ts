// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.

/** Brand identifiers matched to Android ROMs, recoveries, kernels, and packages. */
export type ReleaseBrand = 'lineageos' | 'twrp' | 'kernelsu' | 'magisk' | 'gapps' | 'tool';

export const releaseBrandMeta: Record<ReleaseBrand, { label: string }> = {
  lineageos: { label: 'LineageOS' },
  twrp: { label: 'TWRP' },
  kernelsu: { label: 'KernelSU' },
  magisk: { label: 'Magisk' },
  gapps: { label: 'Open GApps' },
  tool: { label: 'Android Package' },
};

/** Detects the best matching Android project logo from a release title, tag, or category. */
export function detectReleaseBrand(text: string, fallbackCategory?: string): ReleaseBrand {
  const s = text.toLowerCase();
  if (/\b(lineageos|lineage|los\s?\d+)\b/.test(s)) return 'lineageos';
  if (/\b(twrp|team\s?win)\b/.test(s)) return 'twrp';
  if (/\b(sukisu|kernelsu|ksu)\b/.test(s)) return 'kernelsu';
  if (/\b(gapps|deviceid|nikgapps|mindthegapps|opengapps)\b/.test(s)) return 'gapps';
  if (/\b(magisk|zygisk|lsposed)\b/.test(s)) return 'magisk';
  if (fallbackCategory === 'roms') return 'lineageos';
  if (fallbackCategory === 'recoveries') return 'twrp';
  if (fallbackCategory === 'kernels') return 'kernelsu';
  return 'tool';
}
