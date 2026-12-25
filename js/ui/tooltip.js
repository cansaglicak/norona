/**
 * tooltip.js
 * ------------------------------------------------------------
 * 3D beyin üzerinde herhangi bir lobun üzerine gelindiğinde
 * imleci zarifçe takip eden anatomik bilgi etiketi.
 */

import { LOBES_DATA } from '../data/lobesData.js?v=v15';

export class BrainTooltip {
  constructor(element) {
    this.el = element;
    this.dotEl = element.querySelector('.tooltip-dot');
    this.nameEl = element.querySelector('.tooltip-name');
    this.roleEl = element.querySelector('.tooltip-role');
    this.visible = false;
    this.currentRegion = null;
  }

  show(regionId, clientX, clientY, theme = 'dark') {
    const info = LOBES_DATA[regionId];
    if (!info) {
      this.hide();
      return;
    }

    if (this.currentRegion !== regionId) {
      this.currentRegion = regionId;
      this.nameEl.textContent = info.name;
      this.roleEl.textContent = info.roleTag;
      this.dotEl.style.backgroundColor =
        theme === 'dark' ? info.colorDark : info.colorLight;
    }

    const offsetX = 18;
    const offsetY = -14;
    const clampedX = Math.min(window.innerWidth - 220, clientX + offsetX);
    const clampedY = Math.max(20, clientY + offsetY);

    this.el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;

    if (!this.visible) {
      this.visible = true;
      this.el.classList.add('is-visible');
    }
  }

  showCustom(title, subtitle, colorHex, clientX, clientY) {
    this.currentRegion = `__custom_${title}`;
    this.nameEl.textContent = title;
    this.roleEl.textContent = subtitle;
    this.dotEl.style.backgroundColor = colorHex;

    const clampedX = Math.min(window.innerWidth - 220, clientX + 18);
    const clampedY = Math.max(20, clientY - 14);
    this.el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;

    if (!this.visible) {
      this.visible = true;
      this.el.classList.add('is-visible');
    }
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.currentRegion = null;
    this.el.classList.remove('is-visible');
  }
}
