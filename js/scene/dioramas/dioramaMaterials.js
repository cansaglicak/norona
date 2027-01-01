/**
 * dioramaMaterials.js
 * ------------------------------------------------------------
 * Harici görsel dosyası gerektirmeyen, 360 derece kesintisiz
 * döngülü prosedürel PBR dokuları:
 *  - Meşe parke, dokuma kumaş, metro zemini, metro hat haritası
 *  - 360° kesintisiz metro tüneli (akıcı UV kaydırmalı!)
 *  - 360° parıltılı nehir suyu (akıcı UV kaydırmalı!)
 *  - 360° gündüz gökyüzü & gece ışıklı şehir panoraması
 *  - Kaldırım taşı & yazılı defter sayfası
 */

import * as THREE from 'three';
import { batchStaticMeshes, markShared } from '../renderOptimizer.js?v=v1';

const textureCache = new Map();

function getCachedTexture(key, drawFn, width = 256, height = 256, repeatX = 1, repeatY = 1) {
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  markShared(tex);
  textureCache.set(key, tex);
  return tex;
}

export function createWoodFloorTexture() {
  return getCachedTexture(
    'wood_floor',
    (ctx, w, h) => {
      ctx.fillStyle = '#9C704A';
      ctx.fillRect(0, 0, w, h);

      const plankRows = 8;
      const rowH = h / plankRows;
      const tones = ['#A3764F', '#8E633F', '#AD8058', '#966A45', '#9E724C'];

      for (let r = 0; r < plankRows; r++) {
        const y = r * rowH;
        const offset = (r % 2) * (w * 0.5);
        for (let c = -1; c <= 2; c++) {
          const x = c * (w * 0.5) + offset;
          ctx.fillStyle = tones[(r * 3 + Math.abs(c)) % tones.length];
          ctx.fillRect(x, y, w * 0.5, rowH);

          ctx.strokeStyle = 'rgba(54, 32, 16, 0.14)';
          ctx.lineWidth = 1;
          for (let g = 0; g < 6; g++) {
            const gy = y + (g + 0.5) * (rowH / 6);
            ctx.beginPath();
            ctx.moveTo(x, gy);
            ctx.bezierCurveTo(x + w * 0.16, gy + 2, x + w * 0.34, gy - 2, x + w * 0.5, gy);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(42, 24, 12, 0.36)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, w * 0.5, rowH);
        }
      }
    },
    512,
    512,
    2.5,
    2.5
  );
}

