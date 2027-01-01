/**
 * lobesData.js
 * ------------------------------------------------------------
 * Beynin 7 ana bölgesinin anatomik adları, renk kimliği,
 * görevleri, günlük hayattaki karşılıkları ve kamera odak açıları.
 * Türkçe (tr) ve İngilizce (en) tam destekli.
 */

export const LOBES_DATA = {
  frontal: {
    id: 'frontal',
    name: 'Frontal Lob',
    shortName: 'Frontal Lob',
    latinName: 'Lobus frontalis',
    roleTag: 'Yönetim & Karar Merkezi',
    colorDark: '#E58A5E',
    colorLight: '#C9633B',
    summary:
      'Alnın hemen arkasında yer alan frontal lob, beynin “yönetim kurulu”dur. Plan yapmanı, dikkatini toplamanı, dürtülerini kontrol etmeni ve istemli hareketleri başlatmanı sağlar.',
    functions: [
      'Odaklanma, problem çözme ve stratejik planlama (prefrontal korteks)',
      'İstemli kas hareketlerinin planlanması ve konuşma üretimi (Broca alanı)',
      'Duygusal tepkileri dengeleme ve uzun vadeli kararlar alma'
    ],
    dailySign:
      'Uzun süre ara vermeden çalıştığında veya uykusuz kaldığında karar vermekte zorlanman, dikkatinin çabuk dağılması frontal lob yorgunluğunun en net işaretidir.',
    dailyTip:
      'Günün en zorlu kararlarını ve ders çalışmayı zihnin tazeyken yap; 45–50 dakikada bir ekransız 5–10 dakikalık kısa molalar ver.',
    camera: {
      position: [1.85, 0.65, 2.75],
      target: [0.0, 0.14, 0.2]
    },
    needsTranslucentCortex: false
  },

  parietal: {
    id: 'parietal',
    name: 'Parietal Lob',
    shortName: 'Parietal Lob',
    latinName: 'Lobus parietalis',
    roleTag: 'Dokunma & Mekân Haritası',
    colorDark: '#5FB5A6',
    colorLight: '#338B7D',
    summary:
      'Beynin üst ve arka bölümünde konumlanan parietal lob, vücudundan gelen dokunma, sıcaklık, ağrı ve konum bilgilerini anlık olarak tek bir haritada birleştirir.',
    functions: [
      'Dokunma, basınç, sıcaklık ve beden pozisyonunu algılama',
      'Üç boyutlu mekân algısı, yön bulma ve nesneler arası mesafe tahmini',
      'Sayısal düşünme, okuma sırasında satır takibi ve dikkat yönlendirme'
    ],
    dailySign:
      'Karanlıkta el yordamıyla elektrik düğmesini bulabilmen ya da kahve bardağını dökmeden ağzına götürebilmen parietal lobun kusursuz uzamsal hesabı sayesindedir.',
    dailyTip:
      'Yeni rotalar yürümek, el becerisi gerektiren uğraşlar veya üç boyutlu bulmacalar parietal ağı canlı tutar.',
    camera: {
      position: [2.05, 1.55, -1.55],
      target: [0.0, 0.24, -0.18]
    },
    needsTranslucentCortex: false
  },

  temporal: {
    id: 'temporal',
    name: 'Temporal Lob',
    shortName: 'Temporal Lob',
    latinName: 'Lobus temporalis',
    roleTag: 'İşitme, Müzik & Dil',
    colorDark: '#E9B95F',
    colorLight: '#C58A28',
    summary:
      'Şakakların hemen arkasında, iki yanda bulunan temporal lob; sesleri anlamlı kelimelere ve melodilere dönüştürür, yüzleri tanımana ve anıların kapısını aralamana yardımcı olur.',
    functions: [
      'Ses, konuşma dili (Wernicke alanı) ve müzikal frekans analizi',
      'Yüz, nesne ve tanıdık sesleri hızlıca tanıma',
      'İç kısımdaki hipokampus ile birlikte yeni anıları belleğe aktarma'
    ],
    dailySign:
      'Bir şarkının ilk iki notasından adını hatırlaman ya da kalabalık bir kafede arkadaşının sesini gürültüden ayırt edebilmen temporal lobun marifetidir.',
    dailyTip:
      'Yeni bir dil öğrenmek, enstrüman çalmak veya farklı müzik türlerini dikkatle dinlemek temporal lobun bağlantı zenginliğini artırır.',
    camera: {
      position: [-3.35, 0.1, 0.32],
      target: [-0.04, -0.04, -0.04]
    },
    needsTranslucentCortex: false
  },

  occipital: {
    id: 'occipital',
    name: 'Oksipital Lob',
    shortName: 'Oksipital Lob',
    latinName: 'Lobus occipitalis',
    roleTag: 'Görsel İşleme Stüdyosu',
    colorDark: '#8295E8',
    colorLight: '#4D61B8',
    summary:
      'Beynin en arkasında yer alan oksipital lob, gözlerden gelen ham ışık sinyallerini saniyenin kesirleri içinde renk, derinlik, hareket ve anlamlı görüntülere dönüştürür.',
    functions: [
      'Renk, kontrast, şekil ve kenar algısını çözme (Birincil görsel korteks)',
      'Hareket yönünü ve hızını anlık hesaplama',
      'Okunan harfleri ve sahneleri diğer loblara anlamlandırma için iletme'
    ],
    dailySign:
      'Gece uzun süre parlak telefon ekranına baktığında gözlerinin ve görsel korteksinin yorulması, ayrıca retinanın biyolojik saate “hâlâ gündüz” sinyali göndererek uykuyu geciktirmesi bu yoğun ışık uyarısındandır.',
    dailyTip:
      '20-20-20 kuralını uygula: Her 20 dakikada bir, 20 saniye boyunca uzağa (en az 6 metre) bakarak görsel sistemi dinlendir.',
    camera: {
      position: [1.4, 0.42, -2.95],
      target: [0.0, 0.04, -0.35]
    },
    needsTranslucentCortex: false
  },

  cerebellum: {
    id: 'cerebellum',
    name: 'Serebellum (Beyincik)',
    shortName: 'Serebellum',
    latinName: 'Cerebellum',
    roleTag: 'Denge, Ritim & Hassas Hareket',
    colorDark: '#DE7181',
    colorLight: '#BC4759',
    summary:
      'Arka alt kısımda sıkı katmanlarla yerleşen serebellum, beynin hacminin yalnızca ~%10’unu kaplasa da tüm nöronların yaklaşık %80’ini (~69 milyar nöron) barındırır. Hareketleri akıcı ve ritmik kılar.',
    functions: [
      'Duruş, denge ve ince motor koordinasyon (klavye yazmak, bisiklet sürmek)',
      'Müzikte ritim ve zamanlama hassasiyeti',
      'Tekrarlanan becerilerin otomatikleşmesi (kas hafızası)'
    ],
    dailySign:
      'Bir şarkı çalarken ayağının istemsizce ritim tutması ya da bisiklete yıllar sonra bindiğinde hemen dengeni kurman serebellumun kusursuz zamanlama ağıdır.',
    dailyTip:
      'Denge ve koordinasyon gerektiren egzersizler (yürüyüş, yüzme, masa tenisi, dans) serebellumu güçlendirir.',
    camera: {
      position: [1.85, -0.82, -2.55],
      target: [0.0, -0.34, -0.2]
    },
    needsTranslucentCortex: false
  },

  brainstem: {
    id: 'brainstem',
    name: 'Beyin Sapı',
    shortName: 'Beyin Sapı',
    latinName: 'Truncus encephali',
    roleTag: 'Orta Beyin · Pons · Medulla',
    colorDark: '#C48F69',
    colorLight: '#9A643F',
    summary:
      'Beyni omuriliğe bağlayan bu yapı üç anatomik bölümden oluşur: orta beyin (Mesencephalon), pons (köprü) ve omurilik soğanı (Medulla oblongata). Solunum, kalp ritmi, uyanıklık ve kraniyal sinir yollarını yöneten yaşamsal merkezdir.',
    functions: [
      'Orta beyin (Mesencephalon): Görme-işitme refleksleri (kollikuluslar) ve motor yollar (serebral pedinküller)',
      'Pons: Beyincik ile korteks arasında köprü (serebellar pedinküller), solunum ritmi ve uyku düzeni',
      'Omurilik soğanı (Medulla oblongata): Solunum, kalp hızı, kan basıncı ve koruyucu refleksler (yutkunma, öksürme)'
    ],
    dailySign:
      'Stres altında kalbinin bir anda hızlanması ve nefesinin yüzeyselleşmesi, beyin sapındaki otonom merkezlerin “savaş ya da kaç” komutunu devreye almasındandır.',
    dailyTip:
      'Nefesini bilinçli olarak yavaşlatıp nefes verme süreni uzattığında, beyin sapı üzerinden kalp ritmine doğrudan “güvendesin” sinyali gönderebilirsin.',
    camera: {
      position: [2.55, -0.52, 1.45],
      target: [0.0, -0.52, -0.14]
    },
    needsTranslucentCortex: false
  },

  limbic: {
    id: 'limbic',
    name: 'Limbik Sistem',
    shortName: 'Limbik Sistem',
    latinName: 'Systema limbicum',
    roleTag: 'Duygu, Hafıza & Ödül Çekirdeği',
    colorDark: '#54B4FF',
    colorLight: '#2476CC',
    summary:
      'Beynin tam kalbinde yer alan limbik sistem (amigdala, hipokampus, talamus ve singulat korteks), deneyimlerine duygusal anlam yükler ve önemli anıları uzun süreli belleğe işler.',
    functions: [
      'Amigdala: Duygusal önem, korku/tehdit alarmı ve yoğun heyecan tepkisi',
      'Hipokampus: Kısa süreli deneyimleri kalıcı anılara ve mekân haritasına dönüştürme',
      'Ödül beklentisi ve motivasyon devreleri (Dopamin sinyali ve öğrenme)'
    ],
    dailySign:
      'Eski bir koku ya da melodi duyduğunda yıllar öncesindeki bir anın bir anda tüm duygusuyla canlanması, limbik sistemin bu duyusal ipuçlarını duygu ve hafızayla güçlü biçimde bağlamasıdır.',
    dailyTip:
      'Kaliteli uyku hipokampusun gün içi anıları sağlamlaştırması için şarttır; düzenli hareket ise amigdalanın stres hassasiyetini dengeler.',
    camera: {
      position: [2.25, 0.42, 1.9],
      target: [0.0, 0.06, 0.0]
    },
    needsTranslucentCortex: true
  }
};

