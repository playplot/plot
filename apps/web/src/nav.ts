// Lets game actions move the page (after a Claude reply lands, say) without being components.
import type { NavigateFunction } from 'react-router';

let navigate: NavigateFunction | null = null;
export const bindNav = (n: NavigateFunction) => {
  navigate = n;
};
export const nav = (to: string) => {
  navigate?.(to);
  window.scrollTo(0, 0);
};
