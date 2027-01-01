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
    navGrowth: 'Bilişsel Gelişim',
    navExplore: 'Lobları Keşfet',
    langSwitchAria: 'Dil seçimi',
    mobileMenuOpenAria: 'Menüyü aç',
    mobileMenuCloseAria: 'Menüyü kapat',
    mobileMenuSections: 'Bölümler',
    mobileMenuPrefs: 'Tercihler',
    mobilePrefLang: 'Dil',
    mobilePrefTheme: 'Tema',
    mobilePrefQuality: 'Grafik',
    themeDarkShort: 'Koyu',
    themeLightShort: 'Açık',
    evidenceStrong: 'Güçlü Bilimsel Destek',
    evidenceMixed: 'Sınırlı / Karma Kanıt',
    referencesTitle: 'Akademik Kaynaklar & Kanıt Düzeyi',
    referencesSummary: 'Bilimsel Kaynakları Gör ({count})',
    studyHotspotsLabel: 'Oda İnceleme Noktaları',
    studyHotspotOverview: 'Genel Bakış',
    studyHotspotLaptop: 'Laptop',
    studyHotspotBookshelf: 'Kitaplık',
    studyHotspotCorkboard: 'Pano',

    themeToLightAria: 'Açık atlas temasına geç',
    themeToDarkAria: 'Koyu müze temasına geç',
    themeLightLabel: 'Açık Tema',
    themeDarkLabel: 'Koyu Tema',

    qualityLow: 'Düşük',
    qualityMedium: 'Orta',
    qualityHigh: 'Yüksek',
    qualityBtnTitle: 'Grafik kalitesi: {level} · Değiştirmek için tıkla (Shift+Tıkla / F9: FPS Paneli)',
    qualityBtnAria: 'Grafik kalitesini değiştir, şu an {level}',

    panelAria: 'Bilgi paneli',
    panelHandle: 'Bilgi Paneli',
    panelSlideDown: 'Aşağı İndir',
    panelSlideUp: 'Paneli Aç',
    panelDetailsUp: 'Detayları Aç',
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
    hintDioramaStudy: 'Sürükleyerek odayı incele · Laptop, kitaplık veya panonun üstüne gelip tıkla',
    hintDioramaReading: 'Sürükleyerek okuma odasını incele · Karakterin başına veya "Beynin İçine Gir"e tıkla',
    hintDioramaReels: 'Sürükleyerek 1+0 daireyi incele · "Ara Ver" ile balkona çık · Başa tıklayıp beyne dal',
    hintDioramaReelsBreak: 'Balkonda etrafa özgürce bak · Başa tıkla veya "Beynin İçine Gir" ile toparlanmayı izle',
    hintInBrain: 'Beynin içindesin · Sürükleyerek incele · Aşamalarla etkiyi takip et',

    loaderPreparing: 'Sahne hazırlanıyor...',
    loaderLoadingModel: 'Anatomik 3D model yükleniyor...',
    loaderGeometry: 'Korteks geometrisi hazırlanıyor ({pct}%)',
    loaderOptimizing: 'Grafik motoru optimize ediliyor...',
    loaderError:
      'Model yüklenemedi. Lütfen projeyi yerel sunucuyla (baslat.bat veya Live Server) açın.',

    // Welcome Modal
    welcomeTitle: 'Hoş Geldin',
    welcomeSubtitle: 'Başlamadan önce dilini ve gözüne en rahat gelen temayı seçebilirsin.',
    welcomeLangLabel: 'Dil Seçimi · Language',
    welcomeThemeLabel: 'Görünüm Teması',
    welcomeThemeAria: 'Tema seçimi',
    welcomeDarkDesc: 'Derin gece laciverti',
    welcomeLightDesc: 'Yumuşak sıcak taş tonu',
    welcomeStartBtn: 'Keşfetmeye Başla →',

    tooltipDiveTitle: 'Beynin İçine Gir',
    tooltipDiveSub: 'Tıklayıp anlık etkiyi izle',
    tooltipLaptopTitle: 'Laptopa Bak',
    tooltipLaptopSub: 'Tıklayıp ders ekranına yakınlaş',
    tooltipBookshelfTitle: 'Kitaplığa Bak',
    tooltipBookshelfSub: 'Tıklayıp kitapları incele',
    tooltipCorkboardTitle: 'Panoya Bak',
    tooltipCorkboardSub: 'Fizik, matematik ve beyin notlarını oku',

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
    audioLabel: 'Sakin Ambiyans · 72 BPM',
    audioSub: 'Canlı Web Audio ritmi işitsel korteks, dikkat ve hareketle senkronize akar',
    audioStart: 'Müziği Başlat',
    audioPause: 'Duraklat',
    audioMute: 'Sessize Al',
    audioUnmute: 'Sesi Aç',
    diveInBtn: 'Beynin İçine Gir ve Etkiyi İzle →',
    inBrainBarTitle: 'Beynin İçindeki Canlı Etki',
    inBrainBreakBarTitle: 'Balkon Molasında Beyin Toparlanması',
    backToActivity: '← Aktiviteye Dön',
    prevStep: '← Önceki Aşama',
    nextStep: 'Sonraki Aşama →',

    // Reels Break (Balkona Çık)
    reelsBreakBtn: 'Ara Ver · Balkona Çık',
    reelsBreakFloatingBtn: 'Ara Ver',
    reelsResumeBtn: 'Reels’e Dön',
    reelsBreakBrainBtn: 'Ara Ver (Balkon Molası) Etkisini Gör',
    reelsBackToScrollBrainBtn: 'Reels Yorgunluğu Etkisine Dön',

    // Quick Brain Note
    quickNoteAria: 'Anlık beyin bilgi notu',
    quickNoteReopen: 'Bilgi Notu',
    quickNoteCloseAria: 'Bilgi notunu gizle',
    quickNotePrevAria: 'Önceki aşama',
    quickNoteNextAria: 'Sonraki aşama',
    quickNoteBreathingLabel: 'Nefesle Dengeleme',
    quickNoteBreathingText:
      '4-4-6 nefes ritmi <strong>beyin sapı</strong> üzerinden nabzı yavaşlatır; <strong>frontal lob</strong> sakinleşip kontrolü geri alır.',

    // Breathing
    breathReady: 'Hazır',
    breathTitle: 'Zihni Sıfırla (4-4-6 Nefes)',
    breathDesc:
      'Reels yorgunluğundan sonra prefrontal korteksi nasıl dengeleyeceğini canlı dene.',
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
    exploreTipHeading: 'Bu Bölgeyi Nasıl Desteklersin?',

    // Brain Growth (Neuroplasticity)
    growthEyebrow: 'Nöroplastisite & Bilişsel Gelişim',
    growthNavAria: 'Beyin geliştirici aktiviteler',
    growthEffectsHeading: 'Beyinde Ne Değişir? (Bilimsel Etkiler)',
    growthRegionsHeading: 'Birlikte Çalışan Beyin Bölgeleri',
    growthTipHeading: 'Bilimsel Uygulama Önerisi',
    hintGrowth: 'Nöroplastisite · Beynin içindesin · Lobları ve bağlantıları incele',
    hintGrowthDiorama: 'Sürükleyerek sahneyi incele · Karakterin başına veya "Beynin İçine Gir"e tıkla',
    inBrainGrowthBarTitle: 'Nöroplastisite · Beyindeki Canlı Etki',

    // Beethoven Moonlight Sonata Piano Card
    pianoLabel: 'Beethoven · Moonlight Sonata',
    pianoSub: 'Tuşlarla canlı senkron · Başka bölümden dönünce kaldığı yerden devam eder',
    pianoPlay: 'Çal',
    pianoPause: 'Duraklat',
    pianoMeasure: 'Ölçü {cur}/{total}'
  },

  en: {
    docTitle: 'NÖRONA — Interactive Human Brain Atlas',
    docDescription:
      'Explore how the human brain works, its lobes, and everyday neural pathways interactively in 3D with Three.js.',
    brandSub: 'Human Brain Atlas',
    canvasAria: 'Interactive 3D human brain model',
    navAria: 'Application sections',
    navIntro: 'Brain Overview',
    navScenarios: 'Daily Life',
    navGrowth: 'Cognitive Growth',
    navExplore: 'Explore Lobes',
    langSwitchAria: 'Language selector',
    mobileMenuOpenAria: 'Open navigation menu',
    mobileMenuCloseAria: 'Close navigation menu',
    mobileMenuSections: 'Sections',
    mobileMenuPrefs: 'Preferences',
    mobilePrefLang: 'Language',
    mobilePrefTheme: 'Theme',
    mobilePrefQuality: 'Graphics',
    themeDarkShort: 'Dark',
    themeLightShort: 'Light',
    evidenceStrong: 'Strong Scientific Support',
    evidenceMixed: 'Limited / Mixed Evidence',
    referencesTitle: 'Academic References & Evidence Level',
    referencesSummary: 'View Scientific Sources ({count})',
    studyHotspotsLabel: 'Room Inspection Points',
    studyHotspotOverview: 'Overview',
    studyHotspotLaptop: 'Laptop',
    studyHotspotBookshelf: 'Bookshelf',
    studyHotspotCorkboard: 'Pinboard',

    themeToLightAria: 'Switch to light atlas theme',
    themeToDarkAria: 'Switch to dark museum theme',
    themeLightLabel: 'Light Theme',
    themeDarkLabel: 'Dark Theme',

    qualityLow: 'Low',
    qualityMedium: 'Med',
    qualityHigh: 'High',
    qualityBtnTitle: 'Graphics quality: {level} · Click to switch (Shift+Click / F9: FPS HUD)',
    qualityBtnAria: 'Switch graphics quality, currently {level}',

    panelAria: 'Information panel',
    panelHandle: 'Info Panel',
    panelSlideDown: 'Slide Down',
    panelSlideUp: 'Open Panel',
    panelDetailsUp: 'View Details',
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
    hintDioramaStudy: 'Drag to explore the room · Hover and click laptop, bookshelf, or pinboard',
    hintDioramaReading: 'Drag to inspect the reading room · Click the character’s head or "Enter the Brain"',
    hintDioramaReels: 'Drag to inspect the 1+0 studio · Press "Take a Break" to step onto the balcony · Click head to dive in',
    hintDioramaReelsBreak: 'Drag to look around from the balcony · Click head or "Enter the Brain" to watch recovery',
    hintInBrain: 'Inside the brain · Drag to inspect · Follow each stage',

    loaderPreparing: 'Preparing scene...',
    loaderLoadingModel: 'Loading anatomical 3D model...',
    loaderGeometry: 'Preparing cortex geometry ({pct}%)',
    loaderOptimizing: 'Optimizing graphics engine...',
    loaderError:
      'Could not load the 3D model. Please open the project via a local server (baslat.bat or Live Server).',

    // Welcome Modal
    welcomeTitle: 'Welcome',
    welcomeSubtitle: 'Choose your preferred language and theme before you start exploring.',
    welcomeLangLabel: 'Language · Dil Seçimi',
    welcomeThemeLabel: 'Appearance Theme',
    welcomeThemeAria: 'Theme selector',
    welcomeDarkDesc: 'Deep midnight navy',
    welcomeLightDesc: 'Soft warm stone',
    welcomeStartBtn: 'Start Exploring →',

    tooltipDiveTitle: 'Enter the Brain',
    tooltipDiveSub: 'Click to watch the live neural effect',
    tooltipLaptopTitle: 'Look at Laptop',
    tooltipLaptopSub: 'Click to zoom into the lecture',
    tooltipBookshelfTitle: 'Look at Bookshelf',
    tooltipBookshelfSub: 'Click to inspect the books',
    tooltipCorkboardTitle: 'Look at Pinboard',
    tooltipCorkboardSub: 'Read physics, math & brain biology notes',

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
    audioLabel: 'Calm Ambient · 72 BPM',
    audioSub: 'Live Web Audio rhythm syncs with auditory, attention, and movement cues',
    audioStart: 'Play Music',
    audioPause: 'Pause',
    audioMute: 'Mute',
    audioUnmute: 'Unmute',
    diveInBtn: 'Enter the Brain & Watch →',
    inBrainBarTitle: 'Live Neural Activity Inside',
    inBrainBreakBarTitle: 'Brain Recovery During Balcony Break',
    backToActivity: '← Back to Activity',
    prevStep: '← Previous Stage',
    nextStep: 'Next Stage →',

    // Reels Break (Balcony)
    reelsBreakBtn: 'Take a Break · Balcony',
    reelsBreakFloatingBtn: 'Take a Break',
    reelsResumeBtn: 'Back to Reels',
    reelsBreakBrainBtn: 'Watch Balcony Break Brain Effect',
    reelsBackToScrollBrainBtn: 'Back to Reels Fatigue Effect',

    // Quick Brain Note
    quickNoteAria: 'Live brain quick note',
    quickNoteReopen: 'Quick Note',
    quickNoteCloseAria: 'Hide quick note',
    quickNotePrevAria: 'Previous stage',
    quickNoteNextAria: 'Next stage',
    quickNoteBreathingLabel: 'Breathing Reset',
    quickNoteBreathingText:
      'The 4-4-6 breath slows heart rate via the <strong>Brainstem</strong>, helping the <strong>Frontal lobe</strong> calm down and regain control.',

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
    exploreTipHeading: 'How to Support This Region',

    // Brain Growth (Neuroplasticity)
    growthEyebrow: 'Neuroplasticity & Cognitive Growth',
    growthNavAria: 'Brain-building activities',
    growthEffectsHeading: 'What Changes in the Brain? (Scientific Effects)',
    growthRegionsHeading: 'Collaborating Brain Regions',
    growthTipHeading: 'Evidence-Based Practice Tip',
    hintGrowth: 'Neuroplasticity · Inside the brain · Inspect active lobes and pathways',
    hintGrowthDiorama: 'Drag to inspect the scene · Click the character’s head or "Enter the Brain"',
    inBrainGrowthBarTitle: 'Neuroplasticity · Live Brain Effect',

    // Beethoven Moonlight Sonata Piano Card
    pianoLabel: 'Beethoven · Moonlight Sonata',
    pianoSub: 'Synced with live piano keys · Resumes right where you left off',
    pianoPlay: 'Play',
    pianoPause: 'Pause',
    pianoMeasure: 'Bar {cur}/{total}'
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
