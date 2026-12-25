/**
 * lobesData.js
 * ------------------------------------------------------------
 * Beynin 7 ana bölgesinin anatomik adları, renk kimliği,
 * görevleri, günlük hayattaki karşılıkları ve kamera odak açıları.
 */

export const LOBES_DATA = {
  frontal: {
    id: 'frontal',
    name: 'Frontal Lob',
    latinName: 'Lobus frontalis',
    roleTag: 'Yönetim & Karar Merkezi',
    colorDark: '#E58A5E',
    colorLight: '#C9633B',
    summary:
      'Alnın hemen arkasında yer alan frontal lob, beynin “yönetim kurulu”dur. Plan yapmanı, dikkatini toplamanı, dürtülerini kontrol etmeni ve istemli hareketleri başlatmanı sağlar.',
    functions: [
      'Odaklanma, problem çözme ve stratejik planlama (Prefrontal Korteks)',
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
    latinName: 'Cerebellum',
    roleTag: 'Denge, Ritim & Hassas Hareket',
    colorDark: '#DE7181',
    colorLight: '#BC4759',
    summary:
      'Arka alt kısımda sıkı katmanlarla yerleşen serebellum, beynin hacminin yalnızca %10’unu kaplasa da tüm nöronların yarısından fazlasını barındırır. Hareketleri akıcı ve ritmik kılar.',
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
    latinName: 'Truncus encephali',
    roleTag: 'Yaşamsal Otopilot',
    colorDark: '#C48F69',
    colorLight: '#9A643F',
    summary:
      'Beyni omuriliğe bağlayan bu kadim yapı, sen hiç düşünmeden nefes almanı, kalbinin düzenli atmasını ve uyanıklık seviyenin dengelenmesini sağlayan yaşamsal otopilottur.',
    functions: [
      'Solunum, kalp hızı ve kan basıncının otomatik düzenlenmesi',
      'Uyku-uyanıklık döngüsü ve dikkat açıklığı (Retiküler aktive edici sistem)',
      'Yutkunma, öksürme ve ani irkilme gibi koruyucu refleksler'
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
    latinName: 'Systema limbicum',
    roleTag: 'Duygu, Hafıza & Ödül Çekirdeği',
    colorDark: '#54B4FF',
    colorLight: '#2476CC',
    summary:
      'Beynin tam kalbinde yer alan limbik sistem (Amigdala, Hipokampus, Talamus ve Singulat korteks), deneyimlerine duygusal anlam yükler ve önemli anıları uzun süreli belleğe işler.',
    functions: [
      'Amigdala: Duygusal önem, korku/tehdit alarmı ve yoğun heyecan tepkisi',
      'Hipokampus: Kısa süreli deneyimleri kalıcı anılara ve mekân haritasına dönüştürme',
      'Ödül ve motivasyon devreleri (Dopamin yanıtı ve keyif alma)'
    ],
    dailySign:
      'Eski bir koku ya da melodi duyduğunda yıllar öncesindeki bir anın bir anda tüm duygusuyla canlanması, limbik sistemin koku/ses ve hafızayı doğrudan bağlamasıdır.',
    dailyTip:
      'Kaliteli uyku hipokampusun gün içi anıları sağlamlaştırması için şarttır; düzenli hareket ise amigdalanın stres hassasiyetini dengeler.',
    camera: {
      position: [2.25, 0.42, 1.9],
      target: [0.0, 0.06, 0.0]
    },
    needsTranslucentCortex: true
  }
};

export const LOBES_ORDER = [
  'frontal',
  'parietal',
  'temporal',
  'occipital',
  'cerebellum',
  'brainstem',
  'limbic'
];
