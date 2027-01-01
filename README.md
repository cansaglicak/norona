<div align="center">

# NÖRONA — İnsan Beyni Etkileşimli 3B Atlası

**İnsan beyninin anatomik yapısını, 7 temel bölgesini, günlük hayat etkileşimlerini ve nöroplastisite süreçlerini gerçek zamanlı 3B sahnelerle keşfet.**

*An interactive 3D human brain atlas exploring neuroanatomy, cortical lobes, daily life pathways, and neuroplasticity directly in the browser.*

[![Live Demo](https://img.shields.io/badge/Canl%C4%B1%20Demo-GitHub%20Pages-6eb4e8?style=for-the-badge&logo=github)](https://cansaglicak.github.io/norona/)
[![Three.js](https://img.shields.io/badge/Three.js-r170%20Offline-000000?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Languages](https://img.shields.io/badge/Dil-TR%20%7C%20EN-5cc4b2?style=for-the-badge)](#)
[![Responsive](https://img.shields.io/badge/Mobil-Uyumlu-2c6ea8?style=for-the-badge)](#)

</div>

---

## Genel Bakış

**NÖRONA**, hiçbir harici framework veya paketleyici (bundler) kullanmadan saf **HTML5**, modüler **CSS3**, **Vanilla ES Modules JavaScript**, özel **GLSL shader’lar**, **Three.js** ve **Web Audio API** ile geliştirilmiş etkileşimli bir nörobilim web uygulamasıdır.

Klasik statik 3B model görüntüleyicilerinden farklı olarak kullanıcıyı önce gerçekçi günlük hayat ve bilişsel gelişim sahnelerinin içine alır; ardından karakterin başından sinematik bir geçişle **beynin içine dalarak** ilgili lobların ve sinir yollarının nasıl tepki verdiğini canlı olarak gösterir.

---

## Temel Özellikler

### 1. Beyin Nedir? *(4 Adımlı Giriş)*
- Beynin enerji tüketimi (~%20 / ~20W), ~86 milyar nöron ağı, korteks kıvrımlarının iş bölümü ve derin limbik çekirdeği kamerayla adım adım anlatır.

### 2. Lobları Keşfet *(7 Anatomik Bölge)*
- **Frontal, Parietal, Temporal, Oksipital Loblar**, **Serebellum (Beyincik)**, **Beyin Sapı** ve **İç Limbik Sistem** doğrudan 3B model üzerinden veya panelden seçilebilir.
- Uzak loblar arası geçişlerde kamerayı beynin içinden kesmek yerine etrafından süzülen **küresel yörünge yayı (`THREE.Spherical`)** ve açıya göre uyarlanan yumuşak geçiş süresi kullanılır.
- Beyin içi görünümde mobil ve masaüstünde göze batmadan okunabilen **anlık kısa bilgi notu** yer alır.

### 3. Günlük Hayat *(360° 3B Dioramalar → Beynin İçine Dalış)*
Her senaryoda **Kız / Erkek** karakter seçilebilir; ortam incelendikten sonra karakterin başına veya **“Beynin İçine Gir →”** düğmesine tıklanarak canlı beyin etkisine geçilir:

| Aktivite | 3B Ortam | Beyindeki Canlı Etki |
| :--- | :--- | :--- |
| **Müzik Deneyimi** | 5 vagonlu, vatman kabinli ve hareketli şehir bloklu **İstanbul M2 Metrosu** | **Web Audio API** ile 72 BPM canlı ritim; Temporal işitme korteksi, Limbik ödül devresi ve Serebellum tempo senkronu |
| **Ders Çalışma** | Canlı saatli, ders laptoplu, kitaplıklı ve formül/biyoloji panolu çalışma odası | Oksipital-Parietal okuma akışı, Prefrontal odak kilidi ve Hipokampus bellek konsolidasyonu |
| **Odaklı Okuma** | Şömineli, dünya klasikleri kütüphaneli, Yıldızlı Gece tablolu ve fiziksel sayfa çevirmeli okuma evi | Oksipital-Temporal dil çözümü, Frontal-Parietal zihinsel canlandırma ve Limbik sakinlik |
| **Doğa Yürüyüşü** | **Bolu Gölcük Tabiat Parkı** göl kenarı, konukevi, kuğular ve eşlikçi köpek | Serebellum denge ritmi, geniş ufuk rahatlaması ve Amigdala stres azalması |
| **Kısa Video Deneyimi** | Tam donanımlı 1+0 dairede kısa video akışı ve **Ara Ver · Balkona Çık** molası (kapı açma & balkon POV) | Aşırı görsel uyarım, değişken ödüllü dopamin döngüsü, Frontal yorgunluk, balkon molasıyla toparlanma ve **4-4-6 Nefes Rehberi** |

### 4. Bilişsel Gelişim *(Nöroplastisite & 7 Özel 3B Sahne)*
Güncel nörobilim araştırmalarıyla desteklenen **7 temel bilişsel aktivite**, her biri için ayrı 3B ortam ve canlı beyin dalışı ile sunulur:

| Aktivite | 3B Ortam & Etkileşim |
| :--- | :--- |
| **Dil Öğrenimi** | Japandi odasında laptopta canlı Japon eğitmen (*Yuki Sensei*) dersi, Hiragana posteri ve pencere dışında yaşayan Tokyo & Tokyo Kulesi manzarası |
| **Matematik ve Mantık** | Geniş akşam üniversite amfisinde tahtada anlatan eğitmen, canlı el yazısı türev/lineer cebir defteri ve fiziksel sayfa çevirme |
| **Satranç ve Strateji** | Ev salonunda genç çift arasında canlı İtalyan Açılışı maçı, çarpışmasız 3B IK taş hamleleri ve dijital satranç saati |
| **Aerobik ve Hareket** | 400M tartan atletizm pisti, stadyum tabelası, dalgalanan 2 adet Türk Bayrağı, canlı analog stadyum saati ve spor kıyafetli koşucu |
| **Enstrüman Pratiği** | Ev müzik odasında geleneksel akustik duvar piyanosu, **Beethoven – Moonlight Sonata** canlı ses/tuş/pedal senkronu ve dış kafe terası |
| **Odaklı Okuma** | Loş şömineli okuma odasında gerçekçi kâğıt kıvrımlı sayfa çevirme ve derin odaklanma |
| **Kaliteli Uyku** | Tam eşyalı yatak odasında gözleri kapalı uyuyan model ve NREM bellek pekiştirme dalgaları |

### Bilimsel Doğruluk, Arayüz ve Çoklu Cihaz Deneyimi
- **Akademik Kaynak ve Kanıt Düzeyi:** Tüm bölümlerdeki nörobilim açıklamaları hakemli dergilerden derlenmiş DOI bağlantılı kaynaklar ve kanıt düzeyi rozetleriyle (*Güçlü Bilimsel Destek / Sınırlı-Karma Kanıt*) sunulur.
- **Açılış Tercih Menüsü, Çift Dil (`TR` / `EN`) ve Temalar:** İlk ziyarette dil ve **Koyu / Açık Tema** seçimi sorulur; üst çubuktan ve mobil menüden her an değiştirilebilir (`localStorage` ile kalıcı).
- **Mobil & Tablet Uyumluluğu:** Hamburger menü, sürüklenebilir alt çekmece (*bottom sheet*), duyarlı kamera görüş açısı (`FOV`) ve dokunmatik oda inceleme noktaları.

---

## Teknik Mimari ve Performans Optimizasyonu

Proje, harici ekran kartlarının yanı sıra dahili GPU’larda (*Intel UHD Graphics, Iris Xe, AMD Radeon Graphics*) ve mobil cihazlarda yüksek ve kararlı FPS sunacak şekilde **3B modellere, poligonlara ve dokulara dokunmadan** optimize edilmiştir:

- **Çevrimdışı Paketlenmiş Three.js (`vendor/three/`):** Harici CDN bağımlılığı olmadan internet yokken bile çalışır.
- **Özel GLSL Shader’lar:** Yüksek detaylı anatomik korteks dokusu (sulkus/girüs derinliği, yüzey altı ışık yayılımı), `colorWrite: false` X-Ray derinlik kabuğu ve monotonik faz entegrasyonlu akson lifleri.
- **Kayıpsız Geometri Birleştirme (`renderOptimizer.js`):** Statik opak sahne parçaları, ağaçlar, şehir blokları, araç gövdeleri ve rijit karakter kemikleri `BufferGeometryUtils.mergeGeometries` ile birebir aynı geometri ve materyaller korunarak tek draw call’da birleştirilir.
- **Frustum & Occlusion Culling:** Kamera görüş alanı dışındaki nesnelerin kemik/tekerlek güncellemeleri ve kapalı oda duvarlarının arkasında kalan dış manzaralar otomatik olarak atlanır.
- **İsteğe Bağlı Sahne Yükleme & LRU Bellek Yönetimi:** 11 sahne açılışta RAM/VRAM’e yığılmaz; sahneler seçildiğinde yüklenir ve kullanılmayan eski sahnelerin GPU kaynakları serbest bırakılır.
- **Canlı Grafik Kalitesi & FPS İzleyici:** Üst çubuktaki **Düşük / Orta / Yüksek** kalite seçici 3B modelleri gizlemeden DPR, dinamik çözünürlük (DRS) ve CSS filtrelerini (`perf-lite`) yönetir. **`F9`** tuşu veya **`Shift + Kalite`** tıklamasıyla canlı FPS, kare süresi, draw call ve bellek paneli açılabilir.

---

## Proje Yapısı

```text
26BILP0139_NORONA_FINAL_PROJECT/
├── index.html                  # Ana uygulama giriş noktası ve importmap
├── baslat.bat                  # Windows tek tıkla yerel sunucu başlatıcı
├── assets/
│   └── models/                 # brain.glb ve limbic.glb 3B anatomik modeller
├── css/
│   ├── theme.css               # Koyu (Gece Laciverti) & Açık (Sıcak Taş) tema değişkenleri
│   ├── layout.css              # Masaüstü, tablet, mobil çekmece ve perf-lite kuralları
│   └── components.css          # Kartlar, kaynakça, ekolayzır, nefes rehberi, HUD ve FPS paneli
├── js/
│   ├── main.js                 # Sahne, etkileşim, kalite kontrolü ve ana render döngüsü
│   ├── i18n/
│   │   └── i18n.js             # TR / EN çeviri yöneticisi
│   ├── audio/
│   │   ├── soundEngine.js      # Web Audio API 72 BPM canlı müzik ve FFT motoru
│   │   └── pianoEngine.js      # Beethoven Moonlight Sonata ses ve nota senkron motoru
│   ├── data/
│   │   ├── brainIntro.js       # "Beyin Nedir?" 4 adımlık TR/EN içeriği
│   │   ├── lobesData.js        # 7 beyin bölgesinin akademik TR/EN verileri ve kamera açıları
│   │   ├── scenariosData.js    # 5 günlük hayat senaryosu ve aşama verileri (TR/EN)
│   │   └── brainGrowthData.js  # 7 bilişsel gelişim aktivitesi ve akademik kaynakları (TR/EN)
│   ├── scene/
│   │   ├── sceneManager.js     # WebGLRenderer, IBL, DRS, frustum ve canlı performans telemetrisi
│   │   ├── renderOptimizer.js  # Kayıpsız geometri batching, matris dondurma ve kaynak temizliği
│   │   ├── cameraController.js # OrbitControls, küresel yörünge geçişi, oda kilidi ve balkon POV
│   │   ├── brainModel.js       # 3B beyin yükleyici, anatomik beyin sapı & X-Ray shader’ları
│   │   ├── neuralPulse.js      # Örgülü akson demetleri ve biyoelektrik sinyal dalgaları
│   │   ├── diveTransition.js   # İki aşamalı oda-duyarlı beyne dalış ve çıkış geçişi
│   │   ├── activityDiorama.js  # İsteğe bağlı diorama fabrikası ve LRU sahne yöneticisi
│   │   ├── characterBuilder.js # Anatomik el, 3B IK, fiziksel kitap ve karakter üretici
│   │   └── dioramas/           # metroScene, homeStudyScene, homeReadingScene, scenicWalkScene,
│   │                           # homeReelsScene, growthScenes, dioramaMaterials
│   └── ui/
│       ├── uiController.js     # Mod geçişleri, 4-4-6 nefes rehberi, bilgi notu ve mobil çekmece
│       ├── themeManager.js     # Tema değiştirici ve localStorage kalıcılığı
│       └── tooltip.js          # 3B lob ve etkileşim imleç etiketi
└── vendor/
    └── three/                  # Yerel Three.js r170 ve eklentileri
```

---

## Kurulum ve Çalıştırma

Proje ES Modules ve `.glb` 3B modeller kullandığı için `index.html` dosyasını doğrudan çift tıklamak yerine aşağıdaki canlı demo bağlantısını veya yerel bir HTTP sunucusunu kullanın.

### 1. Canlı Demo *(GitHub Pages — Önerilen, Kurulum Gerektirmez)*
Herhangi bir kurulum yapmadan doğrudan tarayıcıda tek tıkla açabilirsiniz:
- **Canlı Uygulama:** [https://cansaglicak.github.io/norona/](https://cansaglicak.github.io/norona/)

### 2. VS Code Live Server *(Yerel — Python gerektirmez)*
1. Proje klasörünü **VS Code** ile açın.
2. **Live Server** eklentisi kuruluysa sağ alttaki **Go Live** düğmesine (veya `index.html` dosyasına sağ tıklayıp **Open with Live Server**) tıklayın.

### 3. Windows Tek Tık *(Yerel — Python kuruluysa)*
1. Proje klasöründeki `baslat.bat` dosyasına çift tıklayın.
2. Uygulama otomatik olarak `http://localhost:8080` adresinde açılır.

### 4. Terminal *(macOS / Linux / Windows)*
```bash
python -m http.server 8080
```
*(Windows’ta `py -m http.server 8080` veya Node.js kuruluysa `npx serve .` kullanılabilir.)*

---

## Kontroller

| Platform | Etkileşim | İşlev |
| :--- | :--- | :--- |
| **Fare** | Sürükle / Tekerlek | 3B sahneyi döndür ve yakınlaştır (balkonda doğal etrafa bakış) |
| **Fare** | Loba veya karakterin başına tıkla | Bölge detayını aç veya beynin içine dal |
| **Klavye** | `←` / `→` Ok Tuşları | Giriş adımları ve senaryo aşamaları arasında ilerle |
| **Klavye / Üst Çubuk** | `F9` veya `Shift + Kalite` | Canlı FPS, draw call, üçgen sayısı ve bellek panelini aç/kapat |
| **Mobil** | Dokun / İki parmakla yakınlaştır | 3B modeli incele, alt çekmeceyi tutamaçtan sürükleyerek aç/kapat |

---

## Canlı Yayın (GitHub Pages)

Proje derleme adımı gerektirmediği için doğrudan GitHub Pages üzerinden yayınlanabilir:
1. Depoda **Settings → Pages** bölümüne gidin.
2. **Source:** `Deploy from a branch` · **Branch:** `main` · **Folder:** `/ (root)` seçip **Save** butonuna basın.
3. Site `https://cansaglicak.github.io/norona/` adresinde yayına alınır.

---

## Lisans ve Kaynaklar

- `vendor/three/` altındaki **Three.js** dosyaları [MIT Lisansı](https://github.com/mrdoob/three.js/blob/dev/LICENSE) kapsamındadır.
- Bilimsel açıklamalar hakemli nörobilim literatürüne dayanmakta olup ilgili DOI referansları uygulama içi kaynakça kartlarında yer almaktadır.
- 3B anatomik beyin modelleri eğitim ve görselleştirme amacıyla kullanılmıştır; ticari yeniden dağıtım öncesinde ilgili veri kümesi lisanslarının doğrulanması önerilir.
