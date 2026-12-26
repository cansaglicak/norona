/**
 * scenariosData.js
 * ------------------------------------------------------------
 * 4 günlük aktivite senaryosu:
 *  1. Müzik Dinlemek / Listening to Music
 *  2. Ders Çalışmak  / Studying
 *  3. Yürüyüş Yapmak / Taking a Walk
 *  4. Reels Kaydırmak / Scrolling Reels
 * Türkçe (tr) ve İngilizce (en) tam destekli.
 */

export const SCENARIOS_DATA = [
  {
    id: 'music',
    shortTitle: 'Müzik Dinlemek',
    defaultGender: 'female',
    badge: 'İşitsel + Duygusal Senkron',
    impactTone: 'positive',
    impactLabel: 'Dengeli & Canlandırıcı Etki',
    title: 'Müzik Dinlerken Beyninde Neler Olur?',
    lead:
      'Müzik, insan beyninde işitme, duygu ve ritim merkezlerini aynı anda uyum içine sokan nadir uyaranlardandır. Aktiviteyi izle, sonra beynin içine dal.',
    activityCaption: 'Kulaklıkla ritme eşlik ederken ses dalgaları anında işitme merkezine ulaşır.',
    hasAudio: true,
    hasBreathingExercise: false,
    accentColor: '#58B4FF',
    pulseMode: 'harmonic',
    dailyTipTitle: 'Günlük Hayat İpucu',
    dailyTip:
      'Ders çalışırken sözsüz ve sabit tempolu müzikler (60–80 BPM) seçmek; Temporal lobun dil merkezini yormadan Limbik sistemde hafif bir motivasyon akışı oluşturur.',
    steps: [
      {
        title: '1. Ses Dalgaları Melodiye Dönüşür',
        region: 'temporal',
        activeRegions: ['temporal'],
        pulsePaths: [['brainstem', 'temporal']],
        translucentCortex: false,
        effectMode: 'harmonic',
        camera: { position: [3.25, 0.14, 0.35], target: [0.0, -0.04, -0.02] },
        text:
          'Kulaktan gelen titreşimler Temporal loba ulaşır. İşitme korteksi saniyenin kesirleri içinde notayı, ritmi ve enstrüman tınılarını ayrıştırır.'
      },
      {
        title: '2. Tüyleri Diken Diken Eden Duygu',
        region: 'limbic',
        activeRegions: ['temporal', 'limbic'],
        pulsePaths: [
          ['temporal', 'limbic'],
          ['limbic', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'harmonic',
        camera: { position: [2.55, 0.36, 1.75], target: [0.0, 0.0, 0.0] },
        text:
          'Melodi derinlerdeki Limbik sisteme akar. Sevdiğin bir nakarat gelirken ödül devresi dopamin salgılar; Hipokampus bu ezgiyi eski anılarınla eşleştirir.'
      },
      {
        title: '3. Ritim ve İstemsiz Hareket Uyumu',
        region: 'cerebellum',
        activeRegions: ['temporal', 'limbic', 'cerebellum', 'frontal'],
        pulsePaths: [
          ['temporal', 'cerebellum'],
          ['cerebellum', 'frontal'],
          ['temporal', 'limbic']
        ],
        translucentCortex: true,
        effectMode: 'harmonic',
        camera: { position: [2.4, -0.35, -2.35], target: [0.0, -0.18, -0.15] },
        text:
          'Serebellum (beyincik) şarkının temposunu milisaniye hassasiyetiyle yakalar ve Frontal motor alanlara iletir; kafanın ve ayağının ritim tutması bu yüzdendir.'
      }
    ]
  },

  {
    id: 'study',
    shortTitle: 'Ders Çalışmak',
    defaultGender: 'male',
    badge: 'Bilişsel Odak & Hafıza',
    impactTone: 'positive',
    impactLabel: 'Yapıcı & Bağlantı Güçlendirici',
    title: 'Ders Çalışırken Bilgi Kalıcı Hafızaya Nasıl Geçer?',
    lead:
      'Masa başında dikkatle okuyup not almak, görsel bilgiyi çalışma belleğinde işleyip yeni sinaptik bağlantılar inşa etme sürecidir.',
    activityCaption: 'Okuma ve not alma sırasında görsel korteks ile ön lob sürekli veri alışverişi yapar.',
    hasAudio: false,
    hasBreathingExercise: false,
    accentColor: '#E58A5E',
    pulseMode: 'focused',
    dailyTipTitle: 'Daha Verimli Öğrenme İpucu',
    dailyTip:
      'Prefrontal korteks 45–50 dakikada yorulur. Kısa bir ekransız mola verip öğrendiğini kendi cümlelerinle özetlemek Hipokampus’un kalıcı kayıt hızını belirgin biçimde artırır.',
    steps: [
      {
        title: '1. Sayfa ve Kavramlar Çözümlenir',
        region: 'occipital',
        activeRegions: ['occipital', 'parietal'],
        pulsePaths: [['occipital', 'parietal']],
        translucentCortex: false,
        effectMode: 'focused',
        camera: { position: [1.8, 0.45, -2.95], target: [0.0, 0.04, -0.25] },
        text:
          'Oksipital lob harfleri, grafikleri ve şemaları yüksek hızda tarar. Parietal lob ise satır takibini ve kavramlar arasındaki yapısal ilişkileri düzenler.'
      },
      {
        title: '2. Prefrontal Korteks Odağı Kilitler',
        region: 'frontal',
        activeRegions: ['frontal', 'parietal'],
        pulsePaths: [
          ['occipital', 'frontal'],
          ['parietal', 'frontal']
        ],
        translucentCortex: false,
        effectMode: 'focused',
        camera: { position: [2.1, 0.58, 2.75], target: [0.0, 0.14, 0.18] },
        text:
          'Frontal lobun ön kısmı (Prefrontal korteks) çeldiricileri bastırır, yeni bilgiyi çalışma belleğinde aktif tutar ve not alırken motor korteksi yönlendirir.'
      },
      {
        title: '3. Hipokampus Yeni Bağlantı Kurar',
        region: 'limbic',
        activeRegions: ['frontal', 'limbic', 'temporal'],
        pulsePaths: [
          ['frontal', 'limbic'],
          ['limbic', 'temporal']
        ],
        translucentCortex: true,
        effectMode: 'focused',
        camera: { position: [2.5, 0.34, 1.8], target: [0.0, 0.02, 0.0] },
        text:
          'Anlam kurduğun bilgiler Limbik sistemdeki Hipokampus tarafından uzun süreli belleğe işaretlenir. Uyku sırasında bu bağlantılar sağlamlaşarak kalıcı öğrenmeye dönüşür.'
      }
    ]
  },

  {
    id: 'walk',
    shortTitle: 'Yürüyüş Yapmak',
    defaultGender: 'female',
    badge: 'Motor Denge & Zihin Yenileme',
    impactTone: 'positive',
    impactLabel: 'Nöro-Yenileyici & Stres Azaltıcı',
    title: 'Açık Havada Yürürken Beyin Nasıl Yenilenir?',
    lead:
      'Ritmik yürüyüş sadece bacak kaslarını değil; denge, mekân haritası, yaratıcılık ve hafıza merkezlerini aynı anda besleyen doğal bir beyin egzersizidir.',
    activityCaption: 'Adım ritmi ve çevresel derinlik algısı beyinde sakin ve oksijenli bir akış başlatır.',
    hasAudio: false,
    hasBreathingExercise: false,
    accentColor: '#5FB5A6',
    pulseMode: 'vital',
    dailyTipTitle: 'Günlük Hayat İpucu',
    dailyTip:
      'Ders veya ekran başında tıkandığında 15–20 dakikalık telefonsuz bir yürüyüş, beyne giden kan akışını ve BDNF büyüme faktörünü artırarak yaratıcı çözüm üretimini hızlandırır.',
    steps: [
      {
        title: '1. Denge ve Akıcı Adım Ritmi',
        region: 'cerebellum',
        activeRegions: ['cerebellum', 'brainstem'],
        pulsePaths: [
          ['brainstem', 'cerebellum'],
          ['cerebellum', 'frontal']
        ],
        translucentCortex: false,
        effectMode: 'calm',
        camera: { position: [2.35, -0.58, -2.55], target: [0.0, -0.28, -0.18] },
        text:
          'Serebellum her adımda duruşunu, kol-bacak salınımını ve zemin dengesini otomatik koordine eder; Beyin sapı ise solunum ve kalp ritmini yürüyüş temposuna uyarlar.'
      },
      {
        title: '2. Çevre ve Mekân Haritası Canlanır',
        region: 'parietal',
        activeRegions: ['parietal', 'frontal', 'occipital'],
        pulsePaths: [
          ['occipital', 'parietal'],
          ['parietal', 'frontal']
        ],
        translucentCortex: false,
        effectMode: 'calm',
        camera: { position: [2.25, 1.45, -1.75], target: [0.0, 0.22, -0.15] },
        text:
          'İlerledikçe görsel akış Oksipital lobdan Parietal loba taşınır. Ekran yerine geniş ufka bakmak görsel stresi düşürür ve Frontal lobun dikkat yükünü hafifletir.'
      },
      {
        title: '3. Hipokampus Beslenir, Stres Azalır',
        region: 'limbic',
        activeRegions: ['limbic', 'frontal', 'cerebellum'],
        pulsePaths: [
          ['cerebellum', 'limbic'],
          ['limbic', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'calm',
        camera: { position: [2.55, 0.34, 1.75], target: [0.0, 0.0, 0.0] },
        text:
          'Düzenli yürüyüş Limbik sistemdeki stres alarmını (Amigdala) yatıştırır ve Hipokampus’ta yeni sinir bağlantılarının oluşumunu destekleyen BDNF üretimini tetikler.'
      }
    ]
  },

  {
    id: 'reels',
    shortTitle: 'Reels Kaydırmak',
    defaultGender: 'male',
    badge: 'Aşırı Dopamin & Dikkat Yorgunluğu',
    impactTone: 'negative',
    impactLabel: 'Olumsuz Etki · Aşırı Uyarılmış Ağ',
    title: 'Sonsuz Reels Kaydırmak Beyni Nasıl Yorar?',
    lead:
      'Her birkaç saniyede bir değişen hızlı kısa videolar, beynin ödül devresini yapay ve düzensiz dopamin sıçramalarına maruz bırakarak derin odaklanma gücünü aşındırır.',
    activityCaption: 'Başparmak refleksif biçimde yukarı kaydırırken parlak ekran beyni sürekli ani ödül beklentisinde tutar.',
    hasAudio: false,
    hasBreathingExercise: true,
    accentColor: '#E05263',
    pulseMode: 'overload',
    dailyTipTitle: 'Dijital Denge & Toparlanma İpucu',
    dailyTip:
      'Kısa video akışından sonra kitap okumak sıkıcı geliyorsa bunun nedeni ödül eşiğinin geçici olarak yükselmesidir. Beynin içine girip 4-4-6 nefes rehberiyle zihni sıfırlamayı deneyerek Frontal lobun kontrolü geri almasını izleyebilirsin.',
    steps: [
      {
        title: '1. Görsel Kortekste Aşırı Uyaran Bombardımanı',
        region: 'occipital',
        activeRegions: ['occipital'],
        pulsePaths: [
          ['occipital', 'limbic'],
          ['occipital', 'brainstem']
        ],
        translucentCortex: false,
        effectMode: 'overload',
        camera: { position: [2.25, 0.42, -3.35], target: [0.0, -0.02, -0.18] },
        text:
          'Saniyeler içinde kesilen parlak sahneler, yüksek kontrastlı yazılar ve ani geçişler Oksipital lobu dinlenmeye fırsat vermeden sürekli yüksek uyarılmışlıkta tutar.'
      },
      {
        title: '2. Limbik Sistemde Yapay Dopamin Tuzağı',
        region: 'limbic',
        activeRegions: ['limbic', 'occipital'],
        pulsePaths: [
          ['occipital', 'limbic'],
          ['limbic', 'brainstem'],
          ['limbic', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'overload',
        camera: { position: [2.95, 0.34, 2.25], target: [0.0, -0.04, 0.0] },
        text:
          '“Bir sonraki video daha iyi olabilir” belirsizliği Limbik sistemdeki ödül merkezini (Nucleus Accumbens) düzensiz ve sert dopamin patlamalarıyla yükler. Bu döngü kaydırmayı bırakmayı zorlaştırır.'
      },
      {
        title: '3. Frontal Lob Yorgunluğu ve Odak Kaybı',
        region: 'frontal',
        activeRegions: ['frontal', 'limbic'],
        pulsePaths: [
          ['limbic', 'frontal'],
          ['brainstem', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'fatigue',
        camera: { position: [2.55, 0.54, 3.25], target: [0.0, 0.04, 0.12] },
        text:
          'Sürekli pasif ve hızlı tüketim, karar verme ve uzun süreli odak merkezi olan Prefrontal korteksi yorar. Sonuç: dikkat süresinde kısalma, sabırsızlık, uyku gecikmesi ve ders çalışmaya başlama zorluğu.'
      }
    ]
  }
];

const SCENARIOS_EN_TEXT = {
  music: {
    shortTitle: 'Listening to Music',
    badge: 'Auditory + Emotional Sync',
    impactLabel: 'Balanced & Energizing',
    title: 'What Happens in Your Brain While Listening to Music?',
    lead:
      'Music is one of the rare stimuli that harmonizes auditory, emotional, and rhythm centers simultaneously. Watch the scene, then dive inside the brain.',
    activityCaption:
      'As you nod to the beat through headphones, sound waves reach the auditory cortex in milliseconds.',
    dailyTipTitle: 'Everyday Tip',
    dailyTip:
      'Choosing instrumental, steady-tempo music (60–80 BPM) while studying creates a gentle motivational flow in the Limbic system without overloading the Temporal lobe’s language centers.',
    steps: [
      {
        title: '1. Sound Waves Become Melody',
        text:
          'Vibrations from the ear reach the Temporal lobe. Within fractions of a second, the auditory cortex separates pitch, rhythm, and instrument timbre.'
      },
      {
        title: '2. Chills and Emotional Resonance',
        text:
          'The melody flows into the deep Limbic system. As a favorite chorus approaches, the reward circuit releases dopamine while the Hippocampus links the tune to past memories.'
      },
      {
        title: '3. Rhythm and Involuntary Movement',
        text:
          'The Cerebellum locks onto the tempo with millisecond precision and relays timing to Frontal motor areas — which is why your head and foot start keeping the beat.'
      }
    ]
  },

  study: {
    shortTitle: 'Studying',
    badge: 'Cognitive Focus & Memory',
    impactLabel: 'Constructive & Strengthening',
    title: 'How Does Studying Turn Information into Lasting Memory?',
    lead:
      'Reading attentively and taking notes at a desk processes visual input in working memory and builds fresh synaptic connections.',
    activityCaption:
      'While reading and writing notes, the visual cortex and frontal lobe exchange information continuously.',
    dailyTipTitle: 'Smarter Learning Tip',
    dailyTip:
      'The Prefrontal cortex tires after 45–50 minutes. Taking a short screen-free break and summarizing what you learned in your own words significantly boosts Hippocampal memory encoding.',
    steps: [
      {
        title: '1. Decoding Pages and Concepts',
        text:
          'The Occipital lobe scans letters, graphs, and diagrams at high speed, while the Parietal lobe tracks lines and organizes structural relationships between ideas.'
      },
      {
        title: '2. Prefrontal Cortex Locks Focus',
        text:
          'The front of the Frontal lobe (Prefrontal cortex) suppresses distractions, holds new concepts in working memory, and guides the motor cortex as you write notes.'
      },
      {
        title: '3. Hippocampus Builds New Links',
        text:
          'Information you actively make sense of is tagged for long-term storage by the Hippocampus inside the Limbic system. During sleep, these pathways consolidate into lasting knowledge.'
      }
    ]
  },

  walk: {
    shortTitle: 'Taking a Walk',
    badge: 'Motor Balance & Mental Reset',
    impactLabel: 'Neuro-Restorative & Calming',
    title: 'How Does an Outdoor Walk Refresh Your Brain?',
    lead:
      'Rhythmic walking exercises far more than your legs — it naturally nourishes balance, spatial mapping, creativity, and memory centers all at once.',
    activityCaption:
      'Steady footsteps and wide natural depth cues initiate a calm, oxygen-rich flow across the brain.',
    dailyTipTitle: 'Everyday Tip',
    dailyTip:
      'When you feel stuck while studying or staring at a screen, a 15–20 minute phone-free walk boosts cerebral blood flow and BDNF growth factor, speeding up creative problem-solving.',
    steps: [
      {
        title: '1. Balance and Fluid Step Rhythm',
        text:
          'With every stride, the Cerebellum automatically coordinates posture, arm-leg swing, and ground balance while the Brainstem adapts breathing and heart rate to your pace.'
      },
      {
        title: '2. Environmental & Spatial Map Awakens',
        text:
          'As you move forward, visual flow streams from the Occipital to the Parietal lobe. Looking out at a wide horizon instead of a screen lowers visual strain and eases Frontal load.'
      },
      {
        title: '3. Hippocampus Nourished, Stress Lowered',
        text:
          'Regular walking calms the Limbic stress alarm (Amygdala) and triggers BDNF release, supporting new neural connections in the Hippocampus.'
      }
    ]
  },

  reels: {
    shortTitle: 'Scrolling Reels',
    badge: 'Dopamine Overload & Focus Fatigue',
    impactLabel: 'Negative Impact · Overstimulated Net',
    title: 'How Does Endless Reels Scrolling Exhaust the Brain?',
    lead:
      'Rapid short videos switching every few seconds flood the reward circuit with artificial, erratic dopamine spikes, gradually eroding deep focus.',
    activityCaption:
      'As your thumb swipes reflexively upward, the bright feed keeps your brain locked in constant instant-reward anticipation.',
    dailyTipTitle: 'Digital Balance & Recovery Tip',
    dailyTip:
      'If reading a book feels dull right after short-form videos, your reward threshold has temporarily spiked. Enter the brain and try the 4-4-6 breathing reset to watch the Frontal lobe regain control.',
    steps: [
      {
        title: '1. Visual Cortex Overstimulation',
        text:
          'Bright scenes cut every few seconds, high-contrast captions, and abrupt transitions keep the Occipital lobe in relentless high arousal with no time to rest.'
      },
      {
        title: '2. Artificial Dopamine Trap in the Limbic System',
        text:
          'The uncertainty that “the next clip might be better” hits the Limbic reward hub (Nucleus Accumbens) with erratic, sharp dopamine bursts — making it hard to stop scrolling.'
      },
      {
        title: '3. Frontal Lobe Fatigue & Focus Loss',
        text:
          'Continuous passive, rapid consumption drains the Prefrontal cortex — your hub for decisions and sustained focus — leading to shorter attention spans, impatience, delayed sleep, and difficulty starting study tasks.'
      }
    ]
  }
};

export const SCENARIOS_DATA_EN = SCENARIOS_DATA.map((sc) => {
  const trEn = SCENARIOS_EN_TEXT[sc.id];
  return {
    ...sc,
    ...trEn,
    steps: sc.steps.map((st, idx) => ({
      ...st,
      ...(trEn.steps[idx] || {})
    }))
  };
});

export function getScenariosData(lang = 'tr') {
  return lang === 'en' ? SCENARIOS_DATA_EN : SCENARIOS_DATA;
}
