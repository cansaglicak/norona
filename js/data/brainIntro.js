/**
 * brainIntro.js
 * ------------------------------------------------------------
 * "Beyin Nedir?" / "What Is the Brain?" giriş akışının 4 adımı.
 * Türkçe (tr) ve İngilizce (en) içerikleri birlikte barındırır.
 */

const BRAIN_INTRO_BY_LANG = {
  tr: [
    {
      id: 'orchestra',
      stepLabel: '01 / 04',
      eyebrow: 'Biyolojik Mühendislik Harikası',
      title: '1,4 Kilogramlık Sessiz Orkestra',
      body:
        'İnsan beyni vücut ağırlığının yalnızca %2’sini oluşturur; ancak aldığın oksijenin ve günlük enerjinin yaklaşık %20’sini tek başına tüketir. Sen nefes alırken, yürürken ya da bir şarkı mırıldanırken arka planda durmaksızın çalışan bir kontrol merkezidir.',
      statValue: '%20',
      statLabel: 'Günlük enerji tüketim payı (yaklaşık 20 watt — küçük bir ampul kadar)',
      cameraPreset: 'hero',
      highlightRegions: [],
      pulsePaths: [],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'neurons',
      stepLabel: '02 / 04',
      eyebrow: 'Elektrik ve Kimyanın Dili',
      title: '86 Milyar Nöronun Anlık Ağı',
      body:
        'Beynin içindeki yaklaşık 86 milyar sinir hücresi (nöron), trilyonlarca bağlantı noktası (sinaps) üzerinden saniyede yüzlerce kez elektrik ve kimyasal sinyal taşır. Düşünceler, anılar ve hisler işte bu anlık ışık yollarının bir sonucudur.',
      statValue: '86 Milyar',
      statLabel: 'Birbiriyle trilyonlarca sinaps üzerinden haberleşen nöron sayısı (Herculano-Houzel, 2009)',
      references: [
        {
          authors: 'Herculano-Houzel, S.',
          year: 2009,
          title: 'The Human Brain in Numbers: A Linearly Scaled-up Primate Brain',
          journal: 'Frontiers in Human Neuroscience, 3, 31',
          doi: '10.3389/neuro.09.031.2009'
        }
      ],
      cameraPreset: 'threeQuarter',
      highlightRegions: ['frontal', 'temporal', 'parietal', 'occipital'],
      pulsePaths: [
        ['occipital', 'parietal'],
        ['temporal', 'frontal'],
        ['parietal', 'frontal'],
        ['cerebellum', 'frontal']
      ],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'lobes',
      stepLabel: '03 / 04',
      eyebrow: 'Kıvrımların Sırrı',
      title: 'Korteks ve Lobların İş Bölümü',
      body:
        'Beynin dış yüzeyindeki kıvrımlar (girus ve sulkuslar), çok geniş bir işlem yüzeyini kafatasının içine sığdırmak için evrimleşmiştir. Her lob farklı bir alanda uzmanlaşır: ön kısım karar verir, yanlar duyar, arka kısım görür, tepe dokunmayı işler.',
      statValue: '4 + 3',
      statLabel: '4 ana korteks lobu + beyincik, beyin sapı ve iç limbik çekirdek',
      cameraPreset: 'lateralRight',
      highlightRegions: ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'brainstem'],
      pulsePaths: [
        ['frontal', 'parietal'],
        ['parietal', 'occipital'],
        ['temporal', 'cerebellum']
      ],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'innerCore',
      stepLabel: '04 / 04',
      eyebrow: 'Yüzeyin Altındaki Çekirdek',
      title: 'Duyguların ve Hafızanın Kalbi',
      body:
        'Dış kabuğu şeffaflaştırdığımızda beynin derinliklerindeki limbik sistem ortaya çıkar. Amigdala tehlikeyi ve heyecanı tartar, hipokampus yaşadıklarını uzun süreli anıya dönüştürür. Şimdi günlük hayatta bu bölgelerin birlikte nasıl çalıştığını canlı izle.',
      statValue: 'Anlık Ağ',
      statLabel: 'Dış korteks ile iç limbik çekirdek her saniye birlikte karar verir',
      cameraPreset: 'limbicView',
      highlightRegions: ['limbic'],
      pulsePaths: [
        ['limbic', 'frontal'],
        ['temporal', 'limbic'],
        ['limbic', 'brainstem']
      ],
      translucentCortex: true,
      autoRotate: true
    }
  ],

  en: [
    {
      id: 'orchestra',
      stepLabel: '01 / 04',
      eyebrow: 'Marvel of Biological Engineering',
      title: 'A 1.4-Kilogram Silent Orchestra',
      body:
        'The human brain accounts for only about 2% of your body weight, yet it consumes roughly 20% of your daily oxygen and energy. Whether you are breathing, walking, or humming a tune, it operates nonstop as your command center.',
      statValue: '20%',
      statLabel: 'Share of daily energy use (around 20 Watts — like a small light bulb)',
      cameraPreset: 'hero',
      highlightRegions: [],
      pulsePaths: [],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'neurons',
      stepLabel: '02 / 04',
      eyebrow: 'The Language of Electricity & Chemistry',
      title: 'An Instant Network of 86 Billion Neurons',
      body:
        'Roughly 86 billion nerve cells (neurons) exchange electrical and chemical signals hundreds of times per second across trillions of junctions (synapses). Every thought, memory, and emotion emerges from these living pathways.',
      statValue: '86 Billion',
      statLabel: 'Neurons communicating across trillions of synaptic connections (Herculano-Houzel, 2009)',
      references: [
        {
          authors: 'Herculano-Houzel, S.',
          year: 2009,
          title: 'The Human Brain in Numbers: A Linearly Scaled-up Primate Brain',
          journal: 'Frontiers in Human Neuroscience, 3, 31',
          doi: '10.3389/neuro.09.031.2009'
        }
      ],
      cameraPreset: 'threeQuarter',
      highlightRegions: ['frontal', 'temporal', 'parietal', 'occipital'],
      pulsePaths: [
        ['occipital', 'parietal'],
        ['temporal', 'frontal'],
        ['parietal', 'frontal'],
        ['cerebellum', 'frontal']
      ],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'lobes',
      stepLabel: '03 / 04',
      eyebrow: 'The Secret of the Folds',
      title: 'Division of Labor Across the Cortex',
      body:
        'The folds on the brain’s outer surface (gyri and sulci) evolved to pack a vast processing area inside the skull. Each lobe specializes: the front decides, the sides listen, the back sees, and the crown maps touch and space.',
      statValue: '4 + 3',
      statLabel: '4 main cortical lobes + Cerebellum, Brainstem, and Inner Limbic Core',
      cameraPreset: 'lateralRight',
      highlightRegions: ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'brainstem'],
      pulsePaths: [
        ['frontal', 'parietal'],
        ['parietal', 'occipital'],
        ['temporal', 'cerebellum']
      ],
      translucentCortex: false,
      autoRotate: false
    },
    {
      id: 'innerCore',
      stepLabel: '04 / 04',
      eyebrow: 'The Core Beneath the Surface',
      title: 'The Heart of Emotion and Memory',
      body:
        'When we make the outer shell translucent, the deep Limbic System comes into view. The Amygdala weighs threat and excitement, while the Hippocampus turns experiences into lasting memories. Next, watch how these regions collaborate in daily life.',
      statValue: 'Live Net',
      statLabel: 'Outer cortex and inner limbic core make decisions together every second',
      cameraPreset: 'limbicView',
      highlightRegions: ['limbic'],
      pulsePaths: [
        ['limbic', 'frontal'],
        ['temporal', 'limbic'],
        ['limbic', 'brainstem']
      ],
      translucentCortex: true,
      autoRotate: true
    }
  ]
};

export const BRAIN_INTRO_STEPS = BRAIN_INTRO_BY_LANG.tr;

export function getBrainIntroSteps(lang = 'tr') {
  return BRAIN_INTRO_BY_LANG[lang] || BRAIN_INTRO_BY_LANG.tr;
}
