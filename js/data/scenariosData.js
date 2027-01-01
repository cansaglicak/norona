/**
 * scenariosData.js
 * ------------------------------------------------------------
 * 5 günlük aktivite senaryosu (profesyonel menü isimlendirmesi,
 * kanıt düzeyi ve hakemli DOI akademik kaynaklarıyla):
 *  1. Müzik Deneyimi      / Music Experience
 *  2. Odaklı Çalışma      / Focused Study
 *  3. Kitap Okuma         / Book Reading
 *  4. Doğa Yürüyüşü       / Nature Walk
 *  5. Kısa Video Deneyimi / Short-Form Video
 * Türkçe (tr) ve İngilizce (en) tam destekli.
 */

export const SCENARIOS_DATA = [
  {
    id: 'music',
    shortTitle: 'Müzik Deneyimi',
    defaultGender: 'female',
    badge: 'İşitsel + Duygusal Senkron',
    impactTone: 'positive',
    impactLabel: 'Dengeli & Canlandırıcı Etki',
    evidenceLevel: 'strong',
    evidenceNote:
      'Müziğin işitsel korteksi, limbik duygu yapılarını (amigdala, hipokampus) ve ödül beklentisiyle ilişkili striatum devrelerini aktive ettiği nörogörüntüleme çalışmalarıyla güçlü biçimde gösterilmiştir; odak üzerindeki etki bireye ve göreve göre değişir.',
    title: 'Müzik Dinlerken Beyninde Neler Olur?',
    lead:
      'Müzik; işitsel korteksi, dikkat ağlarını, duygu-bellek devrelerini ve zamanlama sistemlerini birlikte harekete geçirebilen zengin bir uyarandır. Bu tepkiler müziğin türüne, kişisel tercihlere ve bağlama göre farklılık gösterir.',
    activityCaption: 'Sakin enstrümantal melodi kulaklıktan akarken işitsel ve dikkat ağları ritimle senkronize biçimde çalışır.',
    hasAudio: true,
    hasBreathingExercise: false,
    accentColor: '#58B4FF',
    pulseMode: 'harmonic',
    dailyTipTitle: 'Bilimsel Gözlem & Günlük İpucu',
    dailyTip:
      'Sözsüz, öngörülebilir ve sakin tempolu (yaklaşık 60–80 BPM) müzikler bazı dinleyicilerde dil işleme yükünü artırmadan dikkati destekleyebilir; ancak müziğin odak ve duygu üzerindeki etkisi kişiden kişiye, parçaya aşinalığa ve görev türüne göre değişir.',
    references: [
      {
        authors: 'Salimpoor, V. N., Benovoy, M., Larcher, K., Dagher, A., & Zatorre, R. J.',
        year: 2011,
        title: 'Anatomically distinct dopamine release during anticipation and experience of peak emotion to music',
        journal: 'Nature Neuroscience, 14(2), 257–262',
        doi: '10.1038/nn.2726'
      },
      {
        authors: 'Koelsch, S.',
        year: 2014,
        title: 'Brain correlates of music-evoked emotions',
        journal: 'Nature Reviews Neuroscience, 15(3), 170–180',
        doi: '10.1038/nrn3666'
      }
    ],
    steps: [
      {
        title: '1. İşitsel Korteks: Sesin Çözümlenmesi',
        region: 'temporal',
        activeRegions: ['temporal'],
        pulsePaths: [['brainstem', 'temporal']],
        translucentCortex: false,
        effectMode: 'harmonic',
        camera: { position: [3.25, 0.14, 0.35], target: [0.0, -0.04, -0.02] },
        text:
          'Kulaktan gelen akustik sinyaller beyin sapı ve talamus üzerinden temporal lobdaki işitsel kortekse ulaşır. Buradaki nöron ağları perdeyi (frekansı), tınıyı, armoniyi ve ritmik yapıyı gerçek zamanlı olarak ayrıştırır.',
        quickNote:
          'Müzik çalarken kulaktan gelen ses dalgaları <strong>Temporal lobdaki işitsel kortekste</strong> perde, tını ve ritim olarak çözümlenir.'
      },
      {
        title: '2. Duygu, Aşinalık ve Bellek Ağları',
        region: 'limbic',
        activeRegions: ['temporal', 'limbic', 'frontal'],
        pulsePaths: [
          ['temporal', 'limbic'],
          ['limbic', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'harmonic',
        camera: { position: [2.55, 0.36, 1.75], target: [0.0, 0.0, 0.0] },
        text:
          'İşitsel korteksten gelen desenler limbik sistemdeki duygu ve bellek yapılarıyla (amigdala, hipokampus ve striatum ödül beklentisi devreleri) etkileşir. Müzikal beklenti, geçmiş anılar ve kişisel beğeniye bağlı olarak bu ağlarda farklı düzeylerde duygusal tepkiler oluşur (Koelsch, 2014; Salimpoor ve ark., 2011).',
        quickNote:
          '<strong>Limbik sistem</strong> ezgiyi kişisel anılar ve duygusal bağlamla ilişkilendirir; bu tepki kişiden kişiye ve parçaya göre değişir.'
      },
      {
        title: '3. Ritim Takibi ve Dikkat Eşgüdümü',
        region: 'cerebellum',
        activeRegions: ['temporal', 'limbic', 'cerebellum', 'frontal'],
        pulsePaths: [
          ['temporal', 'cerebellum'],
          ['cerebellum', 'frontal'],
          ['temporal', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'harmonic',
        camera: { position: [2.4, -0.35, -2.35], target: [0.0, -0.18, -0.15] },
        text:
          'Serebellum (beyincik) ritmik zamanlamayı izlerken frontal lobdaki premotor ve dikkat ağları bu düzenli akışla eşzamanlanır. Sakin ve düzenli bir tempo, ani uyaranlara kıyasla dikkatin daha dengeli sürdürülmesine eşlik edebilir.',
        quickNote:
          '<strong>Serebellum</strong> ritmik zamanlamayı izlerken <strong>Frontal lob</strong> dikkat ve hafif motor eşgüdümü destekler.'
      }
    ]
  },

  {
    id: 'study',
    shortTitle: 'Odaklı Çalışma',
    defaultGender: 'male',
    badge: 'Bilişsel Odak & Bellek',
    impactTone: 'positive',
    impactLabel: 'Yapıcı & Bağlantı Destekleyici',
    evidenceLevel: 'strong',
    evidenceNote:
      'Aralıklı tekrar (distributed practice), aktif geri çağırma ve çalışma sonrası uykunun uzun süreli bellek pekiştirmesini belirgin biçimde artırdığı geniş kapsamlı meta-analizlerle güçlü olarak kanıtlanmıştır.',
    title: 'Odaklı Çalışırken Bilgi Kalıcı Hafızaya Nasıl Geçer?',
    lead:
      'Masa başında dikkatle okuyup aktif not almak; görsel bilgiyi çalışma belleğinde işleyip hipokampus aracılığıyla uzun süreli belleğe kodlama sürecidir.',
    activityCaption: 'Okuma ve not alma sırasında görsel korteks ile ön lob sürekli veri alışverişi yapar.',
    hasAudio: false,
    hasBreathingExercise: false,
    accentColor: '#E58A5E',
    pulseMode: 'focused',
    dailyTipTitle: 'Kanıta Dayalı Öğrenme İpucu',
    dailyTip:
      'Tek oturuşta saatlerce yüklenmek yerine aralıklı çalışma oturumları yapmak ve öğrendiğini kendi cümlelerinle aktif biçimde geri çağırmak uzun süreli hatırlamayı belirgin biçimde güçlendirir (Cepeda ve ark., 2006).',
    references: [
      {
        authors: 'Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D.',
        year: 2006,
        title: 'Distributed practice in verbal recall tasks: A review and quantitative synthesis',
        journal: 'Psychological Bulletin, 132(3), 354–380',
        doi: '10.1037/0033-2909.132.3.354'
      },
      {
        authors: 'Rasch, B., & Born, J.',
        year: 2013,
        title: "About sleep's role in memory",
        journal: 'Physiological Reviews, 93(2), 681–766',
        doi: '10.1152/physrev.00032.2012'
      }
    ],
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
          'Oksipital lob harfleri, grafikleri ve şemaları yüksek hızda tarar. Parietal lob ise satır takibini ve kavramlar arasındaki uzamsal-yapısal ilişkileri düzenler.',
        quickNote:
          'Ders okurken harf ve şemaları <strong>Oksipital lob</strong> tarar, <strong>Parietal lob</strong> ise satır ve ilişkileri düzenler.'
      },
      {
        title: '2. Prefrontal Korteks Odağı Sürdürür',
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
          'Frontal lobun ön kısmı (prefrontal korteks) çeldiricileri bastırır, yeni bilgiyi çalışma belleğinde aktif tutar ve not alırken motor korteksi yönlendirir.',
        quickNote:
          'Not alıp odaklanırken <strong>Frontal lob</strong> çeldiricileri bastırır ve bilgiyi çalışma belleğinde canlı tutar.'
      },
      {
        title: '3. Hipokampus Bellek Kodlamasını Başlatır',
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
          'Anlam kurduğun bilgiler limbik sistemdeki hipokampus tarafından uzun süreli bellek için kodlanır. Uyku sırasında bu izler neokortekse aktarılarak kalıcı öğrenmeye dönüşür (Rasch & Born, 2013).',
        quickNote:
          'Anlam kurduğun bilgiler <strong>Limbik sistemdeki Hipokampus</strong> tarafından uzun süreli hafızaya kodlanır.'
      }
    ]
  },

  {
    id: 'reading',
    shortTitle: 'Kitap Okuma',
    defaultGender: 'female',
    badge: 'Dil Ağı & Sakin Odak',
    impactTone: 'positive',
    impactLabel: 'Derin Odak & Dil Zenginleştirici',
    evidenceLevel: 'strong',
    evidenceNote:
      'Okuma eyleminin görsel kelime tanıma alanı (VWFA) ile sol dil ağlarını birlikte çalıştırdığı güçlü nörogörüntüleme bulgularıyla desteklenmiştir; anlatı okuma ile sosyal biliş ilişkisi ağırlıklı olarak korelasyonel çalışmalara dayanır.',
    title: 'Kitap Okurken Beynin Nasıl Çalışır?',
    lead:
      'Sakin bir ortamda kitap okumak; görsel harf çözümlemesini, semantik dil ağlarını, zihinsel canlandırmayı ve anlatı takibini bir arada çalıştıran kesintisiz bir bilişsel etkinliktir.',
    activityCaption:
      'Sakin bir koltukta sayfa çevirirken gözlerin satırları tarar, zihnin okuduğu metni anlamlı sahnelere dönüştürür.',
    hasAudio: false,
    hasBreathingExercise: false,
    accentColor: '#B78CE8',
    pulseMode: 'harmonic',
    dailyTipTitle: 'Günlük Okuma İpucu',
    dailyTip:
      'Uyumadan 15–20 dakika önce parlak ekran yerine kâğıt kitap okumak, sirkadiyen ışığa maruziyeti azaltırken kesintisiz dikkat pratiğini destekler.',
    references: [
      {
        authors: 'Dehaene, S., Cohen, L., Morais, J., & Kolinsky, R.',
        year: 2015,
        title: 'Illiterate to literate: behavioural and cerebral changes induced by reading acquisition',
        journal: 'Nature Reviews Neuroscience, 16(4), 234–244',
        doi: '10.1038/nrn3924'
      },
      {
        authors: 'Mar, R. A.',
        year: 2011,
        title: 'The Neural Bases of Social Cognition and Story Comprehension',
        journal: 'Annual Review of Psychology, 62, 103–134',
        doi: '10.1146/annurev-psych-120709-145406'
      }
    ],
    steps: [
      {
        title: '1. Harfler Kelimelere ve Anlama Dönüşür',
        region: 'occipital',
        activeRegions: ['occipital', 'temporal'],
        pulsePaths: [['occipital', 'temporal']],
        translucentCortex: false,
        effectMode: 'focused',
        camera: { position: [2.2, 0.36, -2.75], target: [0.0, 0.0, -0.2] },
        text:
          'Gözlerin satırlarda ilerlerken oksipital lob ve sol oksipito-temporal bölge harf biçimlerini çözer; sinyal saniyenin kesirleri içinde temporal lobdaki dil ağına akarak kelimeleri anlama dönüştürür (Dehaene ve ark., 2015).',
        quickNote:
          'Kitap okurken <strong>Oksipital lob</strong> harfleri çözer, <strong>Temporal lob</strong> kelimeleri anlama dönüştürür.'
      },
      {
        title: '2. Anlatı Kavrama ve Zihinsel Canlandırma',
        region: 'frontal',
        activeRegions: ['frontal', 'parietal', 'temporal'],
        pulsePaths: [
          ['temporal', 'frontal'],
          ['parietal', 'frontal']
        ],
        translucentCortex: false,
        effectMode: 'harmonic',
        camera: { position: [2.25, 0.68, 2.55], target: [0.0, 0.14, 0.12] },
        text:
          'Okuduğun olay örgüsünü ve karakterlerin bakış açısını izlerken frontal lob odağı ve sosyal biliş (zihin kuramı) süreçlerini destekler; parietal lob ise mekân ve sahne ilişkilerini kurar (Mar, 2011).',
        quickNote:
          'Hikâyeyi takip ederken <strong>Frontal lob</strong> odak ve bakış açısı kurmayı, <strong>Parietal lob</strong> ise mekân ilişkilerini yönetir.'
      },
      {
        title: '3. Anlamsal Bellek ve Sakin Ritim',
        region: 'limbic',
        activeRegions: ['limbic', 'frontal', 'temporal'],
        pulsePaths: [
          ['temporal', 'limbic'],
          ['limbic', 'frontal']
        ],
        translucentCortex: true,
        effectMode: 'calm',
        calmFactor: 0.78,
        camera: { position: [2.55, 0.34, 1.78], target: [0.0, 0.0, 0.0] },
        text:
          'Okunan kavramlar ve duygusal bağlam limbik sistemdeki hipokampus ile ilişkilenerek uzun süreli belleğe işlenir; bildirimsiz sakin okuma ritmi zihinsel gerginliğin azalmasına eşlik edebilir.',
        quickNote:
          'Odaklı okuma <strong>Limbik sistemde</strong> anlamsal ve duygusal bellek izleri kurarken sakin bir dikkat ritmi sunar.'
      }
    ]
  },

  {
    id: 'walk',
    shortTitle: 'Doğa Yürüyüşü',
    defaultGender: 'female',
    badge: 'Motor Denge & Zihin Dinlendirme',
    impactTone: 'positive',
    impactLabel: 'Yenileyici & Stres Azaltıcı',
    evidenceLevel: 'strong',
    evidenceNote:
      'Doğal ortamda yapılan yürüyüşlerin tekrarlayıcı olumsuz düşünceleri (ruminasyon) ve subgenual prefrontal korteks aktivitesini azalttığı, düzenli tempolu yürüyüşün ise hipokampus sağlığını desteklediği kontrollü çalışmalarla gösterilmiştir.',
    title: 'Açık Havada Yürürken Beyin Nasıl Yenilenir?',
    lead:
      'Ritmik açık hava yürüyüşü; denge, uzamsal yönelim, otonom sinir sistemi düzenlemesi ve zihinsel dinlenme süreçlerini birlikte destekleyen erişilebilir bir alışkanlıktır.',
    activityCaption: 'Adım ritmi ve doğal çevresel derinlik algısı beyinde sakin ve dengeli bir akış başlatır.',
    hasAudio: false,
    hasBreathingExercise: false,
    accentColor: '#5FB5A6',
    pulseMode: 'vital',
    dailyTipTitle: 'Günlük Hayat İpucu',
    dailyTip:
      'Yoğun ekran veya çalışma sonrası 20–30 dakikalık telefonsuz bir açık hava yürüyüşü, zihinsel geviş getirmeyi azaltmaya ve dikkati tazelemeye yardımcı olur (Bratman ve ark., 2015).',
    references: [
      {
        authors: 'Bratman, G. N., Hamilton, J. P., Hahn, K. S., Daily, G. C., & Gross, J. J.',
        year: 2015,
        title: 'Nature experience reduces rumination and subgenual prefrontal cortex activation',
        journal: 'PNAS, 112(28), 8567–8572',
        doi: '10.1073/pnas.1510459112'
      },
      {
        authors: 'Erickson, K. I., Voss, M. W., Prakash, R. S., et al.',
        year: 2011,
        title: 'Exercise training increases size of hippocampus and improves memory',
        journal: 'PNAS, 108(7), 3017–3022',
        doi: '10.1073/pnas.1015950108'
      }
    ],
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
          'Serebellum her adımda duruşunu, kol-bacak salınımını ve zemin dengesini otomatik koordine eder; beyin sapı ise solunum ve kalp ritmini yürüyüş temposuna uyarlar.',
        quickNote:
          'Yürürken <strong>Serebellum</strong> adım dengeni kurar, <strong>Beyin sapı</strong> ise nefes ve nabzı tempona uyarlar.'
      },
      {
        title: '2. Geniş Ufuk ve Dikkat Dinlenmesi',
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
          'Doğal ortamda ilerlerken görsel akış oksipital lobdan parietal loba taşınır. Kontrollü çalışmalar, doğa yürüyüşünün olumsuz düşünce döngüsüyle ilişkili subgenual prefrontal korteks aktivitesini azalttığını göstermektedir (Bratman ve ark., 2015).',
        quickNote:
          'Geniş doğal ufka bakarken <strong>Oksipital</strong> ve <strong>Parietal lob</strong> çevreyi haritalar; zihinsel yük hafifler.'
      },
      {
        title: '3. Düzenli Yürüyüş ve Hipokampus Desteği',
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
          'Haftalar boyunca düzenli yapılan tempolu yürüyüş, kalp-damar sağlığıyla birlikte hipokampus işlevini ve uzamsal belleği destekler; stres tepkisinin dengelenmesine katkı sağlar (Erickson ve ark., 2011).',
        quickNote:
          'Düzenli yürüyüş <strong>Limbik sistemdeki</strong> stres dengesini ve <strong>Hipokampus</strong> sağlığını uzun vadede destekler.'
      }
    ]
  },

  {
    id: 'reels',
    shortTitle: 'Kısa Video Deneyimi',
    defaultGender: 'male',
    badge: 'Hızlı Uyaran & Dikkat Yükü',
    impactTone: 'negative',
    impactLabel: 'Dikkat Yükü · Bilimsel Notlu',
    evidenceLevel: 'mixed',
    evidenceNote:
      'Yoğun hızlı medya çoklu görevi ve kesintili kısa içerik tüketiminin sürdürülebilir dikkatte düşüşle ilişkili olduğu bildirilmektedir (çoğunlukla korelasyonel kanıt; uzun vadeli doğrudan nedensel beyin mekanizmaları hâlâ araştırılmaktadır). Kontrollü nefes ve ekran molalarının otonom sakinleşme sağladığına dair kanıtlar ise güçlüdür.',
    title: 'Kesintisiz Kısa Video Akışı Dikkati Nasıl Etkiler?',
    lead:
      'Saniyeler içinde değişen kısa videolar, sürekli yenilik ve değişken ödül beklentisi sunarak dikkati kısa aralıklara böler. Uzun süreli kesintisiz tüketim bilişsel yorgunluk hissiyle ilişkilendirilir; doğrudan nörobiyolojik mekanizmalar üzerine araştırmalar sürmektedir.',
    activityCaption: 'Başparmak hızla yukarı kaydırırken parlak akış dikkati kısa, değişken uyaranlar arasında tutar.',
    hasAudio: false,
    hasBreathingExercise: true,
    accentColor: '#E05263',
    pulseMode: 'overload',
    dailyTipTitle: 'Dijital Denge & Nefes Sıfırlama İpucu',
    dailyTip:
      'Kısa video akışına ara verip balkondan uzağa bakmak veya nefes verme süresinin uzun olduğu yavaş nefes egzersizi (ör. 4-4-6) uygulamak fizyolojik uyarılmayı azaltmada randomize çalışmalarla desteklenmektedir (Balban ve ark., 2023).',
    references: [
      {
        authors: 'Uncapher, M. R., & Wagner, A. D.',
        year: 2018,
        title: 'Minds and brains of media multitaskers: Current findings and future directions',
        journal: 'PNAS, 115(40), 9889–9896',
        doi: '10.1073/pnas.1611612115'
      },
      {
        authors: 'Balban, M. Y., Neri, E., Kogon, M. M., et al.',
        year: 2023,
        title: 'Brief structured respiration practices enhance mood and reduce physiological arousal',
        journal: 'Cell Reports Medicine, 4(1), 100895',
        doi: '10.1016/j.xcrm.2022.100895'
      }
    ],
    steps: [
      {
        title: '1. Görsel Kortekste Yoğun Uyaran Değişimi',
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
          'Saniyeler içinde kesilen parlak sahneler, yüksek kontrastlı yazılar ve ani geçişler oksipital görsel işleme alanlarını sürekli yeni uyaranlara tepki verir hâlde tutar.',
        quickNote:
          'Hızlı sahne geçişleri <strong>Oksipital lobu</strong> dinlenmeye az fırsat bırakarak sürekli yeni görsel uyaranlarla meşgul eder.'
      },
      {
        title: '2. Yenilik ve Değişken Ödül Beklentisi',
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
          '“Bir sonraki içerik daha ilginç olabilir” belirsizliği ödül beklentisi ve yenilik arama devrelerini (mezolimbik yol) canlı tutar; bu durum akışı bırakmayı davranışsal olarak zorlaştırabilir.',
        quickNote:
          'Yenilik belirsizliği <strong>Limbik</strong> ödül beklentisi devrelerini canlı tutarak kaydırmayı sürdürme eğilimini artırabilir.'
      },
      {
        title: '3. Sürdürülebilir Dikkatte Zorlanma İlişkisi',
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
          'Araştırmalar yoğun hızlı medya tüketimi ile çalışma belleği ve sürdürülebilir prefrontal dikkatte düşüş arasında anlamlı ilişkiler bildirmektedir; ancak nedensellik yönü ve kalıcı etkiler üzerine çalışmalar devam etmektedir (Uncapher & Wagner, 2018).',
        quickNote:
          'Yoğun hızlı içerik tüketimi, <strong>Frontal lobun</strong> sürdürülebilir dikkat performansında düşüşle ilişkili bulunmuştur (korelasyonel bulgu).'
      }
    ],
    breakMode: {
      impactTone: 'positive',
      impactLabel: 'Olumlu Toparlanma · Balkon Molası',
      title: 'Kısa Video Akışına Ara Verip Balkona Çıkmak',
      lead:
        'Telefonu bırakıp balkondan uzağa bakmak ve yavaş nefes almak; yakın-ekran görsel yükünü hafifletir, otonom uyarılmayı düşürür ve odak görevlerine dönüşü kolaylaştırır.',
      activityCaption:
        'Telefon sehpada dinlenirken balkonda temiz hava alıp etrafa bakmak gözleri ve sinir sistemini rahatlatır.',
      accentColor: '#5FB5A6',
      pulseMode: 'vital',
      dailyTipTitle: '20-20-20 & Kontrollü Nefes İpucu',
      dailyTip:
        'Her 20 dakikalık ekran kullanımında 20 saniye boyunca uzağa bakmak göz yorgunluğunu azaltır; uzun nefes vermeli yapılandırılmış solunum ise fizyolojik sakinleşmeyi destekler (Balban ve ark., 2023).',
      steps: [
        {
          title: '1. Görsel Yük ve Göz Kasları Rahatlar',
          region: 'occipital',
          activeRegions: ['occipital', 'parietal'],
          pulsePaths: [['occipital', 'parietal']],
          translucentCortex: false,
          effectMode: 'calm',
          calmFactor: 0.72,
          camera: { position: [2.25, 0.42, -3.35], target: [0.0, -0.02, -0.18] },
          text:
            'Parlak ve hızlı akan ekrandan uzaklaşıp balkondan geniş gece ufkuna bakmak, oksipital lobdaki yoğun görsel uyarımı ve yakın odak kaynaklı göz gerginliğini azaltır.',
          quickNote:
            'Telefondan uzaklaşıp uzağa bakınca <strong>Oksipital lob</strong> yoğun görsel uyaran akışından çıkarak dinlenir.'
        },
        {
          title: '2. Yavaş Nefes ve Otonom Denge',
          region: 'limbic',
          activeRegions: ['limbic', 'brainstem'],
          pulsePaths: [
            ['brainstem', 'limbic'],
            ['limbic', 'frontal']
          ],
          translucentCortex: true,
          effectMode: 'calm',
          calmFactor: 0.85,
          camera: { position: [2.95, 0.34, 2.25], target: [0.0, -0.04, 0.0] },
          text:
            'Ani uyaran akışı durup balkonda nefes ritmi yavaşladığında, beyin sapındaki otonom merkezler parasempatik sakinleşmeyi destekler ve fizyolojik uyarılma düşer (Balban ve ark., 2023).',
          quickNote:
            'Yavaş ve derin nefes alırken <strong>Beyin sapı</strong> otonom sakinleşmeyi destekler; uyarılma düzeyi dengelenir.'
        },
        {
          title: '3. Odaklı Görevlere Daha Rahat Dönüş',
          region: 'frontal',
          activeRegions: ['frontal', 'limbic', 'parietal'],
          pulsePaths: [
            ['brainstem', 'frontal'],
            ['frontal', 'limbic']
          ],
          translucentCortex: true,
          effectMode: 'calm',
          calmFactor: 0.92,
          camera: { position: [2.55, 0.54, 3.25], target: [0.0, 0.04, 0.12] },
          text:
            'Sürekli uyaran değişimine kısa bir mola vermek, prefrontal korteksin seçici dikkat ve hedef odaklı görevlere yeniden yönelmesini kolaylaştırır.',
          quickNote:
            'Kısa bir ekransız mola sonrası <strong>Frontal lob</strong> seçici dikkat ve hedef odaklı görevlere daha rahat döner.'
        }
      ]
    }
  }
];