const LOBES_EN_TEXT = {
  frontal: {
    name: 'Frontal Lobe',
    shortName: 'Frontal Lobe',
    roleTag: 'Executive & Decision Center',
    summary:
      'Positioned right behind your forehead, the frontal lobe is the brain’s “executive board.” It enables planning, sustained focus, impulse control, and voluntary movement.',
    functions: [
      'Focus, problem-solving, and strategic planning (Prefrontal Cortex)',
      'Voluntary motor planning and speech production (Broca’s area)',
      'Balancing emotional impulses and making long-term decisions'
    ],
    dailySign:
      'When you work too long without a break or lose sleep, struggling to decide or getting easily distracted is the clearest sign of frontal lobe fatigue.',
    dailyTip:
      'Tackle your toughest decisions and study sessions when your mind is fresh; take a 5–10 minute screen-free break every 45–50 minutes.'
  },
  parietal: {
    name: 'Parietal Lobe',
    shortName: 'Parietal Lobe',
    roleTag: 'Touch & Spatial Map',
    summary:
      'Located near the upper-back crown of the brain, the parietal lobe merges touch, temperature, pain, and body position into a single live map of your body in space.',
    functions: [
      'Processing touch, pressure, temperature, and body posture',
      '3D spatial awareness, navigation, and distance estimation',
      'Numerical reasoning, tracking lines while reading, and shifting attention'
    ],
    dailySign:
      'Finding a light switch in the dark by feel or lifting a coffee mug smoothly without spilling relies on the parietal lobe’s precise spatial calculations.',
    dailyTip:
      'Walking unfamiliar routes, hands-on crafts, or 3D spatial puzzles keep your parietal network sharp.'
  },
  temporal: {
    name: 'Temporal Lobe',
    shortName: 'Temporal Lobe',
    roleTag: 'Hearing, Music & Language',
    summary:
      'Resting behind your temples on both sides, the temporal lobe transforms sound waves into meaningful speech and melodies, helps recognize faces, and unlocks memories.',
    functions: [
      'Analyzing sound, spoken language (Wernicke’s area), and musical pitch',
      'Rapidly recognizing familiar faces, objects, and voices',
      'Working with the inner hippocampus to encode new memories'
    ],
    dailySign:
      'Recognizing a song from its first two notes or picking out a friend’s voice in a noisy café is the temporal lobe in action.',
    dailyTip:
      'Learning a new language, playing an instrument, or actively listening to diverse music enriches temporal lobe connections.'
  },
  occipital: {
    name: 'Occipital Lobe',
    shortName: 'Occipital Lobe',
    roleTag: 'Visual Processing Studio',
    summary:
      'Situated at the very back of the brain, the occipital lobe turns raw light signals from your eyes into color, depth, motion, and recognizable scenes within fractions of a second.',
    functions: [
      'Decoding color, contrast, shape, and edges (Primary visual cortex)',
      'Calculating motion direction and speed in real time',
      'Forwarding letters and scenes to other lobes for deeper meaning'
    ],
    dailySign:
      'Staring at a bright phone screen late at night strains your eyes and visual cortex, while signaling your biological clock that it is still daytime and delaying sleep.',
    dailyTip:
      'Follow the 20-20-20 rule: every 20 minutes, look at least 6 meters (20 feet) away for 20 seconds to rest your visual system.'
  },
  cerebellum: {
    name: 'Cerebellum',
    shortName: 'Cerebellum',
    roleTag: 'Balance, Rhythm & Precision',
    summary:
      'Tucked tightly beneath the rear cortex, the cerebellum makes up only ~10% of the brain’s volume yet holds roughly 80% of all its neurons (~69 billion), keeping movement smooth and rhythmic.',
    functions: [
      'Posture, balance, and fine motor coordination (typing, cycling)',
      'Musical rhythm and millisecond-level timing accuracy',
      'Automating practiced skills into smooth muscle memory'
    ],
    dailySign:
      'Your foot tapping involuntarily to a beat — or regaining balance on a bicycle years later — comes from the cerebellum’s timing network.',
    dailyTip:
      'Coordination-rich activities like brisk walking, swimming, table tennis, or dancing keep the cerebellum resilient.'
  },
  brainstem: {
    name: 'Brainstem',
    shortName: 'Brainstem',
    roleTag: 'Midbrain · Pons · Medulla',
    summary:
      'Connecting the cerebrum and cerebellum to the spinal cord, the brainstem comprises three anatomical divisions: Midbrain (Mesencephalon), Pons, and Medulla oblongata — governing vital autonomic rhythms and cranial pathways.',
    functions: [
      'Midbrain (Mesencephalon): Visual/auditory orienting reflexes (colliculi) and descending cerebral peduncles',
      'Pons: Bridge linking cerebral cortex and cerebellum (middle cerebellar peduncles) plus respiratory & sleep timing',
      'Medulla oblongata: Autonomic control of breathing, heart rate, blood pressure, and protective reflexes'
    ],
    dailySign:
      'A sudden racing heart and shallow breathing under stress happen when autonomic brainstem centers trigger the “fight or flight” response.',
    dailyTip:
      'Deliberately slowing your breath and extending your exhale sends a direct “you are safe” signal through the brainstem to calm your heart rate.'
  },
  limbic: {
    name: 'Limbic System',
    shortName: 'Limbic System',
    roleTag: 'Emotion, Memory & Reward Core',
    summary:
      'Nestled deep at the brain’s core, the limbic system (Amygdala, Hippocampus, Thalamus, and Cingulate cortex) attaches emotional weight to experiences and stores key memories long-term.',
    functions: [
      'Amygdala: Emotional salience, threat detection, and excitement',
      'Hippocampus: Converting short-term experiences into lasting memories and spatial maps',
      'Reward anticipation and motivation circuits (Dopamine signaling and learning)'
    ],
    dailySign:
      'A familiar scent or melody instantly bringing back a vivid memory from years ago happens because the limbic system strongly links sensory cues with emotion and memory.',
    dailyTip:
      'Quality sleep is essential for the hippocampus to consolidate daily memories, while regular movement steadies the amygdala’s stress sensitivity.'
  }
};

export const LOBES_DATA_EN = Object.fromEntries(
  Object.entries(LOBES_DATA).map(([id, base]) => [id, { ...base, ...LOBES_EN_TEXT[id] }])
);

export function getLobesData(lang = 'tr') {
  return lang === 'en' ? LOBES_DATA_EN : LOBES_DATA;
}

export const LOBES_ORDER = [
  'frontal',
  'parietal',
  'temporal',
  'occipital',
  'cerebellum',
  'brainstem',
  'limbic'
];