export function createFabricTexture(baseHex, weaveHex) {
  return getCachedTexture(
    `fabric_${baseHex}_${weaveHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = weaveHex;
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1.5);
      for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 1.5, h);
    },
    128,
    128,
    4,
    4
  );
}

export function createMetroFloorTexture() {
  return getCachedTexture(
    'metro_floor',
    (ctx, w, h) => {
      ctx.fillStyle = '#363A40';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(215, 220, 226, 0.18)' : 'rgba(20, 22, 26, 0.25)';
        ctx.fillRect(Math.abs(x) * w, Math.abs(y) * h, 2.5, 2.5);
      }
    },
    256,
    256,
    4,
    4
  );
}

/**
 * 360° Metro dış tünel dokusu — UV kaydırılarak sıfır kaybolma/atlama
 * olmadan sonsuz hızda akan gerçekçi metro tüneli üretir!
 */
export function createMetroTunnelTexture() {
  return getCachedTexture(
    'metro_tunnel_360',
    (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070A12');
      bg.addColorStop(0.5, '#111623');
      bg.addColorStop(1, '#080A10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Beton tünel kaburgaları
      for (let i = 0; i < 8; i++) {
        const x = (i / 8) * w;
        ctx.fillStyle = '#1B2233';
        ctx.fillRect(x, 0, 16, h);
        ctx.fillStyle = '#090D16';
        ctx.fillRect(x + 16, 0, 8, h);
      }

      // Yatay kablo hatları
      ctx.fillStyle = '#232B3D';
      ctx.fillRect(0, h * 0.68, w, 5);
      ctx.fillRect(0, h * 0.74, w, 4);

      // Tünel boyunca pencere hizasında (ekvator y = 0.44..0.56) hızla akan sıcak & soğuk tünel lambaları!
      const lamps = [
        [48, 0.47, 110, '#FFE3A8'],
        [240, 0.47, 102, '#F7BE63'],
        [432, 0.47, 110, '#FFE8BD'],
        [640, 0.47, 102, '#95BDF2'],
        [832, 0.47, 110, '#FFE3A8'],
        [150, 0.55, 68, '#E58A5E'],
        [540, 0.55, 72, '#78A6E8'],
        [910, 0.55, 64, '#E58A5E']
      ];
      lamps.forEach(([lx, ly, lw, col]) => {
        const y = ly * h;
        const glow = ctx.createRadialGradient(lx + lw / 2, y, 2, lx + lw / 2, y, lw * 0.9);
        glow.addColorStop(0, col);
        glow.addColorStop(0.38, 'rgba(255, 220, 150, 0.34)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - lw * 0.5, y - 48, lw * 2, 96);

        ctx.fillStyle = '#FFF9EB';
        ctx.fillRect(lx, y - 4, lw, 8);
      });
    },
    1024,
    256,
    3,
    1
  );
}

/**
 * 360° nehir suyu dokusu — akıntı yönünde kesintisiz UV kaydırmalı!
 */
export function createRiverWaterTexture() {
  return getCachedTexture(
    'river_water_360',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#2C6F87');
      grad.addColorStop(0.5, '#3E8FA8');
      grad.addColorStop(1, '#2C6F87');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Yumuşak su akıntısı dalgaları ve gün ışığı pırıltıları
      for (let i = 0; i < 42; i++) {
        const x = ((i * 73) % (w - 40)) + 20;
        const y = ((i * 59) % h);
        const isGold = i % 4 === 0;
        ctx.strokeStyle = isGold ? 'rgba(255, 232, 180, 0.45)' : 'rgba(205, 242, 252, 0.34)';
        ctx.lineWidth = isGold ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 28, y - 5, x + 58, y + 5, x + 90, y);
        ctx.stroke();
      }
    },
    512,
    512,
    6,
    2
  );
}

export function createCobblePathTexture() {
  return getCachedTexture(
    'cobble_path_ring',
    (ctx, w, h) => {
      ctx.fillStyle = '#B9A992';
      ctx.fillRect(0, 0, w, h);

      const rows = 4;
      const cols = 8;
      const rw = w / cols;
      const rh = h / rows;
      const shades = ['#CFC2AE', '#C4B59E', '#D8CBB8', '#BEB098'];

      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * rw + off + 2.5;
          const y = r * rh + 2.5;
          ctx.fillStyle = shades[(r * 5 + Math.abs(c)) % shades.length];
          ctx.beginPath();
          ctx.roundRect(x, y, rw - 5, rh - 5, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(80, 68, 52, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    },
    512,
    256,
    5,
    1
  );
}

export function createNotebookPageTexture() {
  return getCachedTexture(
    'notebook_page_hd',
    (ctx, w, h) => {
      ctx.fillStyle = '#FCF7ED';
      ctx.fillRect(0, 0, w, h);

      // Sol kırmızı kenar boşluğu çizgisi
      ctx.strokeStyle = 'rgba(205, 86, 72, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(54, 0);
      ctx.lineTo(54, h);
      ctx.stroke();

      // Yatay defter çizgileri
      ctx.strokeStyle = 'rgba(120, 150, 185, 0.28)';
      ctx.lineWidth = 1.5;
      for (let y = 52; y < h - 24; y += 30) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }

      // El yazısı benzeri okunabilir Türev ders notları
      ctx.fillStyle = '#B8432E';
      ctx.font = 'bold 22px "Comic Sans MS", "Segoe Print", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TÜREV NOTLARI', 68, 40);

      ctx.fillStyle = '#1F2C4C';
      ctx.font = 'italic bold 19px "Comic Sans MS", "Segoe Print", serif';
      ctx.fillText("1) f(x) = xⁿ  →  f'(x) = n·xⁿ⁻¹", 68, 96);
      ctx.fillText("2) f(x) = x³  →  f'(x) = 3x²", 68, 128);
      ctx.fillText("3) (f·g)' = f'·g + f·g'", 68, 160);
      ctx.fillText("4) f'(a) = lim(x→a) [f(x)−f(a)]/(x−a)", 68, 220);

      ctx.fillStyle = '#2F6A52';
      ctx.font = 'bold 17px "Comic Sans MS", sans-serif';
      ctx.fillText('Örnek:  y = 4x² + 2x', 68, 282);
      ctx.fillText("        y' = 8x + 2  ✓", 68, 312);

      // Küçük parabol + teğet grafik çizimi
      ctx.strokeStyle = '#3A4656';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(92, 456);
      ctx.lineTo(290, 456);
      ctx.moveTo(126, 476);
      ctx.lineTo(126, 356);
      ctx.stroke();

      ctx.strokeStyle = '#1D4E89';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(126, 456);
      ctx.quadraticCurveTo(195, 452, 260, 366);
      ctx.stroke();

      ctx.strokeStyle = '#C84B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(164, 444);
      ctx.lineTo(272, 378);
      ctx.stroke();
    },
    512,
    512,
    1,
    1
  );
}

/**
 * Gerçek İstanbul M2 (Yenikapı - Hacıosman) kapı üstü dijital hat haritası!
 * Sonraki Durak: ATATÜRK OTO SANAYİ (İTÜ-Ayazağa -> Atatürk Oto Sanayi yönü).
 */
export function createMetroMapTexture() {
  return getCachedTexture(
    'metro_m2_ataturk_oto_sanayi',
    (ctx, w, h) => {
      // Koyu şık dijital ekran çerçevesi + açık okunaklı harita gövdesi
      ctx.fillStyle = '#18202B';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#F5F4F0';
      ctx.fillRect(6, 46, w - 12, h - 52);

      // Üst M2 Yeşil Rozeti (Metro İstanbul resmi M2 yeşili: #009A49)
      ctx.fillStyle = '#009A49';
      ctx.fillRect(10, 7, 64, 32);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M2', 42, 24);

      // Üst dijital LED şerit: YENİKAPI - HACIOSMAN | SONRAKİ DURAK: ATATÜRK OTO SANAYİ
      ctx.fillStyle = '#D8E0E8';
      ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('YENİKAPI — HACIOSMAN', 86, 24);

      ctx.fillStyle = '#10161F';
      ctx.fillRect(w - 430, 8, 418, 30);
      ctx.fillStyle = '#FFBA49';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('SONRAKİ DURAK: ATATÜRK OTO SANAYİ →', w - 22, 24);

      // M2 Yeşil Hat Çizgisi
      const lineY = 92;
      const startX = 48;
      const endX = w - 48;

      ctx.strokeStyle = '#009A49';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(startX, lineY);
      ctx.lineTo(endX, lineY);
      ctx.stroke();

      // Gerçek M2 kuzey kesim durak sırası (İTÜ-Ayazağa'dan Atatürk Oto Sanayi'ye!)
      const stations = [
        'Taksim',
        'Osmanbey',
        'Şişli-Mecid.',
        'Gayrettepe',
        'Levent',
        '4. Levent',
        'Sanayi Mah.',
        'İTÜ-Ayazağa',
        'Atatürk Oto San.',
        'Darüşşafaka',
        'Hacıosman'
      ];
      const currentIdx = 7; // İTÜ-Ayazağa (yeni çıkıldı)
      const nextIdx = 8;    // SONRAKİ DURAK: Atatürk Oto Sanayi!

      // Geçilen duraklar soluk yeşil, yaklaşan segment parlak kehribar vurgu!
      const stepX = (endX - startX) / (stations.length - 1);
      ctx.strokeStyle = '#FFAE38';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(startX + currentIdx * stepX, lineY);
      ctx.lineTo(startX + nextIdx * stepX, lineY);
      ctx.stroke();

      stations.forEach((name, i) => {
        const x = startX + i * stepX;
        const isPassed = i < currentIdx;
        const isCurrent = i === currentIdx;
        const isNext = i === nextIdx;

        // Sonraki durak için belirgin parlak halka vurgusu!
        if (isNext) {
          ctx.fillStyle = 'rgba(255, 174, 56, 0.34)';
          ctx.beginPath();
          ctx.arc(x, lineY, 17, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isNext ? '#FFAE38' : isCurrent ? '#009A49' : isPassed ? '#B8C4BE' : '#FFFFFF';
        ctx.strokeStyle = isNext ? '#C84B28' : '#006B33';
        ctx.lineWidth = isNext ? 4 : 3;
        ctx.beginPath();
        ctx.arc(x, lineY, isNext ? 10 : isCurrent ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Durak isimleri (alt/üst dengeli ve net okunaklı!)
        ctx.fillStyle = isNext ? '#B5381A' : isPassed ? '#7A828C' : '#1E2530';
        ctx.font = isNext
          ? 'bold 14px "Plus Jakarta Sans", Arial, sans-serif'
          : '600 12px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        const labelY = i % 2 === 0 ? lineY + 28 : lineY + 50;
        // Kılavuz ince çizgi
        if (i % 2 === 1) {
          ctx.strokeStyle = 'rgba(30, 37, 48, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, lineY + 9);
          ctx.lineTo(x, labelY - 11);
          ctx.stroke();
        }
        ctx.fillText(name, x, labelY);
      });
    },
    1024,
    176,
    1,
    1
  );
}

/**
 * M2 Metro ön/arka makinist kabini LED varış tabelası ("M2  HACIOSMAN").
 */
export function createMetroDestSignTexture(text = 'M2  HACIOSMAN') {
  return getCachedTexture(
    `metro_dest_led_${text}`,
    (ctx, w, h) => {
      ctx.fillStyle = '#0B0F14';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#009A49';
      ctx.fillRect(6, 6, 72, h - 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M2', 42, h * 0.52);

      ctx.fillStyle = '#FFB640';
      ctx.font = 'bold 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(text.replace(/^M2\s*/, ''), 94, h * 0.54);
    },
    512,
    72,
    1,
    1
  );
}

/**
 * Gerçek M2 vagon tavanı dijital yolcu bilgilendirme (PID) ekranı:
 * İlk bakışta net okunur "M2 HACIOSMAN | SONRAKİ DURAK: ATATÜRK OTO SANAYİ"!
 */
export function createMetroCeilingPidTexture() {
  return getCachedTexture(
    'metro_m2_ceiling_pid_aos',
    (ctx, w, h) => {
      ctx.fillStyle = '#0E141C';
      ctx.fillRect(0, 0, w, h);

      // Sol üst yeşil M2 rozeti + yön başlığı
      ctx.fillStyle = '#009A49';
      ctx.fillRect(14, 14, 88, 52);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 36px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M2', 58, 41);

      ctx.fillStyle = '#DCE4EC';
      ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('YENİKAPI — HACIOSMAN HATTI', 118, 41);

      // Alt parlak kehribar "SONRAKİ DURAK: ATATÜRK OTO SANAYİ" şeridi
      ctx.fillStyle = '#182230';
      ctx.fillRect(14, 78, w - 28, 70);
      ctx.fillStyle = '#009A49';
      ctx.fillRect(14, 78, 8, 70);

      ctx.fillStyle = '#9FB4C8';
      ctx.font = '600 17px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('SONRAKİ DURAK / NEXT STATION', 34, 98);

      ctx.fillStyle = '#FFBE4F';
      ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('ATATÜRK OTO SANAYİ  →', 34, 128);
    },
    640,
    164,
    1,
    1
  );
}

/**
 * 360° Fotogerçekçi gündüz atmosferik gökyüzü kubbesi (Rayleigh geçişi +
 * ince bulut tabakaları + ufuk sisi — düz 2D ev çizimi yok, evler gerçek 3D!).
 */
export function createDaySkyPanoramaTexture() {
  return getCachedTexture(
    'photoreal_day_sky_360',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, '#2B568C');
      grad.addColorStop(0.22, '#5187BE');
      grad.addColorStop(0.42, '#8EBCE0');
      grad.addColorStop(0.55, '#CEE2F0');
      grad.addColorStop(0.62, '#EFE2CE');
      grad.addColorStop(0.66, '#A8B7A6');
      grad.addColorStop(0.76, '#5D7A5C');
      grad.addColorStop(1.0, '#364A38');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Yumuşak güneş halesi (sol pencere yönü hizasında!)
      const sunGlow = ctx.createRadialGradient(w * 0.24, h * 0.44, 8, w * 0.24, h * 0.44, 210);
      sunGlow.addColorStop(0.0, 'rgba(255, 250, 232, 0.85)');
      sunGlow.addColorStop(0.22, 'rgba(255, 238, 200, 0.42)');
      sunGlow.addColorStop(0.60, 'rgba(255, 230, 185, 0.12)');
      sunGlow.addColorStop(1.0, 'rgba(255, 230, 185, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, h);

      // Katmanlı, yumuşak gerçekçi gündüz bulutları (yumuşak radial puffs)
      for (let i = 0; i < 24; i++) {
        const cx = (i * 89 + 40) % w;
        const cy = h * (0.24 + (i % 5) * 0.062);
        const rx = 54 + (i % 4) * 28;
        const ry = 14 + (i % 3) * 8;
        const cg = ctx.createRadialGradient(cx, cy - ry * 0.2, 2, cx, cy, rx);
        cg.addColorStop(0.0, 'rgba(255, 253, 248, 0.62)');
        cg.addColorStop(0.55, 'rgba(244, 247, 252, 0.28)');
        cg.addColorStop(1.0, 'rgba(235, 242, 250, 0)');
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1.0, ry / rx);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Uzak puslu tepeler (atmosferik derinlik için yumuşak siluet)
      ctx.fillStyle = 'rgba(116, 146, 152, 0.36)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      for (let x = 0; x <= w; x += 24) {
        const yOff = Math.sin(x * 0.015) * 16 + Math.cos(x * 0.037) * 9;
        ctx.lineTo(x, h * 0.62 - yOff);
      }
      ctx.lineTo(w, h * 0.68);
      ctx.closePath();
      ctx.fill();
    },
    1024,
    512,
    1,
    1
  );
}

/**
 * Gündüz dış mekan komşu 3D evleri için gerçekçi sıva + panjurlu pencere cephe dokusu.
 */
export function createDayTownhouseFacadeTexture(wallHex = '#DFD0BC', trimHex = '#F6F1E8') {
  return getCachedTexture(
    `day_facade_${wallHex}_${trimHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, 0, w, h);

      // İnce organik dış cephe sıva dokusu
      for (let i = 0; i < 650; i++) {
        const px = Math.abs(Math.sin(i * 19.13) * 43758.5) % 1;
        const py = Math.abs(Math.sin(i * 91.77) * 29481.3) % 1;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,44,32,0.06)';
        ctx.fillRect(px * w, py * h, 3, 3);
      }

      // Yatay kat silmeleri
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, h * 0.50, w, 7);
      ctx.fillRect(0, 0, w, 10);

      // 2 kat x 3 düzenli ahşap çerçeveli cam pencere
      const cols = 3;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = 26 + c * 82;
          const wy = 28 + r * 124;
          const ww = 46;
          const wh = 70;

          // Pencere üstü hafif gölge
          ctx.fillStyle = 'rgba(42, 34, 28, 0.22)';
          ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 10);

          // Beyaz söve çerçeve
          ctx.fillStyle = trimHex;
          ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

          // Gökyüzü yansıtan koyu cam
          const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          g.addColorStop(0, '#3D556E');
          g.addColorStop(0.55, '#597994');
          g.addColorStop(1, '#2B3A4B');
          ctx.fillStyle = g;
          ctx.fillRect(wx, wy, ww, wh);

          // Diagonal cam parıltısı
          ctx.fillStyle = 'rgba(235, 246, 255, 0.22)';
          ctx.beginPath();
          ctx.moveTo(wx, wy + 18);
          ctx.lineTo(wx + 22, wy);
          ctx.lineTo(wx + 36, wy);
          ctx.lineTo(wx, wy + 34);
          ctx.closePath();
          ctx.fill();

          // Pencere bölmeleri + denizlik
          ctx.fillStyle = trimHex;
          ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
          ctx.fillRect(wx, wy + wh * 0.42, ww, 3);
          ctx.fillRect(wx - 7, wy + wh + 2, ww + 14, 5);
        }
      }
    },
    256,
    256,
    1,
    1
  );
}

