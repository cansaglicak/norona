/**
 * brainGrowthData.js
 * ------------------------------------------------------------
 * "Bilişsel Gelişim" / "Cognitive Growth" (Nöroplastisite) bölümü:
 * Hakemli nörobilim ve psikoloji literatürüne dayanan 7 temel aktivite,
 * kanıt düzeyi ('strong' | 'mixed'), doğrulanmış DOI kaynakçaları,
 * aktif beyin ağları ve bilimsel açıdan dürüst açıklamalar (TR & EN).
 */

export const BRAIN_GROWTH_DATA = [
  {
    id: 'language',
    shortTitle: 'Dil Öğrenimi',
    badge: 'Dil Ağı & Yapısal Plastisite',
    accentColor: '#E9B95F',
    defaultGender: 'female',
    evidenceLevel: 'mixed',
    evidenceNote:
      'İkinci dil öğrenmenin sol frontal-temporal dil yollarında yapısal ve işlevsel değişimlerle ilişkili olduğuna dair güçlü nörogörüntüleme bulguları vardır; buna karşılık genel yürütücü işlevlerde “iki dillilik avantajı” meta-analizlerde karma sonuçlar vermektedir.',
    title: 'Dil Öğrenimi Beyin Ağlarını Nasıl Etkiler?',
    summary:
      'Yeni bir dil öğrenmek; işitsel-sözel bellek, sesbirim ayrıştırma ve konuşma üretimiyle ilişkili kortikal ağları yoğun biçimde çalıştırır. Etkinin boyutu yaşa, pratik sıklığına ve dile maruz kalma yoğunluğuna göre değişir.',
    activeRegions: ['temporal', 'frontal', 'parietal'],
    primaryRegion: 'temporal',
    pulsePaths: [
      ['temporal', 'frontal'],
      ['temporal', 'parietal'],
      ['parietal', 'frontal']
    ],
    translucentCortex: false,
    effectMode: 'focused',
    pulseMode: 'harmonic',
    camera: { position: [-3.15, 0.36, 1.35], target: [0.0, 0.04, 0.04] },
    effects: [
      'Sol alt frontal (Broca), üst temporal (Wernicke) ve bunları bağlayan beyaz madde yollarında öğrenme yoğunluğuyla ilişkili nöroplastik uyarlamalar gözlemlenir (Li ve ark., 2014).',
      'İki dil arasında kelime seçimi prefrontal dikkat ve çeldirici kontrol ağlarını devreye sokar; ancak bunun dil dışı genel yürütücü işlevlere aktarımı büyük meta-analizlerde sınırlı veya karma kanıt göstermektedir (Lehtonen ve ark., 2018).',
      'Alt parietal korteks ve kelime belleği ağlarındaki tekrarlı kullanım dil becerisinin kalıcılığını destekler; sonuçlar bireyler arasında değişkenlik gösterir.'
    ],
    practiceTip:
      'Günde 15–20 dakika yeni kelimeleri bağlam içinde yüksek sesle kullanmak ve aralıklı tekrar (spaced repetition) uygulamak sözel bellekte kalıcılığı tutarlı biçimde artırır.',
    quickNote:
      'Dil öğrenimi <strong>Temporal–Frontal</strong> dil yollarını çalıştırır; dil dışı genel dikkat aktarımı ise araştırmalarda karma kanıt gösterir.',
    references: [
      {
        authors: 'Li, P., Legault, J., & Litcofsky, K. A.',
        year: 2014,
        title: 'Neuroplasticity as a function of second language learning: Anatomical changes in the human brain',
        journal: 'Cortex, 58, 301–324',
        doi: '10.1016/j.cortex.2014.05.001'
      },
      {
        authors: 'Lehtonen, M., Soveri, A., Laine, A., Järvenpää, J., de Bruin, A., & Antfolk, J.',
        year: 2018,
        title: 'Is bilingualism associated with enhanced executive functioning in adults? A meta-analytic review',
        journal: 'Psychological Bulletin, 144(4), 394–425',
        doi: '10.1037/bul0000142'
      }
    ]
  },

  {
    id: 'mathLogic',
    shortTitle: 'Matematik ve Mantık',
    badge: 'Analitik & Soyut Muhakeme',
    accentColor: '#6E9CE8',
    defaultGender: 'male',
    evidenceLevel: 'strong',
    evidenceNote:
      'Matematiksel muhakemenin dil ağlarından ayrışan özgün bir fronto-parietal şebekeyi (intraparietal sulkus ve prefrontal bölgeler) aktive ettiği fMRI çalışmalarıyla güçlü biçimde gösterilmiştir; genel zekâ artışı iddiası yerine alana özgü analitik beceri gelişimi esas alınmalıdır.',
    title: 'Matematik ve Mantıksal Muhakeme Beyinde Nasıl İşlenir?',
    summary:
      'Sayısal ilişkiler, soyut semboller ve çok adımlı problem çözme; genel dil devrelerinden büyük ölçüde bağımsız, özelleşmiş bir fronto-parietal akıl yürütme ağını devreye sokar.',
    activeRegions: ['parietal', 'frontal', 'occipital'],
    primaryRegion: 'parietal',
    pulsePaths: [
      ['occipital', 'parietal'],
      ['parietal', 'frontal'],
      ['frontal', 'parietal']
    ],
    translucentCortex: false,
    effectMode: 'focused',
    pulseMode: 'focused',
    camera: { position: [2.25, 1.35, -1.65], target: [0.0, 0.22, -0.08] },
    effects: [
      'Parietal lobdaki iki taraflı intraparietal sulkus (IPS), sayısal büyüklük algısı, oran-orantı ve uzamsal-geometrik ilişkilerin temel işlem merkezidir (Amalric & Dehaene, 2016).',
      'Prefrontal korteks çok adımlı çözüm kurma, ara sonuçları çalışma belleğinde tutma ve hata denetleme süreçlerini koordine eder.',
      'Düzenli problem çözme alana özgü analitik akıcılığı geliştirir; ancak matematik pratiğinin tüm bilişsel alanlara otomatik olarak aktarıldığı (uzak transfer) kesin olarak kanıtlanmamıştır.'
    ],
    practiceTip:
      'Ezber yerine günde 15 dakika farklı çözüm yolları aratan mantık soruları, ispat temelli problemler veya algoritma alıştırmaları çözmek analitik muhakeme pratiğini derinleştirir.',
    quickNote:
      'Matematiksel muhakeme <strong>Parietal lobdaki</strong> sayısal ağ (IPS) ile <strong>Frontal lobun</strong> soyut problem çözme devresini birlikte çalıştırır.',
    references: [
      {
        authors: 'Amalric, M., & Dehaene, S.',
        year: 2016,
        title: 'Origins of the brain networks for advanced mathematics in expert mathematicians',
        journal: 'PNAS, 113(18), 4909–4917',
        doi: '10.1073/pnas.1603205113'
      }
    ]
  },

  {
    id: 'chess',
    shortTitle: 'Satranç ve Strateji',
    badge: 'Görsel-Uzamsal & Planlama Ağı',
    accentColor: '#E58A5E',
    defaultGender: 'female',
    evidenceLevel: 'mixed',
    evidenceNote:
      'Satranç oynarken çalışma belleği, görsel örüntü tanıma ve planlama ağlarının aktifleştiği iyi bilinmektedir; ancak meta-analizler, satrancın ilgisiz akademik becerilere veya genel zekâya doğrudan aktarımına (far transfer) dair kanıtların sınırlı olduğunu göstermektedir.',
    title: 'Satranç ve Strateji Oyunları Beyinde Hangi Ağları Çalıştırır?',
    summary:
      'Hamle olasılıklarını zihinde canlandırmak, taş dizilimlerinden kalıp tanımak ve dürtüsel hamleleri durdurup seçenekleri tartmak; görsel, uzamsal ve yürütücü ağları eşgüdümlü çalıştırır.',
    activeRegions: ['frontal', 'parietal', 'occipital'],
    primaryRegion: 'frontal',
    pulsePaths: [
      ['occipital', 'parietal'],
      ['parietal', 'frontal'],
      ['occipital', 'frontal']
    ],
    translucentCortex: false,
    effectMode: 'focused',
    pulseMode: 'focused',
    camera: { position: [2.15, 0.78, 2.55], target: [0.0, 0.14, 0.12] },
    effects: [
      'Dorsolateral prefrontal korteks çok adımlı hamle planlama, çalışma belleği ve dürtü kontrolünü sürdürür.',
      'Parietal ve oksipital alanlar tahtadaki uzamsal ilişkileri, tehdit hatlarını ve alana özgü taş örüntülerini (chunking) hızla haritalar.',
      'Meta-analizler, satranç eğitiminin satranca özgü becerileri belirgin biçimde geliştirdiğini, ancak genel IQ veya ilgisiz ders başarısına uzak aktarım kanıtının sınırlı olduğunu göstermektedir (Sala & Gobet, 2016).'
    ],
    practiceTip:
      'Hızlı refleks hamleleri yerine 2–3 adım ileriyi sakin biçimde analiz ederek oynamak çalışma belleği ve planlama pratiğini daha verimli kullanmanı sağlar.',
    quickNote:
      'Satranç <strong>Frontal</strong> planlama ile <strong>Parietal–Oksipital</strong> uzamsal ağları çalıştırır; genel zekâya uzak aktarımı ise sınırlı kanıt taşır.',
    references: [
      {
        authors: 'Sala, G., & Gobet, F.',
        year: 2016,
        title: 'Do the benefits of chess instruction transfer to academic and cognitive skills? A meta-analysis',
        journal: 'Educational Research Review, 18, 46–57',
        doi: '10.1016/j.edurev.2016.02.002'
      }
    ]
  },

  {
    id: 'exercise',
    shortTitle: 'Aerobik ve Hareket',
    badge: 'BDNF, Kan Akışı & Hipokampus',
    accentColor: '#5FB5A6',
    defaultGender: 'male',
    evidenceLevel: 'strong',
    evidenceNote:
      'Düzenli orta tempolu aerobik egzersizin bilişsel işlevleri, BDNF düzeylerini ve özellikle yaşlanan yetişkinlerde hipokampus hacminin korunmasını desteklediğine dair randomize kontrollü çalışmalar ve meta-analizler güçlü bilimsel kanıt sunmaktadır.',
    title: 'Düzenli Aerobik Egzersiz Beyni Nasıl Destekler?',
    summary:
      'Tempolu yürüyüş, koşu, yüzme veya bisiklet gibi düzenli aerobik egzersizler; bilişsel sağlık ve nöroplastisite açısından nörobilimde en tutarlı kanıta sahip yaşam alışkanlıklarından biridir.',
    activeRegions: ['limbic', 'cerebellum', 'frontal', 'brainstem'],
    primaryRegion: 'limbic',
    pulsePaths: [
      ['brainstem', 'cerebellum'],
      ['cerebellum', 'frontal'],
      ['limbic', 'frontal']
    ],
    translucentCortex: true,
    effectMode: 'calm',
    calmFactor: 0.72,
    pulseMode: 'vital',
    camera: { position: [2.65, 0.22, 1.85], target: [0.0, -0.06, -0.04] },
    effects: [
      'Meta-analizler, hem akut hem düzenli aerobik egzersizin sinaptik plastisiteyle ilişkili BDNF düzeylerini anlamlı biçimde artırdığını göstermektedir (Szuhany ve ark., 2015).',
      'Randomize kontrollü çalışmalarda 1 yıllık düzenli yürüyüş programının ileri yaş yetişkinlerde ön hipokampus hacmini koruyup uzamsal belleği desteklediği bildirilmiştir (Erickson ve ark., 2011).',
      'Sistematik derlemeler düzenli egzersizin yürütücü işlev, dikkat ve serebellar motor koordinasyonla olumlu ilişkili olduğunu göstermektedir; etkinin büyüklüğü yaş, düzenlilik ve egzersiz yoğunluğuna bağlıdır (Northey ve ark., 2018).'
    ],
    practiceTip:
      'Haftada toplam en az 150 dakika orta tempolu aerobik hareket (ör. günde 25–30 dk tempolu yürüyüş, yüzme veya bisiklet) bilimsel sağlık kılavuzlarıyla uyumludur.',
    quickNote:
      'Düzenli aerobik hareket beyin kan akışını ve <strong>BDNF</strong> düzeyini destekleyerek <strong>Hipokampus</strong> ile <strong>Frontal</strong> ağlara katkı sağlar.',
    references: [
      {
        authors: 'Erickson, K. I., Voss, M. W., Prakash, R. S., et al.',
        year: 2011,
        title: 'Exercise training increases size of hippocampus and improves memory',
        journal: 'PNAS, 108(7), 3017–3022',
        doi: '10.1073/pnas.1015950108'
      },
      {
        authors: 'Northey, J. M., Cherbuin, N., Pumpa, K. L., Smee, D. J., & Rattray, B.',
        year: 2018,
        title: 'Exercise interventions for cognitive function in adults older than 50: a systematic review with meta-analysis',
        journal: 'British Journal of Sports Medicine, 52(3), 154–160',
        doi: '10.1136/bjsports-2016-096587'
      },
      {
        authors: 'Szuhany, K. L., Bugatti, M., & Otto, M. W.',
        year: 2015,
        title: 'A meta-analytic review of the effects of exercise on brain-derived neurotrophic factor',
        journal: 'Journal of Psychiatric Research, 60, 56–64',
        doi: '10.1016/j.jpsychires.2014.10.003'
      }
    ]
  },

  {
    id: 'instrument',
    shortTitle: 'Enstrüman Pratiği',
    badge: 'İşitsel-Motor Entegrasyon',
    accentColor: '#58B4FF',
    defaultGender: 'female',
    evidenceLevel: 'strong',
    evidenceNote:
      'Enstrüman eğitiminin işitsel korteks, motor korteks ve serebellum arasındaki duyu-motor etkileşimini güçlendirdiği çok sayıda çalışmayla desteklenmektedir; müzik dışı genel bilişsel alanlara aktarım ise hâlâ araştırılan ve daha sınırlı kanıtlı bir alandır.',
    title: 'Enstrüman Çalmak İşitsel ve Motor Ağları Nasıl Bütünleştirir?',
    summary:
      'Bir müzik aleti çalmak; anlık işitsel geri bildirim, iki elin hassas motor zamanlaması, nota okuma ve duygusal ifadeyi tek bir duyu-motor döngüde birleştirir.',
    activeRegions: ['temporal', 'cerebellum', 'frontal', 'parietal'],
    primaryRegion: 'cerebellum',
    pulsePaths: [
      ['temporal', 'cerebellum'],
      ['cerebellum', 'frontal'],
      ['parietal', 'frontal'],
      ['temporal', 'frontal']
    ],
    translucentCortex: false,
    effectMode: 'harmonic',
    pulseMode: 'harmonic',
    camera: { position: [2.55, -0.18, -2.25], target: [0.0, -0.08, -0.1] },
    effects: [
      'Temporal işitme korteksi, premotor frontal alanlar ve serebellum arasında gerçek zamanlı ileri-geri işitsel-motor döngü çalıştırır (Zatorre, Chen & Penhune, 2007).',
      'Uzun süreli müzik pratiği işitsel ayrıştırma, ince motor kontrol ve iki yarımküreyi bağlayan beyaz madde liflerinde yapısal-işlevsel uyarlamalarla ilişkilidir (Herholz & Zatorre, 2012).',
      'Parietal lob nota-mekân eşleştirmesini destekler; ancak enstrüman çalmanın doğrudan genel zekâyı artırdığına dair kesin nedensel kanıt bulunmadığı unutulmamalıdır.'
    ],
    practiceTip:
      'Haftada bir gün uzun süre yüklenmek yerine her gün 15–20 dakikalık düzenli pratik, motor korteks ve serebellumda beceri pekişmesini çok daha verimli destekler.',
    quickNote:
      'Enstrüman pratiği <strong>Temporal</strong>, <strong>Frontal</strong>, <strong>Parietal</strong> ve <strong>Serebellum</strong> arasında sıkı bir duyu-motor döngü kurar.',
    references: [
      {
        authors: 'Zatorre, R. J., Chen, J. L., & Penhune, V. B.',
        year: 2007,
        title: 'When the brain plays music: auditory–motor interactions in music perception and production',
        journal: 'Nature Reviews Neuroscience, 8(7), 547–558',
        doi: '10.1038/nrn2152'
      },
      {
        authors: 'Herholz, S. C., & Zatorre, R. J.',
        year: 2012,
        title: 'Musical training as a framework for brain plasticity: behavior, function, and structure',
        journal: 'Neuron, 76(3), 486–502',
        doi: '10.1016/j.neuron.2012.10.011'
      }
    ]
  },

  {
    id: 'deepReading',
    shortTitle: 'Odaklı Okuma',
    badge: 'Okuma Ağı & Anlatı Kavrama',
    accentColor: '#B78CE8',
    defaultGender: 'male',
    evidenceLevel: 'strong',
    evidenceNote:
      'Okuma ediniminin görsel-dilsel kortikal yolları (oksipito-temporal görsel kelime biçimi alanı ve sol dil ağı) yeniden düzenlediği güçlü kanıtlarla gösterilmiştir; kurgu okuma ile empati becerisi arasındaki ilişki ise ağırlıklı olarak korelasyonel ve kısmen deneysel bulgulara dayanır.',
    title: 'Odaklı Kitap Okuma Beyin Bağlantılarını Nasıl Çalıştırır?',
    summary:
      'Bölünmüş kısa bildirimlerden uzak, kesintisiz metin okuma; görsel harf çözümlemesini, semantik dil ağlarını, çalışma belleğini ve anlatı takibini birlikte çalıştırır.',
    activeRegions: ['occipital', 'temporal', 'frontal', 'limbic'],
    primaryRegion: 'occipital',
    pulsePaths: [
      ['occipital', 'temporal'],
      ['temporal', 'frontal'],
      ['temporal', 'limbic']
    ],
    translucentCortex: true,
    effectMode: 'harmonic',
    pulseMode: 'harmonic',
    camera: { position: [2.45, 0.38, -2.35], target: [0.0, 0.02, -0.12] },
    effects: [
      'Okuma pratiği oksipital görsel alanlarla sol oksipito-temporal “görsel kelime biçimi alanı” (VWFA) ve temporal dil merkezleri arasındaki iletişimi hızlandırır (Dehaene ve ark., 2015).',
      'Hikâye ve karakterlerin niyetlerini izlemek, medial prefrontal korteks ve temporoparietal kavşak gibi sosyal biliş (zihin kuramı) ağlarıyla örtüşen bölgeleri aktive eder (Mar, 2011).',
      'Sakin ve kesintisiz okuma süresi, anlamsal belleği (hipokampus-temporal hat) beslerken dikkat bölünmesini azaltmaya yardımcı olur.'
    ],
    practiceTip:
      'Günde 20–30 dakika bildirimlerden uzak kâğıt kitap okumak, bölünmüş dikkat alışkanlığı yerine kesintisiz odaklanma pratiğini destekler.',
    quickNote:
      'Odaklı okuma <strong>Oksipital–Temporal</strong> dil hattını ve <strong>Frontal</strong> anlatı-odak ağını kesintisiz biçimde çalıştırır.',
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
    ]
  },

  {
    id: 'sleep',
    shortTitle: 'Kaliteli Uyku',
    badge: 'Bellek Pekiştirme & Denge',
    accentColor: '#8295E8',
    defaultGender: 'female',
    evidenceLevel: 'strong',
    evidenceNote:
      'Uykunun hipokampus-neokorteks bellek pekiştirmesindeki ve ertesi gün dikkat performansındaki rolü insan deneyleriyle güçlü biçimde kanıtlanmıştır; metabolik atık temizliği (glimfatik sistem) ise öncelikle hayvan modellerinde gösterilmiş olup insan beynindeki mekanizmaları aktif olarak araştırılmaktadır.',
    title: 'Kaliteli Uyku Beyni Nasıl Yeniler ve Öğrenmeyi Pekiştirir?',
    summary:
      'Uyku pasif bir kapanma değil; gün boyu öğrenilen bilgilerin uzun süreli belleğe aktarıldığı, sinaptik dengenin korunduğu ve duygusal tepkiselliğin düzenlendiği aktif bir biyolojik süreçtir.',
    activeRegions: ['limbic', 'frontal', 'brainstem'],
    primaryRegion: 'limbic',
    pulsePaths: [
      ['brainstem', 'limbic'],
      ['limbic', 'frontal']
    ],
    translucentCortex: true,
    effectMode: 'calm',
    calmFactor: 0.85,
    pulseMode: 'vital',
    camera: { position: [2.55, 0.25, 1.95], target: [0.0, -0.05, 0.0] },
    effects: [
      'Derin yavaş-dalga (NREM) uykusunda hipokampus gün içindeki öğrenme izlerini yeniden aktive ederek neokorteksteki uzun süreli bellek ağlarına pekiştirir (Rasch & Born, 2013).',
      'Kemirgen modellerinde uyku sırasında hücreler arası alanın genişleyerek metabolik atıkların (glimfatik) temizliğini hızlandırdığı gösterilmiştir; insanlardaki ayrıntılı işleyiş hâlâ araştırılmaktadır (Xie ve ark., 2013).',
      'Yeterli uyku prefrontal korteks ile amigdala arasındaki duygusal dengeyi ve ertesi günkü karar/dikkat performansını korur.'
    ],
    practiceTip:
      'Yetişkinler için düzenli 7–9 saat uyku, benzer yatış-kalkış saatleri ve uykudan önce parlak ekran ışığını azaltmak öğrenme ve bellek pekiştirmenin temel koşuludur.',
    quickNote:
      'Uyku sırasında <strong>Hipokampus</strong> öğrenilenleri pekiştirir; <strong>Frontal</strong> ve <strong>Beyin sapı</strong> ağları ertesi güne hazırlanır.',
    references: [
      {
        authors: 'Rasch, B., & Born, J.',
        year: 2013,
        title: "About sleep's role in memory",
        journal: 'Physiological Reviews, 93(2), 681–766',
        doi: '10.1152/physrev.00032.2012'
      },
      {
        authors: 'Xie, L., Kang, H., Xu, Q., et al.',
        year: 2013,
        title: 'Sleep drives metabolite clearance from the adult brain',
        journal: 'Science, 342(6156), 373–377',
        doi: '10.1126/science.1241224'
      }
    ]
  }
];

