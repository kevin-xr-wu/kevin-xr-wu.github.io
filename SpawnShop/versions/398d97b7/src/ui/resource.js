// The small pictures of resources in the page, from assets/resources.png.

import { RESOURCES } from '../data/resources.js';

export function createIcon(id) {
  const icon = document.createElement('i');
  icon.className = 'resource';
  icon.style.setProperty('--icon', RESOURCES[id].icon);
  return icon;
}
