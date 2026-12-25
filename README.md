# NÖRONA — İnsan Beyni Etkileşimli Atlası

NÖRONA, insan beyninin ana bölgelerini ve günlük aktiviteler sırasında nasıl çalıştığını 3B olarak keşfetmeye yarayan etkileşimli bir web projesidir. Arayüz Türkçedir; proje HTML, CSS ve JavaScript ile hazırlanmıştır.

## Özellikler

- **Beyin Nedir?** — Beyinle ilgili dört adımlı kısa anlatım.
- **Günlük Hayat** — Müzik dinleme, ders çalışma, yürüyüş ve kısa video izleme senaryoları. Senaryolarda etkinleşen beyin bölgelerini ve sinir sinyallerini inceleyebilirsin.
- **Lobları Keşfet** — Beynin yedi ana bölgesine tıklayarak işlevleri ve günlük hayattaki örnekleri hakkında bilgi alabilirsin.
- **3B kontroller** — Beyni döndür, yakınlaştır, otomatik dönüşü aç veya iç yapıyı görüntüle.
- **Açık ve koyu tema** — Görünüm tercihi tarayıcıda saklanır.
- **Web Audio API** — Müzik senaryosundaki ritim sesi tarayıcıda üretilir; ayrı bir ses dosyası gerekmez.

## Çalıştırma

Proje ES modülleri ve `.glb` 3B modelleri kullandığından `index.html` dosyasını doğrudan açmak yerine yerel bir web sunucusu kullan.

### Windows

1. Proje klasöründe `baslat.bat` dosyasına çift tıkla.
2. Tarayıcıda `http://localhost:8080` adresi açılır.

`baslat.bat` Python gerektirir. Dosya çalışmazsa proje klasöründe terminal açıp şu komutlardan birini çalıştır:

```bash
python -m http.server 8080
```

Windows Python Launcher kuruluysa:

```bash
py -m http.server 8080
```

Ardından tarayıcıdan `http://localhost:8080` adresine git. VS Code kullanıyorsan Live Server eklentisiyle `index.html` dosyasını da çalıştırabilirsin.

## Kullanım

- **Sürükle:** 3B beyni döndür.
- **Fare tekerleği:** Yakınlaştır veya uzaklaştır.
- **Beyin bölgesine tıkla:** Bölgenin açıklamasını aç.
- **Üst menü:** Anlatım, günlük senaryolar ve lob keşfi arasında geçiş yap.
- **Alt kontroller:** İç yapıyı göster, otomatik döndürmeyi aç veya görünümü sıfırla.
- **Tema düğmesi:** Açık ve koyu görünüm arasında geçiş yap.

## Teknolojiler

- HTML5 ve modüler CSS
- Modern JavaScript ES Modules
- Three.js ve GLTFLoader
- Web Audio API
- GLB biçiminde yerel 3B modeller

Three.js kütüphanesi ve eklentileri `vendor/three/` klasöründe bulunduğundan uygulama için paket yöneticisi veya derleme adımı gerekmez. Sayfadaki Google Fonts yazı tipleri internet varsa yüklenir; bağlantı yoksa sistem yazı tiplerine geçilir.

## Proje yapısı

```text
web_final_proje/
├── index.html
├── baslat.bat
├── assets/
│   └── models/          # brain.glb ve limbic.glb
├── css/                 # Tema, sayfa düzeni ve bileşen stilleri
├── js/
│   ├── audio/           # Web Audio ses motoru
│   ├── data/            # Anlatım, lob ve senaryo içerikleri
│   ├── scene/           # Three.js sahnesi ve 3B modeller
│   └── ui/              # Menü ve kullanıcı arayüzü
└── vendor/three/        # Three.js ve eklentileri
```

## GitHub Pages ile yayınlama

1. Depodaki **Settings → Pages** sayfasını aç.
2. **Build and deployment** bölümünde **Deploy from a branch** seç.
3. Dal olarak `main`, klasör olarak `/(root)` seçip kaydet.

Proje derleme adımı gerektirmez. Yayın ayarlarından sonra GitHub Pages bağlantısı aynı sayfada görünür.

## Kaynaklar ve lisans

`vendor/three/` içindeki Three.js dosyaları kendi lisans koşullarına tabidir; dağıtımdaki lisans bildirimini koru. Beyin modellerinin önceki proje notlarında FreeSurfer/OpenNeuro kaynakları anılıyor, ancak bu depoda özgün veri kümesi bağlantısı ve model lisansı belirtilmiyor. Modelleri herkese açık biçimde yeniden dağıtmadan önce özgün kaynak ve kullanım koşullarını doğrula.

Depoda ayrıca bir `LICENSE` dosyası bulunmuyor. Kodun başkaları tarafından hangi koşullarla kullanılabileceğini belirtmek istiyorsan GitHub’a uygun bir lisans dosyası ekle.