const BRAIN_GROWTH_EN_TEXT = {
  language: {
    shortTitle: 'Language Learning',
    badge: 'Language Net & Plasticity',
    evidenceNote:
      'Neuroimaging strongly links second-language learning with structural and functional changes in left fronto-temporal language tracts; however, broad adult “bilingual executive-function advantages” show mixed or null results in large meta-analyses.',
    title: 'How Does Language Learning Shape Brain Networks?',
    summary:
      'Acquiring a new language intensively engages auditory-verbal memory, phonological decoding, and speech-production networks. Outcomes vary by age, exposure, and practice intensity.',
    effects: [
      'Practice-related neuroplastic adaptations appear across left inferior frontal (Broca), superior temporal (Wernicke), and connecting white-matter pathways (Li et al., 2014).',
      'Selecting words across two languages recruits Prefrontal attention control, though generalized non-verbal executive transfer shows mixed meta-analytic evidence in adults (Lehtonen et al., 2018).',
      'Repeated engagement of inferior parietal and lexical memory hubs supports lasting language proficiency, with notable individual variability.'
    ],
    practiceTip:
      'Using new words aloud in full sentences for 15–20 minutes daily with spaced repetition reliably strengthens verbal retention.',
    quickNote:
      'Language learning engages <strong>Temporal–Frontal</strong> language tracts, while broader non-verbal executive transfer shows mixed evidence.'
  },

  mathLogic: {
    shortTitle: 'Math & Logic',
    badge: 'Analytical & Abstract Reasoning',
    evidenceNote:
      'fMRI studies provide strong evidence that mathematical reasoning engages a specialized fronto-parietal network distinct from general language circuits; benefits are best understood as domain-specific analytical fluency rather than guaranteed general IQ gains.',
    title: 'How Does the Brain Process Math and Logical Reasoning?',
    summary:
      'Quantitative relations, abstract symbols, and multi-step deduction recruit a specialized fronto-parietal reasoning network largely distinct from everyday language circuits.',
    effects: [
      'The bilateral intraparietal sulcus (IPS) in the Parietal lobe serves as a core hub for numerical magnitude, proportions, and spatial-geometric relations (Amalric & Dehaene, 2016).',
      'The Prefrontal cortex coordinates multi-step problem solving, working-memory maintenance, and error monitoring.',
      'Regular practice builds domain-specific analytical fluency, while automatic far-transfer to unrelated cognitive domains is not conclusively established.'
    ],
    practiceTip:
      'Spending 15 minutes a day on logic puzzles, proof-style problems, or algorithmic reasoning engages analytical networks deeper than rote memorization.',
    quickNote:
      'Mathematical reasoning pairs the <strong>Parietal</strong> numerical hub (IPS) with <strong>Frontal</strong> abstract problem-solving circuits.'
  },

  chess: {
    shortTitle: 'Chess & Strategy',
    badge: 'Visuospatial & Planning Net',
    evidenceNote:
      'Chess clearly recruits working memory, visuospatial tracking, and expert pattern recognition; however, meta-analyses indicate that far-transfer to unrelated academic skills or general intelligence has limited and mixed evidence.',
    title: 'Which Brain Networks Do Chess and Strategy Engage?',
    summary:
      'Visualizing candidate moves, recognizing piece configurations, and inhibiting impulsive choices coordinate visual, spatial, and executive-control circuits.',
    effects: [
      'The dorsolateral Prefrontal cortex supports multi-step planning, working memory, and response inhibition.',
      'Parietal and Occipital regions map board geometry, lines of threat, and domain-specific pattern chunks.',
      'Meta-analyses show chess strongly improves chess-specific reasoning, whereas evidence for far-transfer to general IQ or unrelated school achievement remains limited (Sala & Gobet, 2016).'
    ],
    practiceTip:
      'Unrushed games where you calmly evaluate 2–3 moves ahead engage working memory and planning far better than rapid reflex play.',
    quickNote:
      'Chess recruits <strong>Frontal</strong> planning and <strong>Parietal–Occipital</strong> spatial maps; evidence for general-IQ far transfer is limited.'
  },

  exercise: {
    shortTitle: 'Aerobic Movement',
    badge: 'BDNF, Blood Flow & Hippocampus',
    evidenceNote:
      'Randomized controlled trials and meta-analyses provide strong support that regular moderate aerobic exercise supports BDNF levels, cognitive function, and preservation of hippocampal volume in older adults.',
    title: 'How Does Regular Aerobic Exercise Support the Brain?',
    summary:
      'Brisk walking, running, swimming, or cycling are among the most consistently evidence-backed habits for supporting brain health and neuroplasticity across the lifespan.',
    effects: [
      'Meta-analyses show both acute and regular aerobic exercise significantly elevate BDNF, a protein linked with synaptic plasticity (Szuhany et al., 2015).',
      'In a landmark 1-year RCT in older adults, regular aerobic walking preserved and modestly increased anterior Hippocampal volume alongside spatial memory gains (Erickson et al., 2011).',
      'Systematic reviews link regular exercise with executive-function and cerebellar coordination benefits, modulated by age, adherence, and intensity (Northey et al., 2018).'
    ],
    practiceTip:
      'At least 150 minutes per week of moderate aerobic movement (such as 25–30 minutes of brisk walking, cycling, or swimming) aligns with clinical guidelines.',
    quickNote:
      'Regular aerobic movement supports cerebral blood flow and <strong>BDNF</strong>, benefiting <strong>Hippocampal</strong> and <strong>Frontal</strong> health.'
  },

  instrument: {
    shortTitle: 'Instrument Practice',
    badge: 'Auditory-Motor Integration',
    evidenceNote:
      'Neuroimaging strongly supports auditory-motor and cerebellar plasticity from instrument training, whereas causal far-transfer to unrelated non-musical skills remains actively debated.',
    title: 'How Does Playing an Instrument Integrate Auditory and Motor Networks?',
    summary:
      'Playing an instrument unites real-time auditory feedback, fine bimanual timing, notation decoding, and emotional expression inside one tight sensorimotor loop.',
    effects: [
      'Creates a real-time feed-forward and feedback loop linking Temporal auditory cortex, Frontal premotor areas, and the Cerebellum (Zatorre, Chen & Penhune, 2007).',
      'Sustained musical training is associated with functional and structural adaptations in auditory discrimination, fine motor control, and interhemispheric tracts (Herholz & Zatorre, 2012).',
      'Parietal circuits map finger placement and notation space; direct causal increases in general intelligence remain unproven.'
    ],
    practiceTip:
      'Short daily sessions of 15–20 minutes consolidate motor-cerebellar skills far more effectively than infrequent marathon sessions.',
    quickNote:
      'Instrument practice synchronizes <strong>Temporal</strong>, <strong>Frontal</strong>, <strong>Parietal</strong>, and <strong>Cerebellar</strong> sensorimotor loops.'
  },

  deepReading: {
    shortTitle: 'Focused Reading',
    badge: 'Reading Net & Narrative Comprehension',
    evidenceNote:
      'Neuroimaging provides strong evidence that reading reshapes occipito-temporal word-recognition pathways and language tracts; links between fiction reading and real-world empathy remain primarily correlational and actively studied.',
    title: 'How Does Focused Reading Engage Brain Networks?',
    summary:
      'Sustained reading free from rapid notifications recruits visual word decoding, semantic language pathways, working memory, and narrative comprehension together.',
    effects: [
      'Literacy practice streamlines communication between Occipital visual cortex, the left occipito-temporal visual word form area (VWFA), and Temporal language hubs (Dehaene et al., 2015).',
      'Tracking story arcs and characters’ intentions recruits medial Prefrontal and temporoparietal social-cognition networks (Mar, 2011).',
      'Uninterrupted reading supports semantic memory encoding (Hippocampus–Temporal pathways) while reducing attentional fragmentation.'
    ],
    practiceTip:
      'Reading a paper book for 20–30 minutes daily away from phone notifications practices sustained, undivided focus.',
    quickNote:
      'Focused reading engages the <strong>Occipital–Temporal</strong> reading network alongside <strong>Frontal</strong> comprehension and attention circuits.'
  },

  sleep: {
    shortTitle: 'Quality Sleep',
    badge: 'Memory Consolidation & Balance',
    evidenceNote:
      'Human studies strongly confirm sleep’s role in hippocampal–neocortical memory consolidation and next-day attention; glymphatic metabolite clearance is well-documented in rodent models and remains an active frontier in human research.',
    title: 'How Does Quality Sleep Restore the Brain and Consolidate Memory?',
    summary:
      'Sleep is an active biological phase in which daily learning is consolidated into long-term memory, synaptic balance is recalibrated, and next-day cognitive clarity is restored.',
    effects: [
      'During slow-wave NREM sleep, the Hippocampus reactivates recent learning traces to consolidate them into long-term neocortical networks (Rasch & Born, 2013).',
      'Animal models show expanded interstitial space and accelerated glymphatic metabolite clearance during sleep; exact human mechanisms continue to be studied (Xie et al., 2013).',
      'Adequate sleep preserves Prefrontal–Amygdala emotional balance and next-day attention and decision quality.'
    ],
    practiceTip:
      'Consistent 7–9 hours of sleep for adults, regular bedtimes, and dimming bright screens before bed are foundational for learning and memory.',
    quickNote:
      'During quality sleep, the <strong>Hippocampus</strong> consolidates memories while <strong>Frontal</strong> and <strong>Brainstem</strong> networks restore balance.'
  }
};

export const BRAIN_GROWTH_DATA_EN = BRAIN_GROWTH_DATA.map((item) => ({
  ...item,
  ...BRAIN_GROWTH_EN_TEXT[item.id]
}));

export function getBrainGrowthData(lang = 'tr') {
  return lang === 'en' ? BRAIN_GROWTH_DATA_EN : BRAIN_GROWTH_DATA;
}
