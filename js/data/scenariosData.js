/**
 * scenariosData.js
 * ------------------------------------------------------------
 * 4 günlük aktivite senaryosu:
 *  1. Müzik Dinlemek   (Varsayılan: Kız)
 *  2. Ders Çalışmak    (Varsayılan: Erkek)
 *  3. Yürüyüş Yapmak   (Varsayılan: Kız)
 *  4. Reels Kaydırmak  (Varsayılan: Erkek — beyne olumsuz etkileri!)
 *
 * Her senaryo önce 3D karakteri aktiviteyi yaparken gösterir;
 * "Beynin İçine Gir" ile kamera sinematik biçimde karakterin başından
 * beynin içine dalar ve loblar üzerindeki etkiyi animasyonlu gösterir.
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
