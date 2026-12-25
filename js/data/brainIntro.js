/**
 * brainIntro.js
 * ------------------------------------------------------------
 * "Beyin Nedir?" giriş akışının 4 kısa, akıcı ve öğretici adımı.
 * Her adım, 3D sahnede farklı bir kamera açısı ve görsel vurgu tetikler.
 */

export const BRAIN_INTRO_STEPS = [
  {
    id: 'orchestra',
    stepLabel: '01 / 04',
    eyebrow: 'Biyolojik Mühendislik Harikası',
    title: '1,4 Kilogramlık Sessiz Orkestra',
    body:
      'İnsan beyni vücut ağırlığının yalnızca %2’sini oluşturur; ancak aldığın oksijenin ve günlük enerjinin yaklaşık %20’sini tek başına tüketir. Sen nefes alırken, yürürken ya da bir şarkı mırıldanırken arka planda durmaksızın çalışan bir kontrol merkezidir.',
    statValue: '%20',
    statLabel: 'Günlük enerji tüketim payı (yaklaşık 20 Watt — küçük bir ampul kadar)',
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
    statLabel: 'Birbiriyle trilyonlarca sinaps üzerinden haberleşen nöron sayısı',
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
      'Beynin dış yüzeyindeki kıvrımlar (girüs ve sulkuslar), çok geniş bir işlem yüzeyini kafatasının içine sığdırmak için evrimleşmiştir. Her lob farklı bir alanda uzmanlaşır: ön kısım karar verir, yanlar duyar, arka kısım görür, tepe dokunmayı işler.',
    statValue: '4 + 3',
    statLabel: '4 ana korteks lobu + Beyincik, Beyin Sapı ve İç Limbik Çekirdek',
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
      'Dış kabuğu şeffaflaştırdığımızda beynin derinliklerindeki Limbik Sistem ortaya çıkar. Amigdala tehlikeyi ve heyecanı tartar, Hipokampus yaşadıklarını uzun süreli anıya dönüştürür. Şimdi günlük hayatta bu bölgelerin birlikte nasıl çalıştığını canlı izle.',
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
];
