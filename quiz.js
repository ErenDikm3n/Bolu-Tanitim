/* ==========================================================================
   BOLU QUIZI — oyun motoru
   Sorular quiz-sorular.js dosyasında; bölüme yaklaşınca yüklenir.
   Çizimler assets/images/quiz/ içinde. Dil, <html lang> değerini izler.
   Kapışma: paylaşılan bağlantıdaki ?meydan=… yalnızca puanı ve soruları taşır.
   ========================================================================== */
(() => {
  "use strict";

  const kok = document.getElementById("quiz-oyun");
  if (!kok) return;

  const GORSEL = "assets/images/";
  const CIZIM = GORSEL + "quiz/";
  const KAYIT = "bolu_quiz_v1";
  const KAPISMA = "bolu_quiz_kapisma"; /* oynanan soru takımları ve puanlar, yalnız bu tarayıcıda */
  const SORU_SAYISI = 10;
  const BOT = 66; /* sürgüdeki botun genişliği, quiz.css ile aynı */

  /* Geyiğin dört duruşu: görsel ölçüsü, şapkanın oturduğu nokta ve gözler (piksel) */
  const DURUS = {
    1: { w: 349, h: 430, bas: [150, 140, -1], goz: [125, 180, 197, 173] },
    2: { w: 282, h: 435, bas: [131, 142, 5], goz: [79, 179, 151, 188] },
    3: { w: 401, h: 431, bas: [197, 139, -6], goz: [178, 182, 253, 175] },
    4: { w: 436, h: 432, bas: [229, 138, 5], goz: [174, 177, 246, 187] }
  };
  /* Şapkalar: [büyüklük, aşağı kaydırma] */
  const SAPKA = { kasif: [0.8, 0], kasket: [0.86, 4], asci: [0.8, 0], bere: [0.84, 4], parti: [0.7, 0], tac: [1, 8] };

  const BAGLANTI = {
    gol: "#gezilecek-yerler", ilce: "#kesfet-bolu", yemek: "#mutfak", tarih: "#tarih",
    festival: "#festivaller", spor: "#spor", doga: "#gezilecek-yerler"
  };

  const METIN = {
    tr: {
      baslik: "Bolulu musun,<br>yoldan geçen misin?",
      giris: "On kısa soru, iki dakika. Bolu’yu ne kadar tanıdığını birlikte görelim.",
      hosgeldin: "Ben Ayvaz!<br>Çay hazır.",
      basla: "Hadi başlayalım", bekle: "Sorular geliyor…", devam: "Devam", bitir: "Sonucu gör", cevapla: "Cevapla",
      dogruMu: "Sence bu bilgi doğru mu?", dogru: "Doğru", yanlis: "Yanlış",
      sen: "Sen: ", temsili: "Temsili", surgu: "Tahminini seç",
      gonder: "Arkadaşına gönder", kopyalandi: "Bağlantı kopyalandı", kopyalanmadi: "Kopyalanamadı", tekrar: "Tekrar oyna",
      hata: "Sorular yüklenemedi. Sayfayı yenileyip tekrar dener misin?",
      dusun: ["Acele etme, iyi düşün.", "Bakalım bunu bilecek misin?", "İlk aklına gelen ne?", "Sana güveniyorum.", "Güzel soru, değil mi?", "Çayından bir yudum al, düşün.", "Ben de düşünüyorum.", "Kolay gibi duruyor, dikkat et.", "Cevabı biliyorum ama söylemem!"],
      son: "Son soru, hazır mısın?",
      bildi: {
        genel: ["Doğru, tebrikler!", "Harika, aynen öyle!", "Çok güzel bildin!", "Tam isabet!", "Çok iyi gidiyorsun!", "Doğru, çaylar benden!", "Buraları iyi biliyorsun!", "Bravo, doğru cevap!"],
        yakin: ["Çok iyi, keskin gözlüsün!"],
        gol: ["Rehberliği sana bırakıyorum!"], ilce: ["Bolu haritası ezberinde!"], yemek: ["Eline sağlık, doğru bildin!", "Afiyet olsun, doğru cevap!"],
        tarih: ["Tarih notun pekiyi!"], festival: ["Kutlama zamanı, doğru!"], spor: ["Gol! Doğru cevap."], doga: ["Orman seninle gurur duyuyor!"]
      },
      bilemedi: {
        genel: ["Az kaldı!", "Güzel tahmindi ama değil.", "Bunu çok kişi karıştırıyor.", "Önemli değil, artık biliyoruz.", "Sıradaki senin olsun!", "Şaşırtıcı, değil mi?", "Ben de sonradan öğrenmiştim.", "Olsun, bu da aklımızda kalır."],
        yakin: ["Yakından bakınca zor oluyor."],
        gol: ["Göller biraz karıştı."], ilce: ["Yolu biraz şaşırdık."], yemek: ["Tarifte küçük bir sürpriz var."],
        tarih: ["Tarih bazen şaşırtır."], festival: ["Bu biraz zor bir soruydu."], spor: ["Top direkten döndü!"], doga: ["Ormanda iz sürmek zordur."]
      },
      rutbe: ["Has Bolulu", "Hafta sonu Bolulusu", "Mola misafiri", "Yoldan geçen"],
      skor: (n) => (n === 10 ? "10’da 10! Hepsini bildin." : n === 0 ? "Bu sefer hiç bilemedin, ama artık on yeni bilgin var." : `10’da ${n} bildin.`),
      iyi: { gol: "Gölleri çok iyi tanıyorsun.", ilce: "İlçeleri çok iyi tanıyorsun.", yemek: "Bolu mutfağını çok iyi tanıyorsun.", tarih: "Bolu tarihini çok iyi biliyorsun.", festival: "Festivalleri ve hediyelikleri çok iyi biliyorsun.", spor: "Bolu sporunu çok iyi biliyorsun.", doga: "Bolu’nun doğasını çok iyi tanıyorsun." },
      zayif: { gol: ["Göllere", " bir daha uğra, seni bekliyorlar."], ilce: ["İlçelere", " bir göz at, keşfedecek yerler var."], yemek: ["Bolu mutfağına", " bir göz at, ama aç karnına bakma."], tarih: ["Bolu tarihine", " bir göz at, çok güzel hikâyeler var."], festival: ["Festivallere", " bir göz at, belki birinde buluşuruz."], spor: ["Bolu sporuna", " bir göz at, seni şaşırtabilir."], doga: ["Doğa rotalarına", " bir göz at, ormanda görüşürüz."] },
      kapanis: ["Anahtar sende, şehir senin.", "Çay demli, buyur otur.", "Çayını iç, bir tur daha atalım.", "Bir çay içelim, sonra yine dene."],
      paylas: (n, r) => `Bolu Quizi’nde 10’da ${n} yaptım, unvanım “${r}”. Aynı soruları sen de çöz, bakalım ${n === 10 ? "bana yetişebilecek misin" : "beni geçebilecek misin"}?`,
      kapisma: {
        davet: (n) => (n === 10 ? "Arkadaşın hepsini bildi, yetişebilir misin?" : n === 0 ? "Arkadaşın hiç bilemedi, sıra sende!" : `Arkadaşın 10’da ${n} yaptı, geçebilir misin?`),
        davetAlt: "Onun çözdüğü on soru şimdi sende. Sonunda puanlarınızı yan yana görelim.",
        davetBalon: "Ben Ayvaz!<br>Hakem benim.", davetDugme: "Kapışmaya başla",
        kendin: "Kapışma bağlantın hazır", kendinAlt: (n) => `Bunu sen gönderdin. Arkadaşın açınca 10’da ${n} yaptığını görecek ve aynı soruları çözecek.`,
        kendinDugme: "Yeni oyun başlat", rovans: "Rövanşa başla", rovansAlt: "Bu soruları ikiniz de çözdünüz. Yeni sorularla rövanşa var mısın?",
        sonuc: ["Arkadaşını geçtin!", "Berabere kaldınız!", "Bu sefer arkadaşın önde"], sen: "Sen", o: "Arkadaşın",
        gonder: "Sonucu gönder",
        paylas: [(n, m) => `Bolu Quizi’nde seni geçtim! Ben 10’da ${n}, sen ${m} yaptın. Rövanşa var mısın?`, (n) => `Bolu Quizi’nde berabere kaldık, ikimiz de 10’da ${n} yaptık. Rövanşa var mısın?`, (n, m) => `Bolu Quizi’nde bu sefer sen kazandın. Ben 10’da ${n}, sen ${m} yaptın. Rövanş isterim!`]
      },
      sayac: (n) => `${n} / 10`, sayacOku: (n) => `10 sorudan ${n}.`,
      birim: (v, b) => (b === "%" ? "%" + v : b === "km" ? v + " km" : b === "m" ? v.toLocaleString("tr-TR") + " m" : String(v))
    },
    en: {
      baslik: "Are you a local,<br>or just passing through?",
      giris: "Ten short questions, two minutes. Let’s see how well you know Bolu.",
      hosgeldin: "I’m Ayvaz!<br>Tea is ready.",
      basla: "Let’s start", bekle: "Getting the questions…", devam: "Continue", bitir: "See my result", cevapla: "Answer",
      dogruMu: "Do you think this is true?", dogru: "True", yanlis: "False",
      sen: "You: ", temsili: "Illustrative", surgu: "Pick your guess",
      gonder: "Send to a friend", kopyalandi: "Link copied", kopyalanmadi: "Couldn’t copy", tekrar: "Play again",
      hata: "The questions didn’t load. Please refresh the page and try again.",
      dusun: ["Take your time.", "Let’s see if you know this one.", "What comes to mind first?", "I believe in you.", "Good question, isn’t it?", "Have a sip of tea and think.", "I’m thinking too.", "It looks easy, but be careful.", "I know the answer, but I won’t tell!"],
      son: "Last question, ready?",
      bildi: {
        genel: ["Correct, well done!", "Great, exactly right!", "Nicely done!", "Spot on!", "You’re doing really well!", "Right! Tea is on me.", "You know your way around!", "Bravo, right answer!"],
        yakin: ["Great, you have sharp eyes!"],
        gol: ["You can be the guide!"], ilce: ["You know the map by heart!"], yemek: ["My compliments to the chef!", "Delicious, right answer!"],
        tarih: ["Top marks in history!"], festival: ["Time to celebrate, correct!"], spor: ["Goal! Right answer."], doga: ["The forest is proud of you!"]
      },
      bilemedi: {
        genel: ["So close!", "Good guess, but no.", "Many people mix this up.", "No problem, now we know.", "The next one is yours!", "Surprising, isn’t it?", "I learned this late too.", "That’s one to remember."],
        yakin: ["It’s hard from up close."],
        gol: ["The lakes got a bit mixed up."], ilce: ["We took a wrong turn."], yemek: ["The recipe has a little surprise."],
        tarih: ["History can surprise you."], festival: ["That was a tricky one."], spor: ["Off the post!"], doga: ["Tracking in the forest is hard."]
      },
      rutbe: ["True Local", "Weekend Local", "Rest-Stop Guest", "Passing Through"],
      skor: (n) => (n === 10 ? "10 out of 10! You knew them all." : n === 0 ? "None this time, but now you know ten new things." : `You got ${n} out of 10.`),
      iyi: { gol: "You know the lakes very well.", ilce: "You know the districts very well.", yemek: "You know Bolu’s cuisine very well.", tarih: "You know Bolu’s history very well.", festival: "You know the festivals and gifts very well.", spor: "You know Bolu’s sports very well.", doga: "You know Bolu’s nature very well." },
      zayif: { gol: ["Visit the lakes", " again, they’re waiting for you."], ilce: ["Take a look at the districts", ", there’s more to discover."], yemek: ["Take a look at the cuisine", ", but not on an empty stomach."], tarih: ["Take a look at the history", ", it’s full of good stories."], festival: ["Take a look at the festivals", ", maybe we’ll meet at one."], spor: ["Take a look at the sports", ", they may surprise you."], doga: ["Take a look at the nature routes", ", see you in the forest."] },
      kapanis: ["Here are the keys to the city.", "The tea is ready, have a seat.", "Finish your tea and let’s go again.", "Let’s have some tea, then try again."],
      paylas: (n, r) => `I got ${n} out of 10 on the Bolu Quiz and earned the title “${r}”. Try the same questions and see if you can ${n === 10 ? "match" : "beat"} me!`,
      kapisma: {
        davet: (n) => (n === 10 ? "Your friend knew them all. Can you match that?" : n === 0 ? "Your friend got none. Your turn!" : `Your friend got ${n} out of 10. Can you beat that?`),
        davetAlt: "You’ll get the same ten questions. Then we’ll put your scores side by side.",
        davetBalon: "I’m Ayvaz!<br>I’ll keep score.", davetDugme: "Take the challenge",
        kendin: "Your challenge link is ready", kendinAlt: (n) => `You sent this one. Your friend will see your ${n} out of 10 and get the same questions.`,
        kendinDugme: "Start a new game", rovans: "Start a rematch", rovansAlt: "You’ve both played these questions. Ready for a rematch with new ones?",
        sonuc: ["You beat your friend!", "It’s a tie!", "Your friend wins this one"], sen: "You", o: "Your friend",
        gonder: "Send the result",
        paylas: [(n, m) => `I beat you on the Bolu Quiz! I got ${n} out of 10 and you got ${m}. Ready for a rematch?`, (n) => `We tied on the Bolu Quiz with ${n} out of 10 each. Ready for a rematch?`, (n, m) => `You win this time on the Bolu Quiz. I got ${n} out of 10 and you got ${m}. I want a rematch!`]
      },
      sayac: (n) => `${n} / 10`, sayacOku: (n) => `Question ${n} of 10.`,
      birim: (v, b) => (b === "%" ? v + "%" : b === "km" ? v + " km" : b === "m" ? v.toLocaleString("en-US") + " m" : String(v))
    }
  };

  const dil = () => (document.documentElement.lang === "en" ? "en" : "tr");
  const T = () => METIN[dil()];
  const rast = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];
  const karistir = (dizi) => {
    const d = dizi.slice();
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  };

  /* ---------------- Soru seçimi ---------------- */
  function gorulenler() {
    try {
      const v = JSON.parse(localStorage.getItem(KAYIT));
      return Array.isArray(v) ? v : [];
    } catch { return []; }
  }

  function gorulduYaz(liste) {
    try { localStorage.setItem(KAYIT, JSON.stringify(liste)); } catch { /* gizli sekme: sorun değil */ }
  }

  const fotolar = (s) => s.ciftFoto || [s.foto];

  /* Konulara dengeli dağıtır; aynı bilgiyi soran veya aynı fotoğrafı kullanan iki soruyu bir oyuna koymaz */
  function sec(havuz, adet, secili) {
    const say = {}, toplam = {}, grupKalan = {};
    havuz.forEach((s) => {
      toplam[s.konu] = (toplam[s.konu] || 0) + 1;
      if (s.grup) grupKalan[s.grup] = (grupKalan[s.grup] || 0) + 1;
    });
    let kalan = karistir(havuz);
    while (secili.length < adet && kalan.length) {
      const ayriBilgi = kalan.filter((s) => !s.grup || !secili.some((x) => x.grup === s.grup));
      const ayriFoto = ayriBilgi.filter((s) => !secili.some((x) => fotolar(x).some((f) => fotolar(s).includes(f))));
      const uygun = ayriFoto.length ? ayriFoto : ayriBilgi.length ? ayriBilgi : kalan;
      const puan = (s) => toplam[s.konu] / ((say[s.konu] || 0) + 1) + (s.grup ? grupKalan[s.grup] : 1) * 0.6;
      const enIyi = uygun.reduce((a, b) => (puan(b) > puan(a) ? b : a));
      secili.push(enIyi);
      say[enIyi.konu] = (say[enIyi.konu] || 0) + 1;
      kalan = kalan.filter((s) => s !== enIyi);
    }
    return secili;
  }

  /* Kolaydan zora gider, aynı oyun türünü mümkünse arka arkaya getirmez */
  function sirala(sorular) {
    const kalan = sorular.map((s) => ({ s, k: s.zor + Math.random() * 1.2 })).sort((a, b) => a.k - b.k).map((x) => x.s);
    const sira = [];
    while (kalan.length) {
      const onceki = sira.length ? sira[sira.length - 1].tur : "";
      const say = {};
      kalan.forEach((s) => { say[s.tur] = (say[s.tur] || 0) + 1; });
      const cok = Object.keys(say).reduce((a, b) => (say[b] > say[a] ? b : a));
      let i = say[cok] > kalan.length - say[cok] && cok !== onceki
        ? kalan.findIndex((s) => s.tur === cok)
        : kalan.findIndex((s) => s.tur !== onceki);
      if (i < 0) i = 0;
      sira.push(kalan.splice(i, 1)[0]);
    }
    return sira;
  }

  /* ---------------- Arkadaşla kapışma ---------------- */
  /* Bağlantı: puan (0-9, a=10) + oyunun rastgele imi + 10 sorunun üçer harflik kısa adı.
     Kısa ad sorunun id'sinden çıkar; soruların yeri değişse de eski bağlantılar çalışır. */
  const kisaAd = (id) => {
    let h = 2166136261;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return (h % 46656).toString(36).padStart(3, "0");
  };
  const meydan = (() => {
    const m = /^([0-9a])([0-9a-z]{3})((?:[0-9a-z]{3}){10})$/.exec(new URLSearchParams(location.search).get("meydan") || "");
    return m && { n: parseInt(m[1], 36), im: m[2], takim: m[3] };
  })();
  let rakip = null; /* oynanan kapışmada arkadaşın puanı */
  let im = "";

  function oynananlar() {
    try {
      const v = JSON.parse(localStorage.getItem(KAPISMA));
      return Array.isArray(v) ? v.filter((x) => x && typeof x.t === "string" && Number.isInteger(x.n)) : [];
    } catch { return []; }
  }

  function meydanSorulari() {
    if (!meydan || !window.BOLU_QUIZ) return null;
    const sorular = meydan.takim.match(/.{3}/g).map((k) => window.BOLU_QUIZ.find((s) => kisaAd(s.id) === k));
    return sorular.every(Boolean) && new Set(sorular).size === SORU_SAYISI ? sorular : null;
  }

  /* Bağlantıyla gelene ne gösterilsin: davet | kendin | rovans, bağlantı yoksa ya da bozuksa null */
  function meydanDurumu() {
    /* Sorular inene kadar bağlantı doğru sayılır, karşılama beklemesin */
    if (!meydan || (window.BOLU_QUIZ && !meydanSorulari())) return null;
    const eski = oynananlar().filter((x) => x.t === meydan.takim);
    if (eski.some((x) => x.im === meydan.im)) return { tur: "kendin", n: meydan.n };
    return eski.length ? { tur: "rovans", n: eski[eski.length - 1].n, m: meydan.n } : { tur: "davet", n: meydan.n };
  }

  const kazanan = (n, m) => (n > m ? 0 : n === m ? 1 : 2);
  const takimKodu = () => oyun.map((o) => kisaAd(o.s.id)).join("");

  function oyunuYaz() {
    im = Math.floor(Math.random() * 46656).toString(36).padStart(3, "0");
    try { localStorage.setItem(KAPISMA, JSON.stringify(oynananlar().concat({ t: takimKodu(), n: puan(), im }).slice(-30))); } catch { /* gizli sekme: sorun değil */ }
  }

  function skorHtml(n, m) {
    const k = T().kapisma, w = kazanan(n, m);
    return `<div class="q-skor"><div${w === 0 ? ' class="onde"' : ""}><span>${k.sen}</span> <b>${n}</b></div><div${w === 2 ? ' class="onde"' : ""}><span>${k.o}</span> <b>${m}</b></div></div>`;
  }

  const oyunKur = (sorular) => sorular.map((s) => ({
    s,
    sira: s.tur === "sec" || s.tur === "yakin" ? karistir([0, 1, 2, 3]) : s.tur === "ikili" ? karistir([0, 1]) : null,
    secim: s.tur === "tahmin" ? baslangic(s) : null,
    bitti: false, dogru: false, soz: null
  }));

  function meydanOyunu(sorular) {
    const idler = sorular.map((s) => s.id);
    gorulduYaz(gorulenler().filter((id) => !idler.includes(id)).concat(idler));
    return oyunKur(sorular);
  }

  function yeniOyun() {
    const hepsi = window.BOLU_QUIZ;
    let gorulen = gorulenler().filter((id) => hepsi.some((s) => s.id === id));
    const taze = hepsi.filter((s) => !gorulen.includes(s.id));
    let secili = sec(taze, SORU_SAYISI, []);
    if (secili.length < SORU_SAYISI) {
      secili = sec(hepsi.filter((s) => !secili.includes(s)), SORU_SAYISI, secili);
      gorulen = [];
    }
    gorulduYaz(gorulen.concat(secili.map((s) => s.id)));
    return oyunKur(sirala(secili));
  }

  function baslangic(s) {
    const v = s.min + Math.round(((s.max - s.min) * 0.2) / s.adim) * s.adim;
    return Math.abs(v - s.cevap) > s.pay ? v : s.min;
  }

  /* ---------------- Durum ---------------- */
  let ekran = "giris"; /* giris | soru | sonuc */
  let oyun = [];
  let no = 0;
  let kullanilan = new Set();
  let sorularHazir = null;
  let hazir = false; /* çizimler yalnız bölüme yaklaşınca iner */

  const puan = () => oyun.filter((o) => o.dogru).length;

  /* Geyiğin sözünü sıra numarasıyla saklarız: dil değişince karşılığı bulunur */
  function sozSec(tur, konu, soruTuru) {
    const h = METIN.tr[tur];
    const aday = [];
    if (tur === "dusun") h.forEach((_, i) => aday.push(["", i]));
    else {
      h.genel.forEach((_, i) => aday.push(["genel", i]));
      h[konu].forEach((_, i) => aday.push([konu, i], [konu, i], [konu, i]));
      if (soruTuru === "yakin") h.yakin.forEach((_, i) => aday.push(["yakin", i], ["yakin", i]));
    }
    const yeni = aday.filter((a) => !kullanilan.has(tur + a));
    const secilen = rast(yeni.length ? yeni : aday);
    kullanilan.add(tur + secilen);
    return [tur, secilen[0], secilen[1]];
  }

  const sozOku = ([tur, konu, i]) => (konu ? T()[tur][konu][i] : T()[tur][i]);

  function balonMetni(o) {
    const s = o.s, m = s[dil()];
    if (!o.bitti) return no === SORU_SAYISI - 1 ? T().son : m.g || sozOku(o.soz || (o.soz = sozSec("dusun")));
    if (s.tur === "tahmin" && !o.dogru) {
      const fark = Math.abs(o.secim - s.cevap);
      return (o.secim < s.cevap ? m.az : m.cok).replace("{n}", fark);
    }
    return sozOku(o.sonuc);
  }

  /* ---------------- Geyik ---------------- */
  const oran = (v, t) => ((v / t) * 100).toFixed(2) + "%";

  function aksesuarHtml(aks, p) {
    const d = DURUS[p];
    if (!aks) return "";
    if (aks === "spor") return `<img class="q-atki" src="${CIZIM}atki-${p}.webp" alt="">`;
    if (aks === "gozluk") {
      const [x1, y1, x2, y2] = d.goz;
      const k = Math.hypot(x2 - x1, y2 - y1) / 84;
      const aci = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      return `<span class="q-aks q-aks--goz" style="left:${oran((x1 + x2) / 2 - 100 * k, d.w)};top:${oran((y1 + y2) / 2 - 45 * k, d.h)};width:${oran(200 * k, d.w)};rotate:${aci.toFixed(1)}deg"><img src="${CIZIM}gozluk.svg" alt="" width="200" height="90"></span>`;
    }
    const [k, dy] = SAPKA[aks];
    const [x, y, aci] = d.bas;
    return `<span class="q-aks" style="left:${oran(x - 100 * k, d.w)};top:${oran(y + dy - 210 * k, d.h)};width:${oran(200 * k, d.w)};rotate:${aci}deg"><img src="${CIZIM}${aks}.svg" alt="" width="200" height="210"></span>`;
  }

  function geyikHtml(p, aks, oncekiAks) {
    const d = DURUS[p];
    const s = SAPKA[aks];
    const tepe = s ? Math.min(0, (d.bas[1] + s[1] - 210 * s[0]) / d.h) : 0;
    return `<div class="q-geyik${aks !== oncekiAks ? " q-yeni" : ""}" style="--w:${d.w};--h:${d.h};--tepe:${tepe.toFixed(3)}" aria-hidden="true"><img src="${CIZIM}geyik-${p}.webp" alt="" width="${d.w}" height="${d.h}">${aksesuarHtml(aks, p)}</div>`;
  }

  window.BOLU_GEYIK = geyikHtml; /* asistan da aynı geyiği kullanır */

  /* ---------------- Ekranlar ---------------- */
  function agaclar(taze) {
    return `<div class="q-orman" aria-hidden="true">${oyun.map((o, i) =>
      `<span class="${!o.bitti ? "bos" : o.dogru ? "cam" : "fidan"}${taze && i === no ? " q-buyu" : ""}">${o.bitti ? `<img src="${CIZIM}cam.webp" alt="" width="193" height="257">` : ""}</span>`).join("")}</div>`;
  }

  function girisHtml() {
    const t = T(), k = t.kapisma, d = meydanDurumu();
    const [baslik, alt, dugme, balon] = !d ? [t.baslik, t.giris, t.basla, t.hosgeldin]
      : d.tur === "davet" ? [k.davet(d.n), k.davetAlt, k.davetDugme, k.davetBalon]
      : d.tur === "kendin" ? [k.kendin, k.kendinAlt(d.n), k.kendinDugme, t.hosgeldin]
      : [k.sonuc[kazanan(d.n, d.m)], k.rovansAlt, k.rovans, k.davetBalon];
    return `<div class="q-bas${d ? " q-davet" : ""}"><h2 id="quiz-baslik">${baslik}</h2>${d && d.tur === "rovans" ? skorHtml(d.n, d.m) : ""}<p>${alt}</p><button type="button" class="q-ana" data-q="basla">${dugme}</button></div>
      ${hazir ? `<div class="q-sahne">${geyikHtml(1, "", "")}<div class="q-balon">${balon}</div></div>` : ""}`;
  }

  function siklarHtml(o) {
    const s = o.s, m = s[dil()], t = T();
    const sinif = (i, dogruI) => (!o.bitti ? "" : i === dogruI ? "ok" : i === o.secim ? "yan" : "dim");
    const kapali = o.bitti ? " disabled" : "";
    if (s.tur === "tahmin") {
      const p = (v) => (v - s.min) / (s.max - s.min);
      const yer = (v) => `calc(${(p(v) * 100).toFixed(2)}% + ${((0.5 - p(v)) * BOT).toFixed(1)}px)`;
      const yaz = (v) => t.birim(v, s.birim);
      if (!o.bitti) {
        return `<div class="q-yol" style="--p:${p(o.secim)};--yer:${yer(o.secim)}"><b class="q-sen">${yaz(o.secim)}</b><input type="range" min="${s.min}" max="${s.max}" step="${s.adim}" value="${o.secim}" aria-label="${t.surgu}" aria-valuetext="${yaz(o.secim)}"></div>
          <div class="q-uc" aria-hidden="true"><span>${yaz(s.min)}</span><span>${yaz(s.max)}</span></div><button type="button" class="q-ana" data-q="tahmin">${t.cevapla}</button>`;
      }
      const a = Math.min(o.secim, s.cevap), b = Math.max(o.secim, s.cevap);
      return `<div class="q-yol q-yol--son" style="--p:${p(o.secim)};--yer:${yer(o.secim)};--pc:${p(s.cevap)};--cevap:${yer(s.cevap)};--bas:${yer(a)};--fark:calc(${yer(b)} - ${yer(a)})"><i></i><em></em><u></u><b class="q-sen">${t.sen}${yaz(o.secim)}</b><b class="q-cevap">${yaz(s.cevap)}</b><img src="${CIZIM}bot.webp" alt="" width="184" height="148"></div>`;
    }
    if (s.tur === "dy") {
      const d = s.dogru ? 0 : 1;
      return `${o.bitti ? "" : `<p class="q-laf q-alt">${t.dogruMu}</p>`}<div class="q-sik q-sik--iki">${[t.dogru, t.yanlis].map((c, i) =>
        `<button type="button" class="${sinif(i, d)}" data-sik="${i}"${kapali}>${c}</button>`).join("")}</div>`;
    }
    return `<div class="q-sik">${o.sira.map((i) => `<button type="button" class="${sinif(i, 0)}" data-sik="${i}"${kapali}>${m.c[i]}</button>`).join("")}</div>`;
  }

  function sonrakiHtml(o) {
    if (!o.bitti) return "";
    return `<p class="q-laf" id="q-aciklama">${o.s[dil()].a}</p><button type="button" class="q-ana q-devam" data-q="devam" aria-describedby="q-aciklama">${no === SORU_SAYISI - 1 ? T().bitir : T().devam}</button>`;
  }

  /* Fotoğraf çerçeveye sığmayınca hangi nokta ortada kalsın */
  const odakHtml = (odak) => odak ? `object-position:${odak};` : "";

  function masaHtml(o) {
    const s = o.s, m = s[dil()];
    const baslik = `<h3 tabindex="-1"><span class="q-gizli">${T().sayacOku(no + 1)} </span>${m.s}</h3>`;
    if (s.tur === "ikili") {
      const kartlar = o.sira.map((i) => {
        const sinif = !o.bitti ? "" : i === 0 ? " ok" : i === o.secim ? " yan" : "";
        const ad = o.bitti && m.e ? m.e[i] : m.c[i];
        return `<button type="button" class="q-kart${sinif}" data-sik="${i}"${o.bitti ? " disabled" : ""}><img src="${GORSEL}${s.ciftFoto[i]}" alt="" decoding="async" style="${odakHtml(s.odak && s.odak[i])}"><span>${ad}</span></button>`;
      }).join("");
      return `<div class="q-ikili${o.bitti ? " q-bitti" : ""}">${baslik}<div class="q-kartlar">${kartlar}</div>${o.bitti ? `<div class="q-panel">${sonrakiHtml(o)}</div>` : ""}</div>`;
    }
    const z = `${odakHtml(s.odak)}${s.zoom ? `transform-origin:${s.zoom[1]}% ${s.zoom[2]}%;${o.bitti ? "" : `transform:scale(${s.zoom[0]});`}` : ""}`;
    return `<div class="q-masa"><div class="q-poz"><div><img src="${GORSEL}${s.foto}" alt="" decoding="async" style="${z}"></div>${s.temsili ? `<small>${T().temsili}</small>` : ""}</div><div class="q-panel">${baslik}<div class="q-govde">${siklarHtml(o)}${sonrakiHtml(o)}</div></div></div>`;
  }

  function soruHtml(taze) {
    const o = oyun[no];
    const onceki = o.bitti ? o.s.aks : no ? oyun[no - 1].s.aks : "";
    const ilerleme = (no + (o.bitti ? 1 : 0)) / SORU_SAYISI;
    return `<div class="q-sabah" style="opacity:${(ilerleme * 0.9 + 0.04).toFixed(2)}"></div><span class="q-sayac" aria-hidden="true">${T().sayac(no + 1)}</span>
      <div class="q-sahne">${geyikHtml(!o.bitti ? 2 : o.dogru ? 3 : 4, o.s.aks, onceki)}<div class="q-balon">${balonMetni(o)}</div></div>${masaHtml(o)}${agaclar(taze)}`;
  }

  function sonucBilgi() {
    const n = puan();
    const r = n >= 9 ? 0 : n >= 6 ? 1 : n >= 3 ? 2 : 3;
    const konular = {};
    oyun.forEach((o) => {
      const k = (konular[o.s.konu] = konular[o.s.konu] || { d: 0, t: 0 });
      k.t++;
      if (o.dogru) k.d++;
    });
    const ad = Object.keys(konular);
    const iyi = ad.filter((k) => konular[k].d === konular[k].t && konular[k].t > 1).sort((a, b) => konular[b].d - konular[a].d)[0];
    const zayif = ad.filter((k) => konular[k].d < konular[k].t).sort((a, b) => konular[a].d / konular[a].t - konular[b].d / konular[b].t || konular[b].t - konular[a].t)[0];
    return { n, r, iyi, zayif };
  }

  function sonucHtml() {
    const t = T(), { n, r, iyi, zayif } = sonucBilgi();
    const link = zayif ? ` <a href="${BAGLANTI[zayif]}">${t.zayif[zayif][0]}</a>${t.zayif[zayif][1]}` : "";
    const kapis = rakip !== null, ozet = `${iyi ? t.iyi[iyi] : ""}${link}`.trim();
    const ust = kapis ? `${t.kapisma.sonuc[kazanan(n, rakip)]}</h2>${skorHtml(n, rakip)}<p>${ozet || t.kapanis[r]}</p>`
      : `${t.rutbe[r]}</h2><p>${t.skor(n)} ${ozet}</p><p>${t.kapanis[r]}</p>`;
    return `<div class="q-son"><h2 id="quiz-baslik" tabindex="-1">${ust}
      <div class="q-sira"><button type="button" class="q-ana" data-q="gonder">${kapis ? t.kapisma.gonder : t.gonder}</button><button type="button" class="q-ana q-bos" data-q="tekrar">${t.tekrar}</button></div></div>
      <ul class="q-rutbe">${t.rutbe.map((x, i) => `<li${i === r ? ' class="sen" aria-current="true"' : ""}>${x}</li>`).join("")}</ul>`;
  }

  const duyuru = document.getElementById("quiz-duyuru");
  function ciz(taze) {
    kok.className = `q-oyun q-${ekran}${hazir ? " q-hazir" : ""}`;
    kok.innerHTML = ekran === "giris" ? girisHtml() : ekran === "soru" ? soruHtml(taze) : sonucHtml();
  }

  /* ---------------- Yükleme ---------------- */
  function gorselAl(yol) { const g = new Image(); g.decoding = "async"; g.src = yol; }

  function sorulariYukle() {
    if (window.BOLU_QUIZ) return Promise.resolve();
    if (!sorularHazir) {
      sorularHazir = new Promise((tamam, hata) => {
        const e = document.createElement("script");
        e.src = "quiz-sorular.js";
        e.fetchPriority = "high"; /* sayfadaki resimlerin arkasında beklemesin */
        e.onload = tamam;
        e.onerror = () => { sorularHazir = null; e.remove(); hata(); };
        document.head.appendChild(e);
      });
    }
    return sorularHazir;
  }

  function soruGorselleri(i) {
    const o = oyun[i];
    if (!o) return;
    (o.s.ciftFoto || [o.s.foto]).forEach((f) => gorselAl(GORSEL + f));
    if (o.s.aks === "spor") [2, 3, 4].forEach((p) => gorselAl(`${CIZIM}atki-${p}.webp`));
    else gorselAl(`${CIZIM}${o.s.aks}.svg`);
  }

  function hazirla() {
    hazir = true;
    ciz();
    sorulariYukle().catch(() => {});
  }

  /* ---------------- Oyun akışı ---------------- */
  /* Oyun kutusunun üstü ekrandan çıktıysa yeni soruda geri getirir */
  function basaDon() {
    const ust = kok.getBoundingClientRect().top;
    if (ust < 80 || ust > innerHeight * 0.5) kok.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function odakla(secici) {
    const e = kok.querySelector(secici);
    if (e) e.focus({ preventScroll: true });
  }

  let basliyor = false;
  async function basla() {
    if (basliyor) return;
    basliyor = true;
    const dugme = kok.querySelector('[data-q="basla"]');
    if (dugme && !window.BOLU_QUIZ) dugme.textContent = T().bekle;
    try { await sorulariYukle(); basliyor = false; } catch {
      basliyor = false;
      ciz();
      const p = kok.querySelector(".q-bas p");
      if (p) p.textContent = T().hata;
      return;
    }
    kullanilan = new Set();
    const davet = ekran === "giris" && meydanDurumu();
    rakip = davet && davet.tur === "davet" ? davet.n : null;
    oyun = rakip === null ? yeniOyun() : meydanOyunu(meydanSorulari());
    no = 0;
    ekran = "soru";
    [2, 3, 4].forEach((p) => gorselAl(`${CIZIM}geyik-${p}.webp`));
    gorselAl(CIZIM + "bot.webp");
    gorselAl(CIZIM + "cam.webp");
    soruGorselleri(1);
    ciz();
    odakla("h3");
    basaDon();
  }

  function cevapla(secim) {
    const o = oyun[no], s = o.s;
    if (o.bitti) return;
    o.secim = secim;
    o.dogru = s.tur === "tahmin" ? Math.abs(secim - s.cevap) <= s.pay : s.tur === "dy" ? (secim === 0) === s.dogru : secim === 0;
    o.bitti = true;
    o.sonuc = sozSec(o.dogru ? "bildi" : "bilemedi", s.konu, s.tur);

    /* Fotoğraf yeniden çizilmez: yakın plan yumuşakça uzaklaşsın */
    const poz = kok.querySelector(".q-poz");
    ciz(true);
    if (poz) {
      kok.querySelector(".q-poz").replaceWith(poz);
      const img = poz.querySelector("img");
      void img.offsetWidth;
      img.style.transform = "";
    }
    duyuru.textContent = `${balonMetni(o)} ${s[dil()].a}`;
    odakla(".q-devam");
    if (no === SORU_SAYISI - 2) gorselAl(CIZIM + "kamp.webp");
    requestAnimationFrame(() => {
      const d = kok.querySelector(".q-devam");
      if (d && d.getBoundingClientRect().bottom > innerHeight - 12) d.scrollIntoView({ block: "end", behavior: "smooth" });
    });
  }

  function devam() {
    if (no === SORU_SAYISI - 1) {
      ekran = "sonuc";
      oyunuYaz();
      ciz();
      odakla("h2");
    } else {
      no++;
      soruGorselleri(no + 1);
      ciz();
      odakla("h3");
    }
    duyuru.textContent = "";
    basaDon();
  }

  async function gonder(dugme) {
    const { n, r } = sonucBilgi();
    const t = T();
    const metin = rakip === null ? t.paylas(n, t.rutbe[r]) : t.kapisma.paylas[kazanan(n, rakip)](n, rakip);
    /* Ara sayfa: mesajda Ayvaz'ın davet resmi görünsün diye */
    const site = location.protocol === "file:" ? "https://erendikm3n.github.io/Bolu-Tanitim/" : location.href;
    const adres = new URL(`${dil() === "en" ? "challenge" : "kapisma"}.html?meydan=${n.toString(36)}${im}${takimKodu()}`, site).href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "Bolu Quizi", text: metin, url: adres }); return; } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    let tamam = false;
    try {
      await navigator.clipboard.writeText(`${metin} ${adres}`);
      tamam = true;
    } catch {
      const a = document.createElement("textarea");
      a.value = `${metin} ${adres}`;
      a.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.appendChild(a);
      a.select();
      try { tamam = document.execCommand("copy"); } catch { /* tarayıcı izin vermedi */ }
      a.remove();
      dugme.focus({ preventScroll: true });
    }
    dugme.textContent = tamam ? t.kopyalandi : t.kopyalanmadi;
    duyuru.textContent = dugme.textContent;
    setTimeout(() => { if (dugme.isConnected) dugme.textContent = rakip === null ? T().gonder : T().kapisma.gonder; }, 2500);
  }

  kok.addEventListener("click", (e) => {
    const d = e.target.closest("button");
    if (!d) return;
    if (d.dataset.sik) cevapla(Number(d.dataset.sik));
    else if (d.dataset.q === "tahmin") cevapla(oyun[no].secim);
    else if (d.dataset.q === "devam") devam();
    else if (d.dataset.q === "gonder") gonder(d);
    else if (d.dataset.q) basla();
  });

  kok.addEventListener("input", (e) => {
    if (e.target.type !== "range") return;
    const o = oyun[no], s = o.s, v = Number(e.target.value), yol = e.target.parentElement;
    o.secim = v;
    const p = (v - s.min) / (s.max - s.min);
    yol.style.setProperty("--p", p);
    yol.style.setProperty("--yer", `calc(${(p * 100).toFixed(2)}% + ${((0.5 - p) * BOT).toFixed(1)}px)`);
    const yazi = T().birim(v, s.birim);
    yol.querySelector(".q-sen").textContent = yazi;
    e.target.setAttribute("aria-valuetext", yazi);
  });

  new MutationObserver(() => {
    ciz();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* Doğrudan quize gelenlere sorular hemen iner */
  if (meydan || location.hash === "#quiz") {
    if (meydan) ciz();
    sorulariYukle().then(() => { if (meydan && ekran === "giris" && !basliyor) ciz(); }).catch(() => {});
  }

  if ("IntersectionObserver" in window) {
    const g = new IntersectionObserver((k) => {
      if (k.some((x) => x.isIntersecting)) { g.disconnect(); hazirla(); }
    }, { rootMargin: "900px 0px" });
    g.observe(kok);
  } else hazirla();
})();