/**
 * 360° Yürüyüş sahnesi için sıcak gün batımı vadi gökyüzü küresi dokusu.
 */
export function createGoldenSkyPanoramaTexture() {
  return getCachedTexture(
    'golden_sky_360',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, '#1D2940');
      grad.addColorStop(0.28, '#3B5270');
      grad.addColorStop(0.47, '#898895');
      grad.addColorStop(0.58, '#E0A87E');
      grad.addColorStop(0.65, '#F5CE9C');
      grad.addColorStop(0.71, '#587066');
      grad.addColorStop(1.0, '#23322E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 14; i++) {
        const cx = (i * 81) % w;
        const cy = h * 0.42 + (i % 4) * 20;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 185, 0.34)' : 'rgba(255, 240, 220, 0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(54, 76, 75, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      for (let x = 0; x <= w; x += 32) {
        const peak = Math.sin(x * 0.025) * 22 + Math.cos(x * 0.062) * 12;
        ctx.lineTo(x, h * 0.66 - peak);
      }
      ctx.lineTo(w, h * 0.72);
      ctx.closePath();
      ctx.fill();
    },
    1024,
    512,
    1,
    1
  );
}

/**
 * 360° Fotogerçekçi derin yıldızlı gece gökyüzü, ay halesi ve ufuk şehir parıltısı
 * (binalar artık gerçek 3D gökdelen/apartman kuleleri!).
 */
export function createNightCityPanoramaTexture() {
  return getCachedTexture(
    'photoreal_night_sky_360',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, '#040712');
      grad.addColorStop(0.32, '#0A132A');
      grad.addColorStop(0.54, '#162140');
      grad.addColorStop(0.65, '#2A2C4A');
      grad.addColorStop(0.72, '#1A1C30');
      grad.addColorStop(1.0, '#090B15');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Ufuk boyunca hafif sıcak şehir ışığı parıltısı
      const cityGlow = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.70);
      cityGlow.addColorStop(0, 'rgba(255, 190, 125, 0)');
      cityGlow.addColorStop(0.6, 'rgba(240, 175, 118, 0.16)');
      cityGlow.addColorStop(1, 'rgba(240, 175, 118, 0)');
      ctx.fillStyle = cityGlow;
      ctx.fillRect(0, h * 0.56, w, h * 0.16);

      // Çok katmanlı ince gerçekçi yıldız tarlası
      for (let i = 0; i < 280; i++) {
        const sx = (i * 137.5) % w;
        const sy = (Math.abs(Math.sin(i * 41.3) * 19412) % 1) * h * 0.54;
        const alpha = 0.35 + (i % 5) * 0.15;
        const tint = i % 7 === 0 ? `rgba(255,232,205,${alpha})` : i % 5 === 0 ? `rgba(195,222,255,${alpha})` : `rgba(242,248,255,${alpha})`;
        ctx.fillStyle = tint;
        const sz = i % 11 === 0 ? 2.4 : i % 4 === 0 ? 1.6 : 1.1;
        ctx.fillRect(sx, sy, sz, sz);
      }

      // Gerçekçi dolunay + atmosferik hale (pencereden görünen batı yönünde)
      const mx = w * 0.23;
      const my = h * 0.34;
      const moonHalo = ctx.createRadialGradient(mx, my, 12, mx, my, 115);
      moonHalo.addColorStop(0.0, 'rgba(225, 238, 255, 0.45)');
      moonHalo.addColorStop(0.35, 'rgba(175, 205, 245, 0.16)');
      moonHalo.addColorStop(1.0, 'rgba(140, 175, 230, 0)');
      ctx.fillStyle = moonHalo;
      ctx.fillRect(mx - 115, my - 115, 230, 230);

      ctx.fillStyle = '#F0F5FF';
      ctx.beginPath();
      ctx.arc(mx, my, 21, 0, Math.PI * 2);
      ctx.fill();
      // İnce ay yüzey krater gölgeleri
      ctx.fillStyle = 'rgba(150, 165, 195, 0.28)';
      ctx.beginPath();
      ctx.arc(mx - 6, my - 4, 6, 0, Math.PI * 2);
      ctx.arc(mx + 7, my + 5, 4.5, 0, Math.PI * 2);
      ctx.arc(mx + 2, my - 8, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Gece gökyüzünde çok ince yarı şeffaf bulut şeritleri
      for (let i = 0; i < 12; i++) {
        const cx = (i * 103 + 30) % w;
        const cy = h * (0.32 + (i % 4) * 0.065);
        ctx.fillStyle = 'rgba(130, 155, 198, 0.08)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 85, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1024,
    512,
    1,
    1
  );
}

/**
 * Gece dış mekan 3D apartman ve gökdelen kuleleri için gerçekçi ışıklı cephe dokusu.
 */
export function createApartmentFacadeTexture(seed = 0, baseHex = '#14192C') {
  return getCachedTexture(
    `night_tower_facade_${seed}_${baseHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Mimari beton kat ve kolon hatları
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      for (let y = 0; y < h; y += 32) {
        ctx.fillRect(0, y, w, 2);
      }

      const cols = 6;
      const rows = 12;
      const padX = 10;
      const padY = 8;
      const cellW = w / cols;
      const cellH = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hash = Math.abs(Math.sin((r * 17 + c * 31 + seed * 53) * 12.9898) * 43758.5453) % 1;
          const x = c * cellW + padX * 0.5;
          const y = r * cellH + padY * 0.5;
          const ww = cellW - padX;
          const wh = cellH - padY;

          if (hash > 0.58) {
            // Işıklı daire penceresi (sıcak sarı, kehribar veya soğuk ekran/TV ışığı)
            let colA = '#FFE0A3';
            let colB = '#E5A85C';
            if (hash > 0.89) {
              colA = '#CBE0FF';
              colB = '#7BA5DF';
            } else if (hash > 0.76) {
              colA = '#FFF0CF';
              colB = '#DFB878';
            }
            const g = ctx.createLinearGradient(x, y, x, y + wh);
            g.addColorStop(0, colA);
            g.addColorStop(1, colB);
            ctx.fillStyle = g;
            ctx.fillRect(x, y, ww, wh);

            // İnce perde / pencere doğraması detayı
            ctx.fillStyle = 'rgba(25, 28, 42, 0.35)';
            ctx.fillRect(x + ww * 0.48, y, 2, wh);
            if (hash > 0.70 && hash < 0.80) {
              ctx.fillRect(x, y, ww, wh * 0.35);
            }
          } else {
            // Karanlık gece cam yansıması
            ctx.fillStyle = '#0D1324';
            ctx.fillRect(x, y, ww, wh);
            ctx.fillStyle = 'rgba(130, 165, 215, 0.10)';
            ctx.fillRect(x + 2, y + 2, ww * 0.45, wh * 0.4);
          }
        }
      }
    },
    256,
    512,
    1,
    1
  );
}

/**
 * Gerçekçi demiryolu balast çakılı + beton travers (ray altı) dokusu — akıcı UV kaydırmalı!
 */
export function createBallastTrackTexture() {
  return getCachedTexture(
    'rail_ballast_track',
    (ctx, w, h) => {
      // Kırma taş balast zemini
      ctx.fillStyle = '#53514E';
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 1600; i++) {
        const px = Math.abs(Math.sin(i * 17.31) * 43758.5) % 1;
        const py = Math.abs(Math.sin(i * 63.17) * 29481.7) % 1;
        const shade = 65 + (i % 5) * 14;
        ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 5})`;
        ctx.fillRect(px * w, py * h, 4, 3);
      }

      // Düzenli beton/ahşap traversler (X boyunca tekrarlanır!)
      const ties = 8;
      const step = w / ties;
      for (let t = 0; t < ties; t++) {
        const tx = t * step + step * 0.24;
        ctx.fillStyle = 'rgba(20, 18, 16, 0.35)';
        ctx.fillRect(tx - 3, h * 0.10, step * 0.44 + 6, h * 0.80);
        ctx.fillStyle = '#8B857C';
        ctx.fillRect(tx, h * 0.12, step * 0.44, h * 0.76);
        // Ray bağlantı kelepçeleri
        ctx.fillStyle = '#363A40';
        ctx.fillRect(tx + 4, h * 0.24, step * 0.44 - 8, 10);
        ctx.fillRect(tx + 4, h * 0.72, step * 0.44 - 8, 10);
      }
    },
    512,
    256,
    18,
    1
  );
}

