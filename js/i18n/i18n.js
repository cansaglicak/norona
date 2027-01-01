/**
 * i18n.js
 * ------------------------------------------------------------
 * Türkçe (tr) ve İngilizce (en) arayüz çeviri motoru.
 * Dil tercihini localStorage'da saklar, statik HTML öğelerini
 * ve abone olan tüm UI modüllerini anlık günceller.
 */

const STORAGE_KEY = 'norona_lang_v1';

const UI_STRINGS = {
  tr: {
    docTitle: 'NÖRONA — İnsan Beyni Etkileşimli Atlası',
    docDescription:
      'İnsan beyninin çalışma mekanizmasını, loblarını ve günlük hayattaki etkileşimlerini Three.js ile keşfet.',
    brandSub: 'İnsan Beyni Atlası',
    canvasAria: 'Etkileşimli 3 boyutlu insan beyni modeli',
    navAria: 'Uygulama bölümleri',
    navIntro: 'Beyin Nedir?',
    navScenarios: 'Günlük Hayat',
    navExplore: 'Lobları Keşfet',
    langSwitchAria: 'Dil seçimi',

    themeToLightAria: 'Açık atlas temasına geç',
    themeToDarkAria: 'Koyu müze temasına geç',
    themeLightLabel: 'Açık Tema',
    themeDarkLabel: 'Koyu Tema',

    panelAria: 'Bilgi paneli',
    panelHandle: 'Bilgi Paneli',
    diveFloatingCta: 'Beynin İçine Gir →',

    hudXray: 'İç Yapı',
    hudXrayTitle: 'İç limbik sistemi görmek için dış korteksi şeffaflaştır',
    hudRotate: 'Döndür',
    hudRotateTitle: 'Otomatik döndürmeyi aç veya kapat',
    hudReset: 'Sıfırla',
    hudResetTitle: 'Kamera açısını başlangıca al',
    hudSoundOn: 'Ses Açık',
    hudSoundMuted: 'Sessiz',
    hudSoundTitle: 'Sesi aç veya kapat',
    hudSoundUnmuteAria: 'Sesi aç',
    hudSoundMuteAria: 'Sesi kapat',

    hintBrain: 'Sürükleyerek döndür · Tekerlekle yakınlaş · Herhangi bir loba tıkla',
    hintDiorama: 'Sürükleyerek ortamı incele · Karakterin başına tıkla veya "Beynin İçine Gir"e bas',
    hintDioramaStudy: 'Tekerlekle çok yakından incele · Sağ tıkla kaydır · Laptop veya kitaplığa tıkla',
    hintInBrain: 'Beynin içindesin · Sürükleyerek incele · Aşamalarla etkiyi takip et',

    loaderPreparing: 'Sahne hazırlanıyor...',
    loaderLoadingModel: 'Anatomik 3D model yükleniyor...',
    loaderGeometry: 'Korteks geometrisi hazırlanıyor ({pct}%)',
    loaderOptimizing: 'Grafik motoru optimize ediliyor...',
    loaderError:
      'Model yüklenemedi. Lütfen projeyi yerel sunucuyla (baslat.bat veya Live Server) açın.',

    tooltipDiveTitle: 'Beynin İçine Gir',
    tooltipDiveSub: 'Tıklayıp anlık etkiyi izle',
    tooltipLaptopTitle: 'Laptop Ekranı',
    tooltipLaptopSub: 'Tıklayıp ders ekranına yakınlaş',
    tooltipBookshelfTitle: 'Yazılım & Matematik Kitaplığı',
    tooltipBookshelfSub: 'Tıklayıp kitap isimlerine yakınlaş',

    studyFocusLabel: 'Detay Yakınlaştırma',
    studyFocusOverview: 'Genel',
    studyFocusLaptop: 'Laptop',
    studyFocusBookshelf: 'Kitaplık',

    // Intro
    introStepAria: 'Adım {num}: {title}',
    introBack: 'Geri',
    introSeeLobes: 'Lobları Gör',
    introNext: 'Devam Et →',
    introGoScenarios: 'Günlük Hayat Senaryoları →',

    // Scenarios
    scenariosNavAria: 'Günlük hayat aktiviteleri',
    genderAria: 'Karakter seçimi',
    genderFemale: 'Kız',
    genderMale: 'Erkek',
    audioLabel: 'Canlı Web Audio · 72 BPM',
    audioSub: 'Metroda müzik ritmi hem karaktere hem beyne yansır',
    audioStart: 'Müziği Başlat',
    audioPause: 'Duraklat',
    audioMute: 'Sessize Al',
    audioUnmute: 'Sesi Aç',
    diveInBtn: 'Beynin İçine Gir ve Etkiyi İzle →',
    inBrainBarTitle: 'Beynin İçindeki Canlı Etki',
    backToActivity: '← Aktiviteye Dön',
    prevStep: '← Önceki Aşama',
    nextStep: 'Sonraki Aşama →',

    // Breathing
    breathReady: 'Hazır',
    breathTitle: 'Zihni Sıfırla (4-4-6 Nefes)',
    breathDesc:
      'Reels yorgunluğundan sonra Prefrontal korteksi nasıl dengeleyeceğini canlı dene.',
    breathStart: 'Zihni Dinlendir',
    breathStop: 'Durdur',
    breathInhale: 'Nefes Al',
    breathHold: 'Tut',
    breathExhale: 'Yavaşça Ver',
    breathSecUnit: 'sn',

    // Explore
    exploreHint: 'Modeli çevir veya doğrudan bir loba tıkla',
    exploreRegionsAria: 'Beyin bölgeleri',
    exploreFunctionsHeading: 'Temel Görevleri',
    exploreDailySignHeading: 'Günlük Hayatta Nasıl Fark Edersin?',
    exploreTipHeading: 'Bu Bölgeyi Nasıl Desteklersin?'
  },

  en: {
    docTitle: 'NÖRONA — Interactive Human Brain Atlas',
    docDescription:
      'Explore how the human brain works, its lobes, and everyday neural pathways interactively in 3D with Three.js.',
    brandSub: 'Human Brain Atlas',
    canvasAria: 'Interactive 3D human brain model',
    navAria: 'Application sections',
    navIntro: 'What Is the Brain?',
    navScenarios: 'Daily Life',
    navExplore: 'Explore Lobes',
    langSwitchAria: 'Language selector',

    themeToLightAria: 'Switch to light atlas theme',
    themeToDarkAria: 'Switch to dark museum theme',
    themeLightLabel: 'Light Theme',
    themeDarkLabel: 'Dark Theme',

    panelAria: 'Information panel',
    panelHandle: 'Info Panel',
    diveFloatingCta: 'Enter the Brain →',

    hudXray: 'Inner View',
    hudXrayTitle: 'Make the outer cortex translucent to inspect the inner limbic system',
    hudRotate: 'Rotate',
    hudRotateTitle: 'Toggle automatic rotation',
    hudReset: 'Reset',
    hudResetTitle: 'Reset camera view',
    hudSoundOn: 'Sound On',
    hudSoundMuted: 'Muted',
    hudSoundTitle: 'Toggle sound',
    hudSoundUnmuteAria: 'Unmute sound',
    hudSoundMuteAria: 'Mute sound',

    hintBrain: 'Drag to orbit · Scroll to zoom · Click any lobe',
    hintDiorama: 'Drag to inspect the scene · Click the character’s head or press "Enter the Brain"',
    hintDioramaStudy: 'Scroll to zoom closely · Right-drag to pan · Click laptop or bookshelf',
    hintInBrain: 'Inside the brain · Drag to inspect · Follow each stage',

    loaderPreparing: 'Preparing scene...',
    loaderLoadingModel: 'Loading anatomical 3D model...',
    loaderGeometry: 'Preparing cortex geometry ({pct}%)',
    loaderOptimizing: 'Optimizing graphics engine...',
    loaderError:
      'Could not load the 3D model. Please open the project via a local server (baslat.bat or Live Server).',

    tooltipDiveTitle: 'Enter the Brain',
    tooltipDiveSub: 'Click to watch the live neural effect',
    tooltipLaptopTitle: 'Laptop Screen',
    tooltipLaptopSub: 'Click to zoom into the lecture',
    tooltipBookshelfTitle: 'Software & Math Bookshelf',
    tooltipBookshelfSub: 'Click to zoom into book titles',

    studyFocusLabel: 'Inspect Details',
    studyFocusOverview: 'Room',
    studyFocusLaptop: 'Laptop',
    studyFocusBookshelf: 'Bookshelf',

    // Intro
    introStepAria: 'Step {num}: {title}',
    introBack: 'Back',
    introSeeLobes: 'View Lobes',
    introNext: 'Continue →',
    introGoScenarios: 'Daily Life Scenarios →',

    // Scenarios
    scenariosNavAria: 'Daily life activities',
    genderAria: 'Character selector',
    genderFemale: 'Female',
    genderMale: 'Male',
    audioLabel: 'Live Web Audio · 72 BPM',
    audioSub: 'The subway beat drives both the character and neural waves',
    audioStart: 'Play Music',
    audioPause: 'Pause',
    audioMute: 'Mute',
    audioUnmute: 'Unmute',
    diveInBtn: 'Enter the Brain & Watch →',
    inBrainBarTitle: 'Live Neural Activity Inside',
    backToActivity: '← Back to Activity',
    prevStep: '← Previous Stage',
    nextStep: 'Next Stage →',

    // Breathing
    breathReady: 'Ready',
    breathTitle: 'Reset Your Mind (4-4-6 Breathing)',
    breathDesc:
      'Try this live breathing guide to rebalance the Prefrontal cortex after Reels fatigue.',
    breathStart: 'Calm Mind',
    breathStop: 'Stop',
    breathInhale: 'Inhale',
    breathHold: 'Hold',
    breathExhale: 'Exhale Slowly',
    breathSecUnit: 's',

    // Explore
    exploreHint: 'Orbit the model or click directly on any lobe',
    exploreRegionsAria: 'Brain regions',
    exploreFunctionsHeading: 'Core Functions',
    exploreDailySignHeading: 'How You Notice It in Daily Life',
    exploreTipHeading: 'How to Support This Region'
  }
};

class I18nManager {
  constructor() {
    this.lang = this._loadInitialLang();
    this._listeners = new Set();
  }

  _loadInitialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'tr' || saved === 'en') return saved;
    } catch {
      // ignore storage restrictions
    }
    return 'tr';
  }

  getLang() {
    return this.lang;
  }

  setLang(nextLang) {
    if (nextLang !== 'tr' && nextLang !== 'en') return;
    if (this.lang === nextLang) return;
    this.lang = nextLang;
    try {
      localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // ignore
    }
    this.applyStaticDOM();
    this._listeners.forEach((cb) => cb(nextLang));
  }

  onChange(cb) {
    this._listeners.add(cb);
    return () => this._listeners.delete(cb);
  }

  t(key, params = null) {
    const dict = UI_STRINGS[this.lang] || UI_STRINGS.tr;
    let str = dict[key] ?? UI_STRINGS.tr[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  applyStaticDOM() {
    document.documentElement.lang = this.lang;
    document.title = this.t('docTitle');

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', this.t('docDescription'));

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = this.t(el.dataset.i18n);
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', this.t(el.dataset.i18nTitle));
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', this.t(el.dataset.i18nAria));
    });

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const active = btn.dataset.langBtn === this.lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
}

export const i18n = new I18nManager();
