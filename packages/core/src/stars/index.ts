// Stars beyond the built-in catalog, one file per region, written by scripts/import-stars.mjs.
// Each region is its own chunk on the website, loaded after the first screen; the offline file inlines them all.
import { addStars, type StarRow } from '../catalog';

const regions: Record<string, () => Promise<{ default: StarRow[] }>> = {
  sea_oceania: () => import('./sea_oceania'),
  greater_china: () => import('./greater_china'),
  south_asia: () => import('./south_asia'),
  japan_korea: () => import('./japan_korea'),
  africa: () => import('./africa'),
  europe: () => import('./europe'),
  latam: () => import('./latam'),
  canada: () => import('./canada'),
  usa: () => import('./usa'),
  mena: () => import('./mena'),
};

let loading: Promise<void> | undefined;
/** Loads every region once and appends its stars to the catalog. */
export const loadAllStars = () =>
  (loading ??= Promise.all(Object.values(regions).map((load) => load())).then((files) =>
    files.forEach((f) => addStars(f.default)),
  ));
