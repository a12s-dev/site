// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
/**
 * Material 3 Expressive pointer-origin radial ripple
 * (m3.material.io/foundations/interaction/states/overview).
 *
 * Appends a clipped .vf-ripple-layer inside the target so the host never needs
 * overflow: hidden (preserving tooltips, outlines, and shadows), expands a
 * translucent radial wave from the exact pointer coordinates at --state-pressed
 * opacity, and fades it cleanly on release. Skipped in lite motion mode.
 */

const SELECTOR =
  '.btn, .state, .segment, .list-row, .sl-link-card, .pagination-links a, .sidebar-content a';

function getLayer(host: HTMLElement): HTMLElement {
  let layer = host.querySelector<HTMLElement>(':scope > .vf-ripple-layer');
  if (!layer) {
    layer = document.createElement('span');
    layer.className = 'vf-ripple-layer';
    layer.setAttribute('aria-hidden', 'true');
    host.prepend(layer);
  }
  return layer;
}

export function initRipples(): void {
  const win = window as Window & { __vfRippleBound?: boolean };
  if (win.__vfRippleBound) return;
  win.__vfRippleBound = true;

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (document.documentElement.dataset.motion === 'lite') return;

      const target = event.target as Element | null;
      const host = target?.closest<HTMLElement>(SELECTOR);
      if (!host) return;
      if (
        host.hasAttribute('disabled') ||
        host.getAttribute('aria-disabled') === 'true' ||
        host.hasAttribute('data-no-ripple')
      ) {
        return;
      }

      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const maxX = Math.max(x, rect.width - x);
      const maxY = Math.max(y, rect.height - y);
      const diameter = Math.hypot(maxX, maxY) * 2;

      const wave = document.createElement('span');
      wave.className = 'vf-ripple-wave';
      wave.style.width = `${diameter}px`;
      wave.style.height = `${diameter}px`;
      wave.style.left = `${x - diameter / 2}px`;
      wave.style.top = `${y - diameter / 2}px`;

      const layer = getLayer(host);
      layer.append(wave);

      // Force initial frame before triggering the radial expansion.
      wave.getBoundingClientRect();
      wave.dataset.active = '';

      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        wave.dataset.fade = '';
        const cleanup = () => wave.remove();
        wave.addEventListener('transitionend', cleanup, { once: true });
        window.setTimeout(cleanup, 480);
      };

      const onUp = () => {
        release();
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        host.removeEventListener('pointerleave', onUp);
      };

      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      host.addEventListener('pointerleave', onUp, { passive: true });
    },
    { passive: true },
  );
}