const SCENARIOS_EN_TEXT = {
  music: {
    shortTitle: 'Music Experience',
    badge: 'Auditory + Emotional Sync',
    impactLabel: 'Balanced & Energizing',
    evidenceNote:
      'Neuroimaging strongly demonstrates that music engages auditory cortex, limbic emotion circuits (amygdala, hippocampus), and striatal reward-anticipation pathways; effects on study focus vary across individuals and tasks.',
    title: 'What Happens in Your Brain While Listening to Music?',
    lead:
      'Music can engage auditory cortex, attention networks, emotion-memory circuits, and timing systems together. Neural responses naturally vary with musical style, personal familiarity, and context.',
    activityCaption:
      'As calm instrumental music plays through headphones, auditory and attention networks respond in sync with the rhythm.',
    dailyTipTitle: 'Neuroscience Note & Tip',
    dailyTip:
      'Predictable, calm instrumental music (around 60–80 BPM) may help some listeners stay engaged without adding verbal processing load, though music’s impact on focus and mood varies widely across individuals and tasks.',
    steps: [
      {
        title: '1. Auditory Cortex: Decoding Sound',
        text:
          'Acoustic signals travel from the ear through the brainstem and thalamus to the Temporal lobe’s auditory cortex, where neural circuits analyze pitch, timbre, harmony, and rhythmic structure in real time.',
        quickNote:
          'As music plays, the <strong>Temporal lobe’s auditory cortex</strong> decodes pitch, timbre, and rhythm in real time.'
      },
      {
        title: '2. Emotion, Familiarity & Memory Networks',
        text:
          'Patterns from the auditory cortex interact with Limbic emotion and memory structures (amygdala, hippocampus, and striatal reward-anticipation pathways). Emotional resonance depends strongly on personal taste, familiarity, and context (Koelsch, 2014; Salimpoor et al., 2011).',
        quickNote:
          'The <strong>Limbic system</strong> links musical patterns with emotion and memory—responses vary by personal familiarity and preference.'
      },
      {
        title: '3. Rhythm Tracking & Attention Coordination',
        text:
          'The Cerebellum tracks rhythmic timing while Frontal premotor and attention networks coordinate with the steady pulse. Compared with abrupt noise, a calm predictable beat can support steadier attentional tracking.',
        quickNote:
          'The <strong>Cerebellum</strong> tracks the rhythmic pulse while the <strong>Frontal lobe</strong> coordinates attention and gentle movement.'
      }
    ]
  },

  study: {
    shortTitle: 'Focused Study',
    badge: 'Cognitive Focus & Memory',
    impactLabel: 'Constructive & Memory-Building',
    evidenceNote:
      'Large meta-analyses strongly support distributed (spaced) practice, active recall, and post-learning sleep as robust enhancers of long-term memory retention.',
    title: 'How Does Focused Study Turn Information into Lasting Memory?',
    lead:
      'Reading attentively and taking active notes processes visual input in working memory and initiates hippocampal encoding for long-term storage.',
    activityCaption:
      'While reading and writing notes, the visual cortex and frontal lobe exchange information continuously.',
    dailyTipTitle: 'Evidence-Based Learning Tip',
    dailyTip:
      'Spacing study across multiple sessions and summarizing ideas in your own words (active recall) significantly outperforms cramming for long-term retention (Cepeda et al., 2006).',
    steps: [
      {
        title: '1. Decoding Pages and Concepts',
        text:
          'The Occipital lobe scans letters, graphs, and diagrams at high speed, while the Parietal lobe tracks lines and organizes structural relationships between ideas.',
        quickNote:
          'While reading, the <strong>Occipital lobe</strong> scans text and diagrams as the <strong>Parietal lobe</strong> organizes structure.'
      },
      {
        title: '2. Prefrontal Cortex Sustains Focus',
        text:
          'The front of the Frontal lobe (Prefrontal cortex) suppresses distractions, holds new concepts in working memory, and guides the motor cortex as you write notes.',
        quickNote:
          'As you focus and take notes, the <strong>Frontal lobe</strong> blocks distractions and holds ideas in working memory.'
      },
      {
        title: '3. Hippocampus Initiates Memory Encoding',
        text:
          'Information you actively connect is encoded by the Hippocampus inside the Limbic system. During subsequent sleep, these traces consolidate into long-term neocortical memory (Rasch & Born, 2013).',
        quickNote:
          'Concepts you connect are encoded by the <strong>Hippocampus</strong> inside the <strong>Limbic system</strong> and consolidated during sleep.'
      }
    ]
  },

  reading: {
    shortTitle: 'Book Reading',
    badge: 'Language Net & Calm Focus',
    impactLabel: 'Deep Focus & Language-Rich',
    evidenceNote:
      'Neuroimaging strongly demonstrates reading’s integration of visual word-form (VWFA) and left-hemisphere language circuits; associations between fiction reading and empathy rely primarily on correlational findings.',
    title: 'How Does Reading a Book Engage Your Brain?',
    lead:
      'Reading in a quiet space unites visual letter decoding, semantic language pathways, mental imagery, and narrative comprehension in an uninterrupted cognitive rhythm.',
    activityCaption:
      'Turning pages in a quiet armchair, your eyes track each line while your mind builds vivid inner scenes.',
    dailyTipTitle: 'Daily Reading Tip',
    dailyTip:
      'Reading a paper book for 15–20 minutes before bed instead of a bright screen reduces late-evening light exposure while practicing sustained attention.',
    steps: [
      {
        title: '1. Letters Become Words and Meaning',
        text:
          'As your eyes scan each line, the Occipital lobe and left occipito-temporal cortex decode letter shapes and relay signals to the Temporal language network to extract meaning (Dehaene et al., 2015).',
        quickNote:
          'While reading, the <strong>Occipital lobe</strong> decodes letters and the <strong>Temporal lobe</strong> turns words into meaning.'
      },
      {
        title: '2. Narrative Comprehension & Mental Simulation',
        text:
          'Tracking plotlines and characters’ intentions recruits Frontal attention and social-cognition (theory-of-mind) circuits while the Parietal lobe weaves spatial settings into a mental stage (Mar, 2011).',
        quickNote:
          'Following a story engages <strong>Frontal</strong> attention and perspective-taking while the <strong>Parietal lobe</strong> maps scenes.'
      },
      {
        title: '3. Semantic Memory & Quiet Pace',
        text:
          'Concepts and emotional context link with the Limbic Hippocampus for long-term storage, while a notification-free reading rhythm offers a calm attentional pace.',
        quickNote:
          'Uninterrupted reading builds semantic and emotional memory traces in the <strong>Limbic system</strong> at a calm pace.'
      }
    ]
  },

  walk: {
    shortTitle: 'Nature Walk',
    badge: 'Motor Balance & Mental Reset',
    impactLabel: 'Restorative & Stress-Reducing',
    evidenceNote:
      'Controlled studies show nature walks reduce self-reported rumination and subgenual prefrontal cortex activity, while regular brisk walking supports hippocampal health.',
    title: 'How Does an Outdoor Walk Refresh Your Brain?',
    lead:
      'Rhythmic outdoor walking supports balance, spatial orientation, autonomic regulation, and mental recovery in an accessible everyday habit.',
    activityCaption:
      'Steady footsteps and wide natural depth cues initiate a calm, balanced flow across the brain.',
    dailyTipTitle: 'Everyday Tip',
    dailyTip:
      'A 20–30 minute phone-free outdoor walk after intense screen work can help lower repetitive negative thought loops and refresh focus (Bratman et al., 2015).',
    steps: [
      {
        title: '1. Balance and Fluid Step Rhythm',
        text:
          'With every stride, the Cerebellum automatically coordinates posture, arm-leg swing, and ground balance while the Brainstem adapts breathing and heart rate to your pace.',
        quickNote:
          'With every step, the <strong>Cerebellum</strong> balances movement while the <strong>Brainstem</strong> tunes breathing and heart rate.'
      },
      {
        title: '2. Wide Horizon & Mental Rest',
        text:
          'As you move through nature, visual flow streams from Occipital to Parietal cortex. Controlled experiments show nature walks reduce activity in the subgenual prefrontal cortex linked to rumination (Bratman et al., 2015).',
        quickNote:
          'Scanning a wide natural horizon engages <strong>Occipital</strong> and <strong>Parietal</strong> spatial maps while easing mental strain.'
      },
      {
        title: '3. Regular Walking & Hippocampal Support',
        text:
          'Consistent brisk walking over weeks and months supports cardiovascular health, Hippocampal function, and spatial memory alongside calmer stress regulation (Erickson et al., 2011).',
        quickNote:
          'Consistent walking supports stress balance in the <strong>Limbic system</strong> and long-term <strong>Hippocampal</strong> health.'
      }
    ]
  },

  reels: {
    shortTitle: 'Short-Form Video',
    badge: 'Rapid Stimuli & Attention Load',
    impactLabel: 'Attention Load · Evidence-Noted',
    evidenceNote:
      'Studies link heavy rapid media multitasking with lower sustained-attention performance (largely correlational; long-term human causal neurobiology is still under active study). Controlled slow breathing and visual breaks have strong physiological support.',
    title: 'How Do Endless Short-Form Videos Affect Attention?',
    lead:
      'Clips switching every few seconds deliver constant novelty and variable-reward anticipation, fragmenting attention into brief intervals. Direct long-term causal brain changes remain an active research topic.',
    activityCaption:
      'As your thumb swipes rapidly upward, the bright feed keeps attention jumping across brief, unpredictable cues.',
    dailyTipTitle: 'Digital Balance & Breathing Reset Tip',
    dailyTip:
      'Stepping out to gaze afar or practicing slow, exhale-focused breathing (such as 4-4-6) is supported by randomized trials for lowering physiological arousal (Balban et al., 2023).',
    steps: [
      {
        title: '1. Intense Visual Switching',
        text:
          'Bright scenes cut every few seconds, high-contrast captions, and abrupt transitions keep Occipital visual areas continuously processing fresh stimuli with little visual rest.',
        quickNote:
          'Rapid cuts keep the <strong>Occipital lobe</strong> continuously processing fresh visual stimuli with minimal rest.'
      },
      {
        title: '2. Novelty & Variable-Reward Anticipation',
        text:
          'Uncertainty that “the next clip might be better” keeps mesolimbic reward-anticipation circuits engaged, which can make it behaviorally harder to pause scrolling.',
        quickNote:
          'Novelty uncertainty keeps <strong>Limbic</strong> reward-anticipation circuits engaged, making scrolling harder to pause.'
      },
      {
        title: '3. Associations with Sustained-Attention Strain',
        text:
          'Research reports associations between heavy rapid media multitasking and reduced working-memory and sustained Prefrontal attention performance, though causal direction and long-term effects remain actively studied (Uncapher & Wagner, 2018).',
        quickNote:
          'Heavy rapid media switching is associated with reduced sustained <strong>Frontal</strong> attention performance (correlational evidence).'
      }
    ],
    breakMode: {
      impactLabel: 'Positive Recovery · Balcony Break',
      title: 'Taking a Balcony Break from Short-Form Video',
      lead:
        'Setting the phone down to gaze out at a distant horizon and breathe slowly eases near-screen visual load, lowers physiological arousal, and makes returning to focused tasks easier.',
      activityCaption:
        'With the phone resting on the table, stepping onto the balcony in fresh air relaxes your eyes and nervous system.',
      dailyTipTitle: '20-20-20 & Structured Breathing Tip',
      dailyTip:
        'Looking at least 6 m (20 ft) away for 20 seconds every 20 minutes eases eye strain, while brief exhale-emphasized breathing lowers autonomic arousal (Balban et al., 2023).',
      steps: [
        {
          title: '1. Visual Load & Eye Muscles Relax',
          text:
            'Stepping away from rapid, bright clips to gaze out at a wide horizon lowers continuous visual switching in the Occipital lobe and relieves near-focus eye tension.',
          quickNote:
            'Gazing afar from the balcony gives the <strong>Occipital lobe</strong> a break from rapid visual switching.'
        },
        {
          title: '2. Slower Breathing & Autonomic Calm',
          text:
            'Once rapid stimuli stop and breathing slows in fresh air, autonomic centers in the Brainstem support parasympathetic calming and lower physiological arousal (Balban et al., 2023).',
          quickNote:
            'Slower breathing in fresh air engages <strong>Brainstem</strong> autonomic calming and settles arousal levels.'
        },
        {
          title: '3. Smoother Return to Focused Tasks',
          text:
            'A short screen-free pause helps the Prefrontal cortex transition back from reactive stimulus-switching to deliberate, goal-directed focus.',
          quickNote:
            'After a brief screen-free break, the <strong>Frontal lobe</strong> transitions more smoothly back to deliberate focus.'
        }
      ]
    }
  }
};

export const SCENARIOS_DATA_EN = SCENARIOS_DATA.map((sc) => {
  const trEn = SCENARIOS_EN_TEXT[sc.id];
  const mergedBreak =
    sc.breakMode && trEn.breakMode
      ? {
          ...sc.breakMode,
          ...trEn.breakMode,
          steps: sc.breakMode.steps.map((st, idx) => ({
            ...st,
            ...(trEn.breakMode.steps[idx] || {})
          }))
        }
      : sc.breakMode;

  return {
    ...sc,
    ...trEn,
    steps: sc.steps.map((st, idx) => ({
      ...st,
      ...(trEn.steps[idx] || {})
    })),
    ...(mergedBreak ? { breakMode: mergedBreak } : {})
  };
});

export function getScenariosData(lang = 'tr') {
  return lang === 'en' ? SCENARIOS_DATA_EN : SCENARIOS_DATA;
}
