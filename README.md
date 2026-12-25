<<<<<<< HEAD
# NÖRONA — İnsan Beyni Etkileşimli Atlası

Web ve İnternet Programcılığı dersi için **HTML, modüler CSS, Modern JavaScript (ES Modules), Web Audio API ve Three.js (r170)** kullanılarak geliştirilmiş etkileşimli 3D insan beyni atlası ve günlük hayat rehberi.

## Nasıl Çalıştırılır?

Tarayıcı güvenlik politikaları (CORS) nedeniyle 3D `.glb` modelleri ve ES modülleri yerel bir HTTP sunucusu üzerinden açılmalıdır:

1. **Tek tıkla (Önerilen):** Klasördeki `baslat.bat` dosyasına çift tıklayın. Tarayıcı otomatik olarak `http://localhost:8080` adresinde açılır.
2. **VS Code ile:** Klasörü VS Code ile açıp *Live Server* eklentisiyle `index.html` dosyasını çalıştırın.

> Three.js r170 ve tüm eklentiler `vendor/three/` içinde yerel olarak bulunduğu için sunum sırasında **internet bağlantısı olmadan da** eksiksiz çalışır.

## Klasör ve Dosya Mimarisi (Sunum Rehberi)

```text
web_final_proje/
├── index.html                  # Semantik HTML iskeleti, HUD kontrolleri ve yerel import map
├── baslat.bat                  # Sunum için tek tıkla Python yerel sunucu başlatıcı
├── README.md                   # Proje mimarisi, bilimsel özet ve kaynakça
├── assets/
│   └── models/
│       ├── brain.glb           # Yüksek çözünürlüklü dış MRI beyin (~249K üçgen: Korteks + Beyincik + Beyin Sapı, 6,18 MB)
│       └── limbic.glb          # İç 3D Limbik Sistem çekirdeği (Hipokampus, Amigdala, Talamus, 989 KB)
├── vendor/
│   └── three/                  # Yerel Three.js r170 + GLTFLoader + OrbitControls (çevrimdışı destek)
├── css/
│   ├── theme.css               # Koyu (Sinematik Müze) & Açık (Bilim Atlası) tema değişkenleri
│   ├── layout.css              # Tam ekran 3D tuval, üst bar, bilgi paneli, mobil düzen ve perf-lite uyumu
│   └── components.css          # Senaryo kartları, zaman çizelgesi, 72 BPM ekolayzır, 4-4-6 nefes rehberi, tooltip
└── js/
    ├── main.js                 # Ana giriş noktası, 3D raycasting ve 60 FPS render döngüsü
    ├── data/
    │   ├── brainIntro.js       # "Beyin Nedir?" 4 adımlık giriş anlatısı
    │   ├── lobesData.js        # 7 ana beyin bölgesinin görevleri, Latince adları, günlük etkileri ve kamera açıları
    │   └── scenariosData.js    # 4 günlük hayat senaryosu (Müzik Dinlemek, Ders Çalışmak, Yürüyüş Yapmak, Reels Kaydırmak)
    ├── scene/
    │   ├── sceneManager.js     # WebGLRenderer, PMREM stüdyo IBL, ortak sabit ışıklar ve canlı FPS uyarlaması
    │   ├── cameraController.js # OrbitControls, sinematik uçuş, kadraj dengelemesi ve yürüyüş takip kamerası
    │   ├── brainModel.js       # Gerçek MRI dış beyin, 4-örnekli organik PBR shader, derinlik ön-geçişli mavimsi cam X-Ray
    │   ├── neuralPulse.js      # Çift katmanlı DTI sinir yolları, 8-adımlı aksiyon potansiyeli ve odak halkaları
    │   ├── characterBuilder.js # Kız & Erkek 3D karakterler, metro yolcuları, vatman ve yoldaş köpek modeli
    │   ├── activityDiorama.js  # 4 tam 360° günlük hayat ortamını koordine eden sahne yöneticisi
    │   ├── diveTransition.js   # Sıfır-takılmalı küresel kamera yayı + GPU örtülü beynin içine dalış geçişi
    │   └── dioramas/
    │       ├── dioramaMaterials.js # Prosedürel ahşap, kumaş, asfalt, M2 hat haritası, BUders YouTube ekranı & kitap sırtları
    │       ├── metroScene.js       # 5 vagonlu İstanbul M2 (Yenikapı–Hacıosman · Sonraki Durak: Atatürk Oto Sanayi), baş/kuyruk vatman kabinleri ve 5×22m hareketli şehir blokları
    │       ├── homeStudyScene.js   # 360° bahçeli ev içi çalışma odası, canlı sistem saatli duvar/masa saatleri, BUders Türev laptobu, Yazılım/Matematik kitaplığı
    │       ├── scenicWalkScene.js  # Bolu Gölcük Tabiat Parkı: zümrüt göl, ikonik ahşap Göl Evi, ~68m kıyı yürüyüş yolu, kuğular, yoldaş köpek & geniş açılı takip kamerası
    │       └── homeReelsScene.js   # 360° dolu akşam şehri mahallesi, ferah salon (karşı TV ünitesi, kitaplık, canlı Reels ekranı) & 4-4-6 toparlanma rehberi
    ├── audio/
    │   └── soundEngine.js      # Web Audio API ile sentezlenen 72 BPM müzik + gerçek zamanlı FFT ritim analizi
    └── ui/
        ├── themeManager.js     # Açık / Koyu tema yönetimi ve localStorage kaydı
        ├── uiController.js     # 3 ana mod akışı, Kız/Erkek geçişi, beyne dalış ve 4-4-6 nefes egzersizi
        └── tooltip.js          # 3D beyin üzerinde imleç takip eden anatomik bilgi etiketi
```

