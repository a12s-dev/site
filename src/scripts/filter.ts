// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
/**
 * Animated filtering. A [data-filter-scope] holds radio inputs marked
 * [data-filter-input] and items with data-filter-value (space separated).
 *
 * Nothing just vanishes: the change runs inside a same-document view
 * transition, so items that stay slide to their new place, items that leave
 * shrink out and items that come back grow in (see transitions.css). Names
 * are only set for the length of the transition, so they never clash with
 * the cross-document transitions between pages.
 */

interface ViewTransitionLike {
  finished: Promise<void>;
  skipTransition(): void;
}

type DocWithVT = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

let running: ViewTransitionLike | undefined;

function apply(items: HTMLElement[], value: string) {
  for (const item of items) {
    const values = (item.dataset.filterValue ?? '').split(/\s+/);
    item.toggleAttribute('data-filtered-out', value !== 'all' && !values.includes(value));
  }
}

function setup(scope: HTMLElement, scopeIndex: number) {
  const items = [...scope.querySelectorAll<HTMLElement>('[data-filter-value]')];

  scope.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement | null;
    if (!input?.matches('[data-filter-input]')) return;

    // The entry animation would replay when an item comes back from display: none.
    for (const item of items) item.classList.remove('rise');

    const doc = document as DocWithVT;
    const root = document.documentElement;
    if (!doc.startViewTransition || root.dataset.motion === 'lite') {
      apply(items, input.value);
      return;
    }

    running?.skipTransition();

    const restore = items.map((item, i) => {
      const name = item.style.getPropertyValue('view-transition-name');
      const cls = item.style.getPropertyValue('view-transition-class');
      if (!name) item.style.setProperty('view-transition-name', `filter-${scopeIndex}-${i}`);
      item.style.setProperty('view-transition-class', 'filter-item');
      return () => {
        if (name) item.style.setProperty('view-transition-name', name);
        else item.style.removeProperty('view-transition-name');
        if (cls) item.style.setProperty('view-transition-class', cls);
        else item.style.removeProperty('view-transition-class');
      };
    });

    root.dataset.vt = 'filter';
    const transition = doc.startViewTransition(() => apply(items, input.value));
    running = transition;
    transition.finished.finally(() => {
      for (const undo of restore) undo();
      if (running === transition) {
        delete root.dataset.vt;
        running = undefined;
      }
    });
  });
}

document.querySelectorAll<HTMLElement>('[data-filter-scope]').forEach(setup);
