<div align="center">

# NÖRONA — İnsan Beyni Etkileşimli 3B Atlası

**İnsan beyninin anatomik yapısını, 7 temel bölgesini ve günlük hayattaki nöral etkileşimlerini gerçek zamanlı 3B sahnelerle keşfet.**

*An interactive 3D human brain atlas exploring neuroanatomy, cortical lobes, and everyday neural pathways directly in the browser.*

[![Live Demo](https://img.shields.io/badge/Canl%C4%B1%20Demo-GitHub%20Pages-6eb4e8?style=for-the-badge&logo=github)](https://cansaglicak.github.io/norona/)
[![Three.js](https://img.shields.io/badge/Three.js-r170%20Offline-000000?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Languages](https://img.shields.io/badge/Dil-TR%20%7C%20EN-5cc4b2?style=for-the-badge)](#)
[![Responsive](https://img.shields.io/badge/Mobil-Uyumlu-2c6ea8?style=for-the-badge)](#)

</div>

---

## Genel Bakış

**NÖRONA**, hiçbir harici framework veya paketleyici (bundler) kullanmadan saf **HTML5**, modüler **CSS3**, **Vanilla ES Modules JavaScript**, özel **GLSL shader’lar**, **Three.js** ve **Web Audio API** ile geliştirilmiş etkileşimli bir nörobilim web uygulamasıdır.

Klasik statik 3B model görüntüleyicilerinden farklı olarak kullanıcıyı önce gerçekçi günlük hayat sahnelerinin içine alır; ardından karakterin başından sinematik bir geçişle **beynin içine dalarak** ilgili lobların ve sinir yollarının nasıl tepki verdiğini canlı olarak gösterir.

---

## Temel Özellikler

### 1. Beyin Nedir? *(4 Adımlı Giriş)*
- Beynin enerji tüketimi (%20 / ~20W), 86 milyar nöron ağı, korteks kıvrımlarının iş bölümü ve derin limbik çekirdeği kamerayla adım adım anlatır.

### 2. Günlük Hayat Senaryoları *(360° 3B Dioramalar → Beynin İçine Dalış)*
Her senaryoda **Kız / Erkek** karakter seçilebilir; ortam 360° incelendikten sonra karakterin başına veya **“Beynin İçine Gir →”** düğmesine tıklanarak canlı beyin etkisine geçilir:

| Aktivite | 3B Ortam | Beyindeki Canlı Etki |
| :--- | :--- | :--- |
| **Müzik Dinlemek** | 5 vagonlu, vatman kabinli ve akşam ufku sisli hareketli **İstanbul M2 Metrosu** | **Web Audio API** ile 72 BPM canlı ritim; Temporal işitme korteksi, Limbik ödül devresi ve Serebellum ritim senkronu |
| **Ders Çalışmak** | Canlı sistem saatli, ders laptoplu ve detaylı çalışma odası | Oksipital-Parietal okuma akışı, Prefrontal odak kilidi ve Hipokampus kalıcı hafıza bağlantısı |
| **Kitap Okumak** | Şömineli, kütüphaneli ve büyük tek kişilik berjer koltuklu sakin okuma evi | Oksipital-Temporal dil ve anlam çözümü, Frontal-Parietal zihinsel canlandırma ve Limbik sakinlik |
| **Yürüyüş Yapmak** | **Bolu Gölcük Tabiat Parkı** göl kenarı, konukevi, kuğular ve eşlikçi köpek | Serebellum denge ritmi, geniş ufuk rahatlaması ve Amigdala stres azalması |
| **Reels Kaydırmak** | Akşam mahallesi manzaralı oturma odasında kısa video akışı ve **Ara Ver (Cama Yaslan)** molası | Aşırı görsel uyarım, değişken ödüllü ani dopamin sıçramaları, Frontal lob yorgunluğu, pencere molasıyla toparlanma ve **4-4-6 Nefes Rehberi** |

### 3. Zihin Gelişimi *(Nöroplastisite & Bilişsel Gelişim)*
- Bilimsel literatürde beyni geliştirdiği kanıtlanmış **7 temel aktivite** (*Yeni Dil Öğrenmek, Matematik & Mantık, Satranç & Strateji, Aerobik Spor, Enstrüman Çalmak, Derin Kitap Okumak, Kaliteli Uyku*) canlı 3B sinaptik yolları, aktif lobları ve kanıta dayalı uygulama önerileriyle sunulur.

### 4. Lobları Keşfet *(7 Anatomik Bölge)*
- **Frontal, Parietal, Temporal, Oksipital Loblar**, **Serebellum (Beyincik)**, **Beyin Sapı** ve **İç Limbik Sistem** doğrudan 3B model üzerinden veya panelden seçilebilir.
- Uzak loblar arası geçişlerde kamerayı beynin içinden kesmek yerine etrafından süzülen **küresel yörünge yayı (`THREE.Spherical`)** ve açıya göre uyarlanan yumuşak geçiş süresi kullanılır.

### Arayüz & Deneyim
- **Çift Dil Desteği (`TR` / `EN`):** Tek tıkla tüm arayüz, 3B etiketler, anlatım adımları, loblar ve senaryolar anlık olarak Türkçe ve İngilizce arasında değişir (`localStorage` ile kalıcı).
- **Göz Yormayan Temalar:** **Derin Gece Laciverti** (Koyu Tema) ve **Yumuşak Sis Mavisi** (Açık Tema) — 3B sahne ışıkları ve ortam parçacıkları temayla eşzamanlı güncellenir.
- **Mobil & Dokunmatik Uyum:** Dikey telefon ekranlarında otomatik genişleyen kamera görüş açısı (`FOV`), kaydırılarak açılıp kapanabilen alt çekmece (*bottom sheet*) ve dokunmatik tıklama toleransı.

---

## Teknik Mimari ve Optimizasyon

Proje, dahili ekran kartına sahip bilgisayarlarda (ör. *Intel UHD Graphics 630*) ve mobil cihazlarda akıcı çalışacak şekilde optimize edilmiştir:

- **Çevrimdışı Paketlenmiş Three.js (`vendor/three/`):** Harici CDN bağımlılığı olmadan internet yokken bile çalışır.
- **Özel GLSL Shader’lar:**
  - Yüksek detaylı anatomik korteks dokusu (sulkus/girüs derinliği, ince kılcal damarlar, yüzey altı ışık yayılımı ve aktif lob vurgusu).
  - **İç Yapı (X-Ray) Derinlik Ön-Geçişi:** Katmanlı kıvrımlarda şeffaflık bozulmasını önleyen `colorWrite: false` derinlik kabuğu.
  - **Örgülü Akson Lifleri:** Monotonik faz entegrasyonu ile akıcı, titreşimsiz biyoelektrik sinir dalgaları.
- **Sıfır Takılmalı Sahne Geçişi:** Açılışta tüm 3B sahne shader’ları bir kez önceden derlenir (`prewarmShaders`), çalışma sırasında ışık veya `scene.fog` aç/kapa yapılmaz.
- **Uyarlanabilir Performans:** FPS düşüşü algılandığında piksel oranını ve tam ekran cam bulanıklığını otomatik dengeleyen koruma katmanı (`perf-lite`).

---

## Proje Yapısı

```text
norona/
├── index.html                  # Ana uygulama giriş noktası ve importmap
├── baslat.bat                  # Windows tek tıkla yerel sunucu başlatıcı
├── assets/
│   └── models/                 # brain.glb ve limbic.glb 3B anatomik modeller
├── css/
│   ├── theme.css               # Koyu (Gece Laciverti) & Açık (Sis Mavisi) tema değişkenleri
│   ├── layout.css              # Masaüstü, tablet ve mobil (bottom sheet) yerleşimi
│   └── components.css          # Kartlar, zaman çizelgesi, ekolayzır, nefes rehberi ve HUD
├── js/
│   ├── main.js                 # Sahne, etkileşim ve render döngüsü koordinasyonu
│   ├── i18n/
│   │   └── i18n.js             # TR / EN çeviri yöneticisi
│   ├── audio/
│   │   └── soundEngine.js      # Web Audio API 72 BPM canlı müzik motoru
│   ├── data/
│   │   ├── brainIntro.js       # "Beyin Nedir?" 4 adımlık TR/EN içeriği
│   │   ├── lobesData.js        # 7 beyin bölgesinin TR/EN verileri ve kamera açıları
│   │   └── scenariosData.js    # 4 günlük hayat senaryosu ve aşama verileri (TR/EN)
│   ├── scene/
│   │   ├── sceneManager.js     # WebGLRenderer, stüdyo IBL, ışıklandırma ve FPS koruyucu
│   │   ├── cameraController.js # OrbitControls, küresel yörünge geçişi ve mobil FOV
│   │   ├── brainModel.js       # 3B beyin yükleyici, GLSL korteks & X-Ray shader’ları
│   │   ├── neuralPulse.js      # Örgülü akson demetleri ve biyoelektrik sinyal dalgaları
│   │   ├── diveTransition.js   # Karakterden beynin içine sinematik geçiş yöneticisi
│   │   ├── activityDiorama.js  # 4 günlük hayat sahnesinin yöneticisi
│   │   ├── characterBuilder.js # Stilize Kız/Erkek 3B karakter ve yolcu üretici
│   │   └── dioramas/           # metroScene, homeStudyScene, scenicWalkScene, homeReelsScene
│   └── ui/
│       ├── uiController.js     # Mod geçişleri, 4-4-6 nefes rehberi ve mobil çekmece
│       ├── themeManager.js     # Tema değiştirici ve localStorage kalıcılığı
│       └── tooltip.js          # 3B lob ve etkileşim imleç etiketi
└── vendor/
    └── three/                  # Yerel Three.js r170 ve eklentileri
```

---

## Kurulum ve Çalıştırma

Proje ES Modules ve `.glb` 3B modeller kullandığı için `index.html` dosyasını doğrudan çift tıklamak yerine yerel bir HTTP sunucusu (veya canlı demo linki) üzerinden açın.

### 1. VS Code Live Server *(Python gerektirmez — Önerilen)*
1. Proje klasörünü **VS Code** ile açın.
2. **Live Server** eklentisi kuruluysa sağ alttaki **Go Live** düğmesine (veya `index.html` dosyasına sağ tıklayıp **Open with Live Server**) tıklayın.

### 2. Windows Tek Tık *(Python kuruluysa)*
1. Proje klasöründeki `baslat.bat` dosyasına çift tıklayın.
2. Uygulama otomatik olarak `http://localhost:8080` adresinde açılır.

### 3. Terminal *(macOS / Linux / Windows — Python kuruluysa)*
```bash
python -m http.server 8080
```
*(Windows’ta `python` yerine `py -m http.server 8080` veya Node.js kuruluysa `npx serve .` kullanılabilir.)*

---

## Kontroller

| Platform | Etkileşim | İşlev |
| :--- | :--- | :--- |
| **Fare** | Sürükle / Tekerlek | 3B sahneyi 360° döndür ve yakınlaştır |
| **Fare** | Loba veya karakterin başına tıkla | Bölge detayını aç veya beynin içine dal |
| **Klavye** | `←` / `→` Ok Tuşları | Giriş adımları ve senaryo aşamaları arasında ilerle |
| **Mobil** | Dokun / İki parmakla yakınlaştır | 3B modeli incele, alt çekmeceyi tutamactan aç/kapat |

---

## Canlı Yayın (GitHub Pages)

Proje derleme adımı gerektirmediği için doğrudan GitHub Pages üzerinden yayınlanabilir:
1. Depoda **Settings → Pages** bölümüne gidin.
2. **Source:** `Deploy from a branch` · **Branch:** `main` · **Folder:** `/ (root)` seçip **Save** butonuna basın.
3. Site kısa süre içinde `https://cansaglicak.github.io/norona/` adresinde yayına alınır.

---

## Lisans ve Kaynaklar

- `vendor/three/` altındaki **Three.js** dosyaları [MIT Lisansı](https://github.com/mrdoob/three.js/blob/dev/LICENSE) kapsamındadır.
- 3B anatomik beyin modelleri eğitim ve görselleştirme amacıyla kullanılmıştır; ticari yeniden dağıtım öncesinde ilgili veri kümesi lisanslarının doğrulanması önerilir.