/**
 * Gerçekçi kiremit çatı dokusu (ev dış çatıları için!).
 */
export function createRoofTileTexture() {
  return getCachedTexture(
    'terracotta_roof_tiles',
    (ctx, w, h) => {
      ctx.fillStyle = '#9E4D38';
      ctx.fillRect(0, 0, w, h);

      const rows = 10;
      const cols = 12;
      const rw = w / cols;
      const rh = h / rows;
      const shades = ['#A8543E', '#974834', '#B35D45', '#8E4230'];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * rw + (r % 2) * (rw * 0.25);
          const y = r * rh;
          ctx.fillStyle = shades[(r * 3 + c) % shades.length];
          ctx.fillRect(x, y, rw - 1, rh - 2);
          // Kiremit kavis gölgesi
          ctx.fillStyle = 'rgba(42, 16, 10, 0.28)';
          ctx.fillRect(x, y + rh - 4, rw, 4);
          ctx.fillStyle = 'rgba(255, 215, 190, 0.12)';
          ctx.fillRect(x + 2, y + 2, rw * 0.45, rh * 0.6);
        }
      }
    },
    256,
    256,
    4,
    4
  );
}

/**
 * Gerçekçi sıcak dış cephe sıva / taş duvar dokusu (çalışma evi dışı!).
 */
