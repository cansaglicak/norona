/**
 * tooltip.js
 * ------------------------------------------------------------
 * 3D beyin üzerinde herhangi bir lobun üzerine gelindiğinde
 * imleci zarifçe takip eden anatomik bilgi etiketi.
 */

import { getLobesData } from '../data/lobesData.js?v=v23';
import { i18n } from '../i18n/i18n.js?v=v23';

export class BrainTooltip {
  constructor(element) {
    this.el = element;
    this.dotEl = element.querySelector('.tooltip-dot');
    this.nameEl = element.querySelector('.tooltip-name');
    this.roleEl = element.querySelector('.tooltip-role');
    this.visible = false;
    this.currentRegion = null;

    i18n.onChange(() => {
      this.currentRegion = null;
    });
  }

  show(regionId, clientX, clientY, theme = 'dark') {
    const lobes = getLobesData(i18n.getLang());
    const info = lobes[regionId];
    if (!info) {
      this.hide();
      return;
    }

    const cacheKey = `${i18n.getLang()}_${regionId}_${theme}`;
    if (this.currentRegion !== cacheKey) {
      this.currentRegion = cacheKey;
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
