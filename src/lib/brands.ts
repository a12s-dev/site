// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.

/** Brand identifiers matched to Android ROMs, recoveries, kernels, and packages. */
export type ReleaseBrand =
  | 'lineageos'
  | 'evox'
  | 'infinity'
  | 'crdroid'
  | 'penguin'
  | 'muru'
  | 'sukisu'
  | 'kernelsu'
  | 'twrp'
  | 'magisk'
  | 'gapps'
  | 'tool';

export const releaseBrandMeta: Record<ReleaseBrand, { label: string }> = {
  lineageos: { label: 'LineageOS' },
  evox: { label: 'Evolution X' },
  infinity: { label: 'Project Infinity X' },
  crdroid: { label: 'crDroid' },
  penguin: { label: 'Penguin OS' },
  muru: { label: 'Muru' },
  sukisu: { label: 'SukiSU Ultra' },
  kernelsu: { label: 'KernelSU' },
  twrp: { label: 'TWRP' },
  magisk: { label: 'Magisk' },
  gapps: { label: 'Open GApps' },
  tool: { label: 'Android Package' },
};

/** Detects the best matching Android project logo from a release title, tag, or category. */
export function detectReleaseBrand(text: string, fallbackCategory?: string): ReleaseBrand {
  const s = text.toLowerCase();
  if (/\b(evolution\s?x|evox)\b/.test(s)) return 'evox';
  if (/\b(infinity[\s-]?x|project\s?infinity)\b/.test(s)) return 'infinity';
  if (/\b(crdroid)\b/.test(s)) return 'crdroid';
  if (/\b(penguin(\s?os)?)\b/.test(s)) return 'penguin';
  if (/\b(lineageos|lineage|los\s?\d+)\b/.test(s)) return 'lineageos';
  if (/\b(muru)\b/.test(s)) return 'muru';
  if (/\b(sukisu)\b/.test(s)) return 'sukisu';
  if (/\b(kernelsu|ksun|ksu)\b/.test(s)) return 'kernelsu';
  if (/\b(twrp|team\s?win)\b/.test(s)) return 'twrp';
  if (/\b(gapps|deviceid|nikgapps|mindthegapps|opengapps)\b/.test(s)) return 'gapps';
  if (/\b(magisk|zygisk|lsposed)\b/.test(s)) return 'magisk';
  if (fallbackCategory === 'recoveries') return 'twrp';
  if (fallbackCategory === 'kernels') return 'kernelsu';
  return 'tool';
}