export function createStuccoWallTexture(baseHex = '#DFD1BE') {
  return getCachedTexture(
    `stucco_wall_${baseHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const x = Math.abs(Math.sin(i * 23.7) * 43758.5) % 1;
        const y = Math.abs(Math.sin(i * 81.3) * 19582.1) % 1;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(62,48,34,0.07)';
        ctx.fillRect(x * w, y * h, 4, 3);
      }
    },
    256,
    256,
    2,
    2
  );
}

/**
 * Gerçekçi modern apartman dış cephe tuğla/beton kaplaması (Reels apartmanı dışı!).
 */
export function createUrbanBrickTexture() {
  return getCachedTexture(
    'urban_evening_brick',
    (ctx, w, h) => {
      ctx.fillStyle = '#33303E';
      ctx.fillRect(0, 0, w, h);
      const rows = 12;
      const cols = 6;
      const rw = w / cols;
      const rh = h / rows;
      const shades = ['#3B3748', '#332F3E', '#413C4E', '#2E2B39'];
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = shades[(r * 5 + Math.abs(c)) % shades.length];
          ctx.fillRect(c * rw + off + 1.5, r * rh + 1.5, rw - 3, rh - 3);
        }
      }
    },
    256,
    256,
    3,
    3
  );
}

/**
 * Doğal çayır / park çimi dokusu (yürüyüş dünyası zemini için organik renk geçişleri!).
 */
export function createMeadowGrassTexture() {
  return getCachedTexture(
    'meadow_grass_rich',
    (ctx, w, h) => {
      ctx.fillStyle = '#577E58';
      ctx.fillRect(0, 0, w, h);

      // Yumuşak organik çim öbekleri ve doğal toprak tonlaması
      for (let i = 0; i < 480; i++) {
        const x = Math.abs(Math.sin(i * 19.7) * 43758.5) % 1;
        const y = Math.abs(Math.sin(i * 73.1) * 31942.3) % 1;
        const rad = 8 + (i % 5) * 6;
        ctx.fillStyle =
          i % 3 === 0
            ? 'rgba(108, 148, 92, 0.24)'
            : i % 3 === 1
            ? 'rgba(58, 92, 62, 0.22)'
            : 'rgba(136, 152, 98, 0.14)';
        ctx.beginPath();
        ctx.arc(x * w, y * h, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    512,
    512,
    10,
    10
  );
}

/**
 * Ders çalışma laptopu için tarayıcı + pinli siteler + tam ekran olmayan YouTube arayüzü:
 * "BUders Boğaziçiliden Özel Ders — Calculus-I : Türevin Tanım Kuralları (Definition Rules)"!
 */
export function createYoutubeTurevTexture() {
  return getCachedTexture(
    'youtube_buders_turev_hd_v4',
    (ctx, fullW, fullH) => {
      const w = 1024;
      const h = 640;
      ctx.save();
      ctx.scale(fullW / w, fullH / h);

      // 1. Tarayıcı Üst Adres Çubuğu & Pinlenmiş Siteler (Chrome koyu tema)
      ctx.fillStyle = '#202124';
      ctx.fillRect(0, 0, w, 58);

      // Adres çubuğu
      ctx.fillStyle = '#2D2E32';
      ctx.beginPath();
      ctx.roundRect(74, 6, w - 110, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#9AA0A6';
      ctx.font = '13px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('←   →   ↻', 14, 17);
      ctx.fillStyle = '#E8EAED';
      ctx.fillText('🔒  youtube.com/watch?v=Qa8A0qjh27Y', 90, 17);

      // Pinlenmiş yer imleri çubuğu (düzenli öğrenci/yazılım yer imleri)
      const bookmarks = [
        ['#FF2424', 'YouTube'],
        ['#4B8DF8', 'Ders Portalı'],
        ['#E8EAED', 'GitHub'],
        ['#E58A5E', 'NÖRONA'],
        ['#34A853', 'E-Posta'],
        ['#FBBC04', 'Wolfram Math']
      ];
      let bx = 18;
      ctx.font = '12px "Plus Jakarta Sans", Arial, sans-serif';
      bookmarks.forEach(([dotCol, label]) => {
        ctx.fillStyle = dotCol;
        ctx.beginPath();
        ctx.arc(bx + 6, 44, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D5D8DC';
        ctx.fillText(label, bx + 16, 44);
        bx += ctx.measureText(label).width + 34;
      });

      // 2. YouTube Koyu Sayfa Gövdesi & Üst Arama Çubuğu
      ctx.fillStyle = '#0F0F0F';
      ctx.fillRect(0, 58, w, h - 58);

      // YouTube Logo + Premium TR
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(16, 74, 16, 2);
      ctx.fillRect(16, 79, 16, 2);
      ctx.fillRect(16, 84, 16, 2);

      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.roundRect(44, 70, 28, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(55, 75);
      ctx.lineTo(55, 85);
      ctx.lineTo(64, 80);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 17px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Premium', 78, 80);
      ctx.fillStyle = '#999999';
      ctx.font = '10px Arial, sans-serif';
      ctx.fillText('TR', 152, 74);

      // Arama kutusu ("türevin tanım kuralları")
      ctx.fillStyle = '#121212';
      ctx.strokeStyle = '#303030';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(268, 66, 442, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F1F1F1';
      ctx.font = '14px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('türevin tanım kuralları', 286, 80);
      ctx.fillStyle = '#222222';
      ctx.fillRect(664, 67, 45, 26);
      ctx.fillStyle = '#DDDDDD';
      ctx.fillText('🔍', 678, 80);

      // 3. ANA VİDEO OYNATICI (İkonik BEYAZ BUders Not Defteri Tahtası — TAM SIĞAN & KIRPILMAZ!)
      const vx = 18;
      const vy = 106;
      const vw = 706;
      const vh = 430;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.clip(); // İçerik beyaz video oynatıcının dışına ASLA taşmaz!

      // Sol üst sayfa kıvrımı & "12/17" etiketi
      ctx.fillStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + 32, vy);
      ctx.lineTo(vx, vy + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#555555';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('12/17', vx + 16, vy + 22);

      // BUders koyu lacivert başlık — beyaz ekranın içine %100 rahatça sığar!
      const inkBlue = '#0B1F8C';
      ctx.fillStyle = inkBlue;
      ctx.strokeStyle = inkBlue;
      ctx.font = 'bold 23px "Comic Sans MS", "Segoe Print", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const titleMaxW = vw - 88;
      ctx.fillText('TÜREVİN TANIM KURALLARI (Definition Rules)', vx + vw * 0.51, vy + 46, titleMaxW);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(vx + 74, vy + 61);
      ctx.lineTo(vx + vw - 60, vy + 60);
      ctx.stroke();

      // 1. satır: f(x) = xⁿ  --->  f'(x) = n · xⁿ⁻¹
      ctx.textAlign = 'left';
      ctx.font = 'italic bold 24px "Comic Sans MS", "Segoe Print", serif';
      ctx.fillText('f(x) = xⁿ', vx + 72, vy + 124);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(vx + 190, vy + 122);
      ctx.lineTo(vx + 258, vy + 122);
      ctx.lineTo(vx + 248, vy + 115);
      ctx.moveTo(vx + 258, vy + 122);
      ctx.lineTo(vx + 248, vy + 129);
      ctx.stroke();
      ctx.fillText("f'(x) = n · xⁿ⁻¹", vx + 274, vy + 124);

      // 2. satır: f(x) = x³  --->  f'(x) = 3x²
      ctx.fillText('f(x) = x³', vx + 144, vy + 178);
      ctx.beginPath();
      ctx.moveTo(vx + 252, vy + 176);
      ctx.lineTo(vx + 306, vy + 176);
      ctx.lineTo(vx + 297, vy + 170);
      ctx.moveTo(vx + 306, vy + 176);
      ctx.lineTo(vx + 297, vy + 182);
      ctx.stroke();
      ctx.fillText("f'(x) = 3x²", vx + 320, vy + 178);

      // 3. satır: 1. Türev Tanım Kuralı: lim(x→a) (f(x) − f(a)) / (x − a)
      ctx.font = 'bold 22px "Comic Sans MS", "Segoe Print", sans-serif';
      ctx.fillText('1. Türev Tanım Kuralı:', vx + 44, vy + 254);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(vx + 44, vy + 266);
      ctx.lineTo(vx + 240, vy + 265);
      ctx.stroke();

      // Limit & kesir gösterimi (beyaz çerçevenin içine tam oturtulmuş!)
      ctx.font = 'bold 24px "Comic Sans MS", serif';
      ctx.fillText('lim', vx + 286, vy + 248);
      ctx.font = 'bold 17px "Comic Sans MS", serif';
      ctx.fillText('x → a', vx + 279, vy + 274);

      ctx.font = 'bold 23px "Comic Sans MS", serif';
      ctx.textAlign = 'center';
      ctx.fillText('f(x) − f(a)', vx + 422, vy + 238);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(vx + 350, vy + 254);
      ctx.lineTo(vx + 494, vy + 254);
      ctx.stroke();
      ctx.fillText('x − a', vx + 422, vy + 278);

      // Minik kalem imleci (ekran görüntüsündeki gibi!)
      ctx.save();
      ctx.translate(vx + 528, vy + 266);
      ctx.rotate(-0.65);
      ctx.strokeStyle = '#3A3A3A';
      ctx.fillStyle = '#EAEAEA';
      ctx.lineWidth = 2;
      ctx.fillRect(-5, -16, 10, 24);
      ctx.strokeRect(-5, -16, 10, 24);
      ctx.restore();

      // Oynatıcı alt ince ilerleme çubuğu (tam ekran olmayan YouTube oynatıcı kontrol şeridi)
      ctx.fillStyle = 'rgba(15, 15, 15, 0.72)';
      ctx.fillRect(vx, vy + vh - 34, vw, 34);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(vx + 12, vy + vh - 30, vw - 24, 3);
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(vx + 12, vy + vh - 30, (vw - 24) * 0.42, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.font = 'bold 12px Arial, sans-serif';
      ctx.fillText('❚❚   🔊   06:14 / 14:38', vx + 16, vy + vh - 14);
      ctx.textAlign = 'right';
      ctx.fillText('CC   ⚙   ⛶', vx + vw - 16, vy + vh - 14);
      ctx.restore();

      // 4. Video Altı Başlık, Kanal Bilgisi ("BUders Boğaziçiliden Özel Ders") ve Etkileşim Çubuğu
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F1F1F1';
      ctx.font = 'bold 17px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(
        'Calculus I: Türevin Tanım Kuralları (Definition Rules) · buders.com',
        18,
        558,
        vw
      );

      // BUders Kanal Avatarı
      ctx.fillStyle = '#1E463A';
      ctx.beginPath();
      ctx.arc(38, 600, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BU', 38, 601);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('BUders Boğaziçiliden Özel Ders', 64, 592);
      ctx.fillStyle = '#AAAAAA';
      ctx.font = '12px Arial, sans-serif';
      ctx.fillText('275 B abone', 64, 610);

      // Abone ol + Beğen / Paylaş butonları (tam vw=706 hizasında!)
      ctx.fillStyle = '#F1F1F1';
      ctx.beginPath();
      ctx.roundRect(298, 584, 86, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#0F0F0F';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Abone ol', 341, 600);

      ctx.fillStyle = '#272727';
      ctx.beginPath();
      ctx.roundRect(528, 584, 92, 32, 16);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(628, 584, 92, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#F1F1F1';
      ctx.fillText('👍 10 B', 574, 600);
      ctx.fillText('↗ Paylaş', 674, 600);

      // 5. Sağ Sütun: Düzenli Önerilen Ders Videoları (tam ekran içine sığacak şekilde maxWidth'li!)
      ctx.textAlign = 'left';
      const recs = [
        ['Calculus I: Limit Tanımı', 'BUders Boğaziçiliden', '18:42', '#FFFFFF', '#0B1F8C', 'lim f(x)'],
        ['Türev Alma Kuralları – 2', 'BUders Boğaziçiliden', '22:15', '#FFFFFF', '#0B1F8C', "(f·g)'"],
        ['Zincir Kuralı (Chain Rule)', 'BUders Boğaziçiliden', '16:08', '#FFFFFF', '#0B1F8C', 'dy/dx'],
        ['Lineer Cebir: Matrisler', 'BUders Boğaziçiliden', '24:30', '#FFFFFF', '#1A5238', 'det(A)'],
        ['Three.js ile 3D WebGL', 'Web Programlama', '19:50', '#1B2538', '#FFBE4F', '3D Web']
      ];
      recs.forEach(([title, ch, dur, bg, fg, formula], idx) => {
        const ry = 108 + idx * 98;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(740, ry, 122, 76, 7);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.font = 'bold 17px "Comic Sans MS", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(formula, 801, ry + 38, 110);
        ctx.fillStyle = 'rgba(0,0,0,0.82)';
        ctx.fillRect(824, ry + 56, 34, 15);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(dur, 841, ry + 64);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#F1F1F1';
        ctx.font = 'bold 12px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(title, 870, ry + 20, 144);
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '11px Arial, sans-serif';
        ctx.fillText(ch, 870, ry + 40, 144);
        ctx.fillText('142 B görüntüleme', 870, ry + 56, 144);
      });
      ctx.restore();
    },
    2048,
    1280,
    1,
    1
  );
}

/**
 * Yazılım ve Matematik kitap sırtı dokusu (çalışma odası kitaplığı için!).
 * Yakınlaştırmada kitap isimleri ve cilt detayları cam gibi net görünür.
 */
export function createBookSpineTexture(title, bgHex, textHex = '#FAF5EC') {
  return getCachedTexture(
    `book_spine_hd_${title}_${bgHex}`,
    (ctx, w, h) => {
      // Cilt arka planı + kenarlarda hafif 3D cilt gölgesi
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);

      const edgeShade = ctx.createLinearGradient(0, 0, w, 0);
      edgeShade.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
      edgeShade.addColorStop(0.14, 'rgba(255, 255, 255, 0.08)');
      edgeShade.addColorStop(0.86, 'rgba(0, 0, 0, 0.04)');
      edgeShade.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
      ctx.fillStyle = edgeShade;
      ctx.fillRect(0, 0, w, h);

      // Üst ve alt çift altın cilt şeridi
      ctx.fillStyle = 'rgba(255, 232, 180, 0.68)';
      ctx.fillRect(0, 26, w, 6);
      ctx.fillRect(0, 38, w, 2);
      ctx.fillRect(0, h - 42, w, 2);
      ctx.fillRect(0, h - 34, w, 6);

      // Kitap adı (yüksek çözünürlükte keskin okunaklı!)
      ctx.save();
      ctx.translate(w / 2, h * 0.48);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = textHex;
      ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 0, 0, h - 130);
      ctx.restore();

      // Alt cilt yayınevi / seri rozeti
      ctx.fillStyle = 'rgba(255, 240, 210, 0.55)';
      ctx.fillRect(w * 0.28, h - 68, w * 0.44, 4);
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ED. II', w / 2, h - 54);
    },
    128,
    512,
    1,
    1
  );
}

/**
 * Gerçekçi analog duvar saati kadran dokusu (akrep/yelkovan/saniye 3D olarak canlı döner!).
 */
export function createClockDialTexture() {
  return getCachedTexture(
    'analog_clock_dial',
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.48;
      ctx.fillStyle = '#FBF7EE';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isHour = i % 5 === 0;
        const rIn = isHour ? r * 0.78 : r * 0.87;
        const rOut = r * 0.93;
        ctx.strokeStyle = isHour ? '#2C2622' : '#9B9288';
        ctx.lineWidth = isHour ? 4.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        ctx.stroke();
      }

      ctx.fillStyle = '#2C2622';
      ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [12, 3, 6, 9].forEach((num) => {
        const a = (num / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(String(num), cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
      });
    },
    256,
    256,
    1,
    1
  );
}

/**
 * Gerçekçi asfalt şehir caddesi & şerit çizgisi dokusu (Metro ve Reels sokakları için!).
 */
export function createAsphaltRoadTexture() {
  return getCachedTexture(
    'city_asphalt_road',
    (ctx, w, h) => {
      ctx.fillStyle = '#252830';
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 900; i++) {
        const px = Math.abs(Math.sin(i * 19.3) * 43758.5) % 1;
        const py = Math.abs(Math.sin(i * 71.7) * 29412.3) % 1;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(px * w, py * h, 3, 3);
      }

      // Kenar beyaz yol çizgileri
      ctx.fillStyle = 'rgba(235, 238, 242, 0.55)';
      ctx.fillRect(0, 10, w, 4);
      ctx.fillRect(0, h - 14, w, 4);

      // Orta kesikli şerit çizgisi
      ctx.fillStyle = 'rgba(245, 212, 128, 0.72)';
      for (let x = 16; x < w; x += 64) {
        ctx.fillRect(x, h * 0.5 - 3, 34, 6);
      }
    },
    256,
    256,
    8,
    1
  );
}

/**
 * Gerçek kat ölçeğine (kat başına 1 geniş pencere/balkon!) tam uyumlu modern gece apartman cephe dokusu!
 * Önceki minik pencereli kutular yerine oturduğun daireyle birebir aynı kat yüksekliğinde!
 */
export function createScaledApartmentFacadeTexture(seed = 0, wallHex = '#2B2B38', floors = 4) {
  return getCachedTexture(
    `scaled_apt_facade_${seed}_${wallHex}_${floors}`,
    (ctx, w, h) => {
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, 0, w, h);

      const floorH = h / floors;
      for (let f = 0; f < floors; f++) {
        const y0 = f * floorH;
        // Kat arası beton döşeme silmesi
        ctx.fillStyle = 'rgba(210, 215, 228, 0.14)';
        ctx.fillRect(0, y0, w, 5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(0, y0 + 5, w, 3);

        // Her katta 2 geniş gerçek daire penceresi (oturduğumuz dairenin penceresiyle aynı ölçek!)
        for (let c = 0; c < 2; c++) {
          const hash = Math.abs(Math.sin((f * 23 + c * 41 + seed * 67) * 12.9898) * 43758.5) % 1;
          const wx = c === 0 ? w * 0.10 : w * 0.56;
          const wy = y0 + floorH * 0.22;
          const ww = w * 0.34;
          const wh = floorH * 0.54;

          // Pencere söve çerçevesi
          ctx.fillStyle = '#1B1C26';
          ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

          if (hash > 0.45) {
            // Işıklı daire içi (sıcak oturma odası veya hafif mavi TV/çalışma ışığı)
            const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
            if (hash > 0.82) {
              g.addColorStop(0, '#B9D6FA');
              g.addColorStop(1, '#5F84B8');
            } else {
              g.addColorStop(0, '#FFE4AA');
              g.addColorStop(1, '#C98C4E');
            }
            ctx.fillStyle = g;
            ctx.fillRect(wx, wy, ww, wh);

            // Tül perde silueti
            ctx.fillStyle = 'rgba(30, 26, 40, 0.28)';
            ctx.fillRect(wx, wy, ww * 0.18, wh);
            ctx.fillRect(wx + ww * 0.82, wy, ww * 0.18, wh);
          } else {
            // Karanlık gece cam yansıması
            const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
            g.addColorStop(0, '#1C263B');
            g.addColorStop(1, '#101524');
            ctx.fillStyle = g;
            ctx.fillRect(wx, wy, ww, wh);
          }

          // Pencere doğraması (haç kayıt — dairemizle birebir uyumlu!)
          ctx.fillStyle = '#36384A';
          ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
          ctx.fillRect(wx, wy + wh * 0.40, ww, 4);
        }
      }
    },
    256,
    512,
    1,
    1
  );
}

export function createPhysicalMat(hex, roughness = 0.72, metalness = 0.04, extra = {}) {
  // Intel UHD 630 optimizasyonu: MeshPhysicalMaterial (clearcoat+sheen) yerine hafif
  // MeshStandardMaterial ve varsayılan OPAQUE (Early-Z donanım hızlandırması açık!).
  const {
    clearcoat: _c,
    clearcoatRoughness: _cr,
    sheen: _s,
    sheenRoughness: _sr,
    sheenColor: _sc,
    ...stdExtra
  } = extra;
  const opacity = stdExtra.opacity ?? 1.0;
  const isTransparent = stdExtra.transparent ?? opacity < 0.99;

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness,
    transparent: isTransparent,
    opacity,
    ...stdExtra
  });
}

// --- ORTAK GERÇEKÇİ 3D ŞEHİR OTOMOBİLİ (4 LASTİK + ALÜMİNYUM JANT + CAM + TAMPON + AYNA + FAR/STOP!) ---
let _carAssets = null;
const _carPaintMatCache = new Map();

function getSharedCarAssets() {
  if (_carAssets) return _carAssets;
  const tireGeo = markShared(new THREE.CylinderGeometry(0.21, 0.21, 0.15, 14));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = markShared(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 10));
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = markShared(new THREE.CylinderGeometry(0.045, 0.045, 0.168, 8));
  hubGeo.rotateZ(Math.PI / 2);

  _carAssets = {
    tireGeo,
    rimGeo,
    hubGeo,
    chassisGeo: markShared(new THREE.BoxGeometry(1.16, 0.16, 2.52)),
    lowerBodyGeo: markShared(new THREE.BoxGeometry(1.26, 0.36, 2.60)),
    hoodTrimGeo: markShared(new THREE.BoxGeometry(1.20, 0.06, 0.88)),
    cabinGlassGeo: markShared(new THREE.BoxGeometry(1.08, 0.36, 1.32)),
    roofCapGeo: markShared(new THREE.BoxGeometry(1.04, 0.065, 1.12)),
    bumperGeo: markShared(new THREE.BoxGeometry(1.28, 0.16, 0.12)),
    grilleGeo: markShared(new THREE.BoxGeometry(0.56, 0.14, 0.04)),
    plateGeo: markShared(new THREE.BoxGeometry(0.32, 0.08, 0.03)),
    mirrorGeo: markShared(new THREE.BoxGeometry(0.11, 0.065, 0.08)),
    headlightGeo: markShared(new THREE.BoxGeometry(0.24, 0.10, 0.04)),
    taillightGeo: markShared(new THREE.BoxGeometry(0.26, 0.09, 0.04)),
    tireMat: markShared(createPhysicalMat('#1A1C20', 0.88, 0.05)),
    rimMat: markShared(createPhysicalMat('#C8CFD8', 0.24, 0.82)),
    bumperMat: markShared(createPhysicalMat('#22252C', 0.72, 0.18)),
    glassMat: markShared(createPhysicalMat('#182232', 0.14, 0.62)),
    plateMat: markShared(createPhysicalMat('#ECEFF2', 0.65, 0.02)),
    headMat: markShared(new THREE.MeshBasicMaterial({ color: '#FFF5D2' })),
    tailMat: markShared(new THREE.MeshBasicMaterial({ color: '#FF3648' })),
    tailOffMat: markShared(createPhysicalMat('#8F242E', 0.4, 0.2))
  };
  return _carAssets;
}

function getCachedCarPaintMat(colorHex) {
  if (_carPaintMatCache.has(colorHex)) return _carPaintMatCache.get(colorHex);
  const mat = markShared(createPhysicalMat(colorHex, 0.32, 0.50));
  _carPaintMatCache.set(colorHex, mat);
  return mat;
}

/**
 * Tüm günlük hayat sahnelerinde (Metro, Reels, Evde Ders) kullanılan gerçekçi 3D sedan otomobil.
 * 4 lastik alt yüzeyi tam y = 0.00'dadır; hareketli araçlar için `car.userData.wheels` döndürülebilir.
 * Gövde parçaları materyal bazında kayıpsız birleştirilerek araç başına 16 -> 6 draw call'a iner!
 */
export function buildRealisticCityCar(colorHex = '#496A85', { lightsOn = true } = {}) {
  const a = getSharedCarAssets();
  const car = new THREE.Group();
  const paintMat = getCachedCarPaintMat(colorHex);

  const bodyGrp = new THREE.Group();

  // Alt şasi & gövde kaportası
  const chassis = new THREE.Mesh(a.chassisGeo, a.bumperMat);
  chassis.position.set(0, 0.22, 0);
  bodyGrp.add(chassis);

  const lowerBody = new THREE.Mesh(a.lowerBodyGeo, paintMat);
  lowerBody.position.set(0, 0.44, 0);
  bodyGrp.add(lowerBody);

  // Ön kaput hafif formu
  const hood = new THREE.Mesh(a.hoodTrimGeo, paintMat);
  hood.position.set(0, 0.62, 0.82);
  hood.rotation.x = 0.07;
  bodyGrp.add(hood);

  // Camlı kabin + gövde rengi tavan
  const cabin = new THREE.Mesh(a.cabinGlassGeo, a.glassMat);
  cabin.position.set(0, 0.79, -0.08);
  bodyGrp.add(cabin);

  const roof = new THREE.Mesh(a.roofCapGeo, paintMat);
  roof.position.set(0, 0.985, -0.10);
  bodyGrp.add(roof);

  // Ön & arka tamponlar, ön radyatör ızgarası, plakalar ve yan aynalar
  const frontBumper = new THREE.Mesh(a.bumperGeo, a.bumperMat);
  frontBumper.position.set(0, 0.26, 1.30);
  bodyGrp.add(frontBumper);
  const rearBumper = new THREE.Mesh(a.bumperGeo, a.bumperMat);
  rearBumper.position.set(0, 0.26, -1.30);
  bodyGrp.add(rearBumper);

  const grille = new THREE.Mesh(a.grilleGeo, a.bumperMat);
  grille.position.set(0, 0.43, 1.305);
  bodyGrp.add(grille);

  const fPlate = new THREE.Mesh(a.plateGeo, a.plateMat);
  fPlate.position.set(0, 0.28, 1.36);
  bodyGrp.add(fPlate);
  const rPlate = new THREE.Mesh(a.plateGeo, a.plateMat);
  rPlate.position.set(0, 0.32, -1.36);
  bodyGrp.add(rPlate);

  [-0.66, 0.66].forEach((mx) => {
    const mirror = new THREE.Mesh(a.mirrorGeo, paintMat);
    mirror.position.set(mx, 0.68, 0.34);
    bodyGrp.add(mirror);
  });

  // Ön farlar & arka stoplar
  const hlMat = lightsOn ? a.headMat : a.plateMat;
  const tlMat = lightsOn ? a.tailMat : a.tailOffMat;
  [-0.44, 0.44].forEach((lx) => {
    const hl = new THREE.Mesh(a.headlightGeo, hlMat);
    hl.position.set(lx, 0.47, 1.305);
    bodyGrp.add(hl);
    const tl = new THREE.Mesh(a.taillightGeo, tlMat);
    tl.position.set(lx, 0.48, -1.305);
    bodyGrp.add(tl);
  });

  // Aynı materyalli statik gövde parçalarını kayıpsız birleştir (0 poligon değişikliği!)
  batchStaticMeshes(bodyGrp, { minGroupSize: 2, freeze: true });
  bodyGrp.matrixAutoUpdate = false;
  bodyGrp.updateMatrix();
  car.add(bodyGrp);

  // 4 gerçek kauçuk lastik + alüminyum alaşım jant + göbek (alt yüzey tam y = 0.00!)
  const wheels = [];
  [
    [-0.60, 0.80],
    [0.60, 0.80],
    [-0.60, -0.80],
    [0.60, -0.80]
  ].forEach(([wx, wz]) => {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.21, wz);
    const tireM = new THREE.Mesh(a.tireGeo, a.tireMat);
    const rimM = new THREE.Mesh(a.rimGeo, a.rimMat);
    const hubM = new THREE.Mesh(a.hubGeo, a.bumperMat);
    tireM.matrixAutoUpdate = false;
    rimM.matrixAutoUpdate = false;
    hubM.matrixAutoUpdate = false;
    tireM.updateMatrix();
    rimM.updateMatrix();
    hubM.updateMatrix();
    wGrp.add(tireM, rimM, hubM);
    car.add(wGrp);
    wheels.push(wGrp);
  });

  car.userData.wheels = wheels;
  car.userData.dynamic = true;
  return car;
}

/**
 * Vincent van Gogh — "Yıldızlı Gece" (The Starry Night) prosedürel yağlıboya tuval dokusu.
 * Şömine üstü galeri tablosu için canlı fırça darbeleri, döngülü gece göğü, hilal,
 * yıldız haleleri, servi ağacı ve ışıklı köy silueti üretir.
 */
export function createStarryNightTexture() {
  return getCachedTexture(
    'starry_night_painting_hd',
    (ctx, w, h) => {
      // 1. Derin gece laciverti -> ufuk turkuazı temel gökyüzü
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
      skyGrad.addColorStop(0.0, '#0D1E4C');
      skyGrad.addColorStop(0.45, '#19387A');
      skyGrad.addColorStop(0.82, '#2B5B9E');
      skyGrad.addColorStop(1.0, '#6298C8');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Empresyonist kısa fırça darbeleriyle dokulu gökyüzü
      const strokeCols = ['#142B63', '#234A91', '#386BB5', '#5C90CE', '#85B4DE', '#102252'];
      ctx.lineCap = 'round';
      for (let i = 0; i < 240; i++) {
        const px = ((i * 67) % w);
        const py = ((i * 43) % Math.floor(h * 0.72));
        const ang = Math.sin(px * 0.015 + py * 0.01) * 0.45;
        ctx.strokeStyle = strokeCols[i % strokeCols.length];
        ctx.lineWidth = 4 + (i % 4);
        ctx.beginPath();
        ctx.moveTo(px - Math.cos(ang) * 14, py - Math.sin(ang) * 14);
        ctx.lineTo(px + Math.cos(ang) * 14, py + Math.sin(ang) * 14);
        ctx.stroke();
      }

      // 3. Orta gökyüzünde ikonik büyük rüzgar girdabı (çift sarmal!)
      const drawSwirl = (cx, cy, maxR, turns, dir, colA, colB) => {
        for (let band = 0; band < 3; band++) {
          ctx.strokeStyle = band === 1 ? colB : colA;
          ctx.lineWidth = band === 1 ? 5.5 : 4.2;
          ctx.setLineDash([12, 6]);
          ctx.beginPath();
          const steps = 65;
          for (let s = 0; s <= steps; s++) {
            const frac = s / steps;
            const a = frac * Math.PI * 2 * turns * dir + band * 0.55;
            const r = 6 + frac * (maxR - band * 8);
            const sx = cx + Math.cos(a) * r * 1.35;
            const sy = cy + Math.sin(a) * r * 0.78;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      };

      // Akan gök şeridi (soldan sağa dalgalanan açık mavi-krem akış)
      const waveBands = [
        { yOff: -16, col: '#7AB0DF', w: 7 },
        { yOff: -6, col: '#C4DDF2', w: 5.5 },
        { yOff: 5, col: '#487DC2', w: 8 },
        { yOff: 16, col: '#A8CDE9', w: 5 }
      ];
      waveBands.forEach((wb) => {
        ctx.strokeStyle = wb.col;
        ctx.lineWidth = wb.w;
        ctx.setLineDash([14, 5]);
        ctx.beginPath();
        for (let x = w * 0.14; x <= w * 0.78; x += 8) {
          const t = (x - w * 0.14) / (w * 0.64);
          const y = h * 0.44 + Math.sin(t * Math.PI * 2.1) * 34 + wb.yOff;
          if (x === w * 0.14) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      drawSwirl(w * 0.50, h * 0.39, 52, 1.8, 1, '#9CC6EA', '#E3EEF8');
      drawSwirl(w * 0.67, h * 0.46, 34, 1.5, -1, '#79B0DF', '#D2E5F5');

      // 4. Parlak dönen yıldızlar (eş merkezli kesikli halelerle!)
      const stars = [
        [w * 0.18, h * 0.22, 22],
        [w * 0.35, h * 0.16, 26],
        [w * 0.47, h * 0.19, 17],
        [w * 0.62, h * 0.14, 21],
        [w * 0.74, h * 0.26, 18],
        [w * 0.33, h * 0.56, 27],
        [w * 0.14, h * 0.48, 15],
        [w * 0.58, h * 0.29, 14]
      ];
      stars.forEach(([sx, sy, sr]) => {
        const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 1.45);
        g.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
        g.addColorStop(0.45, 'rgba(248, 210, 95, 0.52)');
        g.addColorStop(1, 'rgba(40, 88, 156, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#F6DB7A';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.30, 0, Math.PI * 2);
        ctx.fill();
      });

      // 5. Sağ üstte parlak altın hilal ay ve sıcak haleleri
      const mx = w * 0.85;
      const my = h * 0.20;
      const mGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 64);
      mGlow.addColorStop(0, 'rgba(255, 224, 102, 0.95)');
      mGlow.addColorStop(0.45, 'rgba(245, 185, 62, 0.48)');
      mGlow.addColorStop(1, 'rgba(25, 56, 122, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(mx, my, 64, 0, Math.PI * 2);
      ctx.fill();

      [38, 49].forEach((hr, hi) => {
        ctx.strokeStyle = hi === 0 ? '#F9D66A' : '#E8B652';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(mx, my, hr, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      ctx.fillStyle = '#F5BA3B';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B5392';
      ctx.beginPath();
      ctx.arc(mx - 10, my - 4, 17, 0, Math.PI * 2);
      ctx.fill();

      // 6. Dalgalı koyu mavi dağlar & ufuk tepeleri
      ctx.fillStyle = '#182C5C';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.74);
      ctx.quadraticCurveTo(w * 0.25, h * 0.64, w * 0.52, h * 0.72);
      ctx.quadraticCurveTo(w * 0.76, h * 0.60, w, h * 0.68);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#111E3F';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.80);
      ctx.quadraticCurveTo(w * 0.34, h * 0.72, w * 0.66, h * 0.79);
      ctx.quadraticCurveTo(w * 0.85, h * 0.74, w, h * 0.80);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // 7. Vadi köyü evleri, sıcak sarı pencereler ve sivri kilise kulesi
      const houses = [
        [w * 0.36, h * 0.84, 34, 24],
        [w * 0.44, h * 0.82, 38, 28],
        [w * 0.54, h * 0.83, 30, 26],
        [w * 0.62, h * 0.81, 42, 28],
        [w * 0.73, h * 0.84, 36, 24],
        [w * 0.84, h * 0.83, 34, 26]
      ];
      houses.forEach(([hx, hy, hw, hh]) => {
        ctx.fillStyle = '#1B2D4E';
        ctx.fillRect(hx, hy, hw, hh);
        ctx.fillStyle = '#0F1A33';
        ctx.beginPath();
        ctx.moveTo(hx - 4, hy);
        ctx.lineTo(hx + hw * 0.5, hy - 14);
        ctx.lineTo(hx + hw + 4, hy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F6CF65';
        ctx.fillRect(hx + 7, hy + 7, 7, 7);
        ctx.fillRect(hx + hw - 14, hy + 8, 6, 7);
      });

      // Sivri kule
      const spX = w * 0.525;
      ctx.fillStyle = '#1B2E52';
      ctx.fillRect(spX - 9, h * 0.76, 18, 42);
      ctx.fillStyle = '#2A4370';
      ctx.beginPath();
      ctx.moveTo(spX - 11, h * 0.76);
      ctx.lineTo(spX, h * 0.57);
      ctx.lineTo(spX + 11, h * 0.76);
      ctx.closePath();
      ctx.fill();

      // 8. Sol ön planda yükselen alev biçimli koyu servi ağacı
      ctx.fillStyle = '#0C1718';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h);
      ctx.bezierCurveTo(w * 0.07, h * 0.72, w * 0.16, h * 0.52, w * 0.17, h * 0.24);
      ctx.bezierCurveTo(w * 0.21, h * 0.14, w * 0.23, h * 0.10, w * 0.22, h * 0.22);
      ctx.bezierCurveTo(w * 0.25, h * 0.34, w * 0.21, h * 0.52, w * 0.27, h * 0.68);
      ctx.bezierCurveTo(w * 0.28, h * 0.82, w * 0.26, h * 0.92, w * 0.29, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1E3328';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * 0.95);
      ctx.bezierCurveTo(w * 0.14, h * 0.68, w * 0.20, h * 0.44, w * 0.21, h * 0.19);
      ctx.stroke();
    },
    512,
    384,
    1,
    1
  );
}

/**
 * Gerçekçi şömine taş / koyu ateş tuğlası dokusu.
 */
export function createFireplaceStoneTexture() {
  return getCachedTexture(
    'fireplace_stone_masonry',
    (ctx, w, h) => {
      ctx.fillStyle = '#4B4440';
      ctx.fillRect(0, 0, w, h);
      const rows = 9;
      const cols = 4;
      const rw = w / cols;
      const rh = h / rows;
      const tones = ['#6B615A', '#5E554F', '#786D65', '#554D48', '#6F645C'];
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 3 + Math.abs(c) * 2) % tones.length];
          ctx.fillRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
          ctx.fillStyle = 'rgba(255, 240, 220, 0.06)';
          ctx.fillRect(c * rw + off + 3, r * rh + 3, rw - 6, 4);
        }
      }
    },
    256,
    256,
    2,
    2
  );
}

/**
 * Çalışma odası mantar panosu dokusu:
 * Matematik (Kalkülüs), Fizik formülleri ve Beyin Biyolojisi / Nörokimya ders notları!
 */
export function createStudyCorkboardTexture() {
  return getCachedTexture(
    'study_corkboard_notes_hd',
    (ctx, w, h) => {
      // 1. Doğal mantar pano zemini
      ctx.fillStyle = '#BA8B5E';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        const x = (Math.abs(Math.sin(i * 19.31) * 43758.5) % 1) * w;
        const y = (Math.abs(Math.sin(i * 73.17) * 28411.3) % 1) * h;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(92, 56, 28, 0.22)' : 'rgba(235, 200, 158, 0.16)';
        ctx.fillRect(x, y, 4 + (i % 4), 3 + (i % 3));
      }

      const drawCard = ({ x, y, cw, ch, rot, bg, headerBg, headerCol, title, lines }) => {
        ctx.save();
        ctx.translate(x + cw / 2, y + ch / 2);
        ctx.rotate(rot);

        // Yumuşak kâğıt gölgesi
        ctx.fillStyle = 'rgba(42, 24, 10, 0.26)';
        ctx.fillRect(-cw / 2 + 6, -ch / 2 + 8, cw, ch);

        // Kâğıt gövdesi
        ctx.fillStyle = bg;
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);

        // İnce defter çizgileri
        ctx.strokeStyle = 'rgba(80, 96, 120, 0.13)';
        ctx.lineWidth = 1.5;
        for (let ly = -ch / 2 + 78; ly < ch / 2 - 14; ly += 42) {
          ctx.beginPath();
          ctx.moveTo(-cw / 2 + 16, ly);
          ctx.lineTo(cw / 2 - 16, ly);
          ctx.stroke();
        }

        // Üst renkli başlık bandı
        ctx.fillStyle = headerBg;
        ctx.fillRect(-cw / 2, -ch / 2, cw, 48);

        ctx.fillStyle = headerCol;
        ctx.font = 'bold 21px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, -cw / 2 + 18, -ch / 2 + 25);

        // Formül / ders notu satırları
        ctx.fillStyle = '#202630';
        lines.forEach((line, idx) => {
          const isFormula = line.startsWith('• ');
          ctx.font = isFormula
            ? '600 20px "Plus Jakarta Sans", Arial, sans-serif'
            : 'bold 22px "JetBrains Mono", Consolas, monospace';
          ctx.fillText(line, -cw / 2 + 18, -ch / 2 + 82 + idx * 44, cw - 34);
        });

        ctx.restore();
      };

      // Kart 1 (Sol Üst): MATEMATİK · KALKÜLÜS
      drawCard({
        x: 34,
        y: 34,
        cw: 454,
        ch: 300,
        rot: -0.022,
        bg: '#FFF6CC',
        headerBg: '#D9A438',
        headerCol: '#1E1608',
        title: 'MATEMATİK · KALKÜLÜS',
        lines: [
          "f'(x) = lim(h→0) [f(x+h)−f(x)] / h",
          '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C  (n ≠ −1)',
          'e^(iπ) + 1 = 0   (Euler)',
          'sin²θ + cos²θ = 1'
        ]
      });

      // Kart 2 (Sağ Üst): FİZİK · TEMEL YASALAR
      drawCard({
        x: 534,
        y: 38,
        cw: 454,
        ch: 300,
        rot: 0.02,
        bg: '#E3F2FD',
        headerBg: '#2F6FA8',
        headerCol: '#FFFFFF',
        title: 'FİZİK · TEMEL FORMÜLLER',
        lines: [
          'F = m · a      |   p = m · v',
          'E = m · c²     |   Eₖ = ½ m v²',
          'V = I · R      |   P = V · I',
          'v = λ · f      |   W = F · Δx'
        ]
      });

      // Kart 3 (Sol Alt): BİYOLOJİ · NÖRON & BEYİN
      drawCard({
        x: 38,
        y: 378,
        cw: 454,
        ch: 304,
        rot: 0.016,
        bg: '#E1F5E8',
        headerBg: '#2E7D5B',
        headerCol: '#FFFFFF',
        title: 'BİYOLOJİ · NÖRON & SİNAPS',
        lines: [
          '• ~86 Milyar Nöron · %20 Enerji',
          '• Dinlenim: −70 mV → Aksiyon: +40 mV',
          '• Hipokampus: Uzun Süreli Bellek',
          '• Amigdala: Duygu & Tehdit Algısı'
        ]
      });

      // Kart 4 (Sağ Alt): BİYOLOJİ · NÖROKİMYA & LOBLAR
      drawCard({
        x: 530,
        y: 374,
        cw: 456,
        ch: 304,
        rot: -0.018,
        bg: '#FDE8DF',
        headerBg: '#C65B43',
        headerCol: '#FFFFFF',
        title: 'BEYİN NOTLARI · NÖROKİMYA',
        lines: [
          '• Dopamin: Ödül Beklentisi & Odak',
          '• BDNF: Sinaptik Plastisite Desteği',
          '• Frontal: Karar · Temporal: İşitme',
          '• Oksipital: Görme · Serebellum: Denge'
        ]
      });
    },
    1024,
    720,
    1,
    1
  );
}