## Öne Çıkan Özellikler ve Optimizasyonlar

- **3 Ana Etkileşimli Mod:** *Beyin Nedir?* (4 adım), *Günlük Hayat* (4 tam 360° ortam + Kız/Erkek seçimi + beynin içine dalış) ve *Lobları Keşfet* (7 anatomik bölgeye tıklayarak inceleme).
- **Tek-Yüzey Derinlik Ön-Geçişli (`depth pre-pass`) Mavimsi Cam İç Yapı (X-Ray):** 196K üçgenli kıvrımlarda arka katman çakışması olmadan berrak cam korteks ve içeride parlayan 3D Limbik Sistem.
- **Aktiviteye Özgü Bilimsel Beyin Etkileri:** Müzikte iki taraflı Temporal buz-mavisi akustik dalgalar, Derste Oksipital→Prefrontal odaklı akış, Yürüyüşte sakinleştirici zümrüt-nane dalgalar, Reels'ta aşırı dopamin uyarımı ve Frontal lob yorgunluğu.
- **Intel UHD Graphics 630 ve Tüm Bilgisayarlar İçin Akıcılık:** Sabit ortak nokta ışık mimarisi (`0` shader yeniden derleme), açılışta shader ön-ısıtma (`prewarmShaders`), `InstancedMesh` orman/yol optimizasyonu, otomatik dahili GPU tespiti (`perf-lite`) ve canlı FPS izleme.
- **Canlı Web Audio Ritim & 4-4-6 Nefes Rehberi:** Harici MP3 dosyası gerektirmeden tarayıcıda üretilen 72 BPM müzikle beyinde canlı ritim tepkisi ve Reels yorgunluğu sonrası etkileşimli 4-4-6 nefesle zihin sıfırlama deneyimi.

## 3D Model Kaynağı ve Lisans

* **Dış Beyin ve İç Limbik Sistem (`assets/models/brain.glb`, `assets/models/limbic.glb`):** **FreeSurfer / OpenNeuro** açık bilimsel insan MRI taramasından elde edilip yüksek çözünürlüklü 3D korteks pial yüzeyi, 3D folia kabartmalı Beyincik, heykelsi Beyin Sapı ve köşe bazlı sulkus derinliği (Ambient Occlusion) ile optimize edilmiştir.
=======
# norona-
Norona Brain Mechanism Project
>>>>>>> 026ff2cdb267bf1e5c6efe64c8451b2324311ff8
