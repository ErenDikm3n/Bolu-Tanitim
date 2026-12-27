"use strict";
/* Geyiğin hafızası: ziyaretçinin söylediklerini (kaç gün, araba, çocuk, mevsim…)
   aklında tutar, "ikincisi", "orası" gibi sözlerin hangi yeri gösterdiğini bulur
   ve bunlara göre gezi planı yapar. Bilgiler yalnızca sayfa açıkken durur,
   hiçbir yere kaydedilmez ya da gönderilmez. */
window.BOLU_HAFIZA = ({ sade, bul, yerleriBul, dugmeler, soruMu, tek, dil, yerYaz }) => {
  const y = (tr, en) => ({ tr, en });
  const ikili = (f) => ({ tr: f("tr"), en: f("en") });
  const sor = (tr, en) => ({ y: y(tr, en), sor: y(tr, en) });
  const bas = (s, d) => s.charAt(0).toLocaleUpperCase(d) + s.slice(1);
  const PLAN = sor("Plan çıkar", "Make me a plan");

  const h = { ilgi: new Set(), istemem: new Set(), isteyen: new Set(), soylenen: new Set() };
  let odak = null; /* üzerinde konuşulan yer */
  let liste = []; /* son cevapta geçen yerler, sırasıyla */
  let yemek = null; /* son konuşulan yemek */
  let uzgun = 0, unutkan = 0; /* aynı sözü yinelememek için */
  let sonCevap = null, sonSoru = "", sonPlan = "", planVar = false, planBekliyor = false;

  /* ---------------- Söylenenleri öğrenme ---------------- */
  const SAYI = { bir: 1, bi: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, couple: 2 };
  const GEZI = / (gel(i|e|m|d|s|c)\w*|gid(i|e|c)\w*|gitcez|gitcem|git\w*|kal(i|a|c|m|s)\w*|gez\w*|tatil\w*|izne|izine|plan\w*|rota\w*|trip|coming|visit\w*|travel\w*|stay\w*|driving|weekend|vacation|holiday|getaway|bring\w*|go|going|escap\w*) /;
  /* "İşe gittim geldim" bir gezi planı değildir */
  const gezMi = (t) => GEZI.test(t) && !/ (git|gel|gez|kal|gid)\w*(dim|dum|tim|tum|dik|duk|tik|tuk|mistim|mistik) | (ise|isten|eve|evden|okul\w*|markete|derse|dersten) | iyi gel\w* | (went|visited|been|last (year|summer|week)) /.test(t);
  const ILGI = {
    doga: / (gol\w*|orman\w*|doga\w*|yuruyus\w*|nature|lakes?|hik\w*|trees|forests?|walks?) /,
    tarih: / (tarih\w*|kasaba\w*|konak|konaklar\w*|osmanli\w*|historic|history|old towns?|ottoman) /,
    yemek: / (yeme(k|g)\w*|lezzet\w*|gurme|food\w*|foodies?|eats?) /,
    foto: / (foto\w*|photos?|photography) /,
    kayak: / (kayak|kayaga|kayma\w*|ski|skiing|snowboard\w*) /,
    termal: / (termal\w*|kaplica\w*|hot springs?|thermal) /,
    sakin: / (sakin\w*|sessiz\w*|kafa dinle\w*|huzur\w*|quiet\w*|peaceful|calm|unplug|chill) /
  };
  const MEVSIM = {
    kis: / (kis|kisin|ocakta|subatta|aralikta|winter|december|january|february) /,
    ilkbahar: / (ilkbahar\w*|bahar|baharda|martta|nisanda|mayista|spring|april|may) /,
    yaz: / (yazin|yaz|haziranda|temmuzda|agustosta|summer|june|july|august) /,
    sonbahar: / (sonbahar\w*|guz|eylulde|ekimde|kasimda|autumn|fall|september|october|november) /
  };
  const VAZGEC = / (vazgec\w*|iptal\w*|skip\w*|scrap\w*|ditch\w*|istemi\w*|gerek yok|bosver\w*) /;

  function ogren(t, bek, soruVar) {
    const yeni = [];
    const yaz = (ad, deger) => { if (h[ad] !== deger) { h[ad] = deger; yeni.push(ad); } };
    const g = t.match(/ (\d+|bir|bi|iki|uc|dort|bes|alti|yedi|one|two|three|four|five|six|seven|couple)( of| full| tam)?( |-)?(gun|gunum|gunumuz|gunluk|gunlugu|gunlugune|gunlugumuz|gece|gecelik|days?|nights?)( \w+)? /);
    if (g && !/^ (once|sonra|icinde|ago|later)$/.test(g[5] || "")) {
      const n = SAYI[g[1]] || +g[1];
      if (n && n < 31 && !(/^(bir|bi|one)$/.test(g[1]) && (/ (gel|gid|git)/.test(g[5] || "") || (bek !== "kacgun" && !/luk|var|kal|trip|have|only|icin/.test(g[4] + (g[5] || "")))))) yaz("gun", n);
    } else if (/ (gunubirlik\w*|day trip) /.test(t)) yaz("gun", 1);
    else if (!h.gun && / (hafta ?sonu\w*|weekend|saturday and sunday) /.test(t) && (gezMi(t) || h.gezi) && !soruVar) yaz("gun", 2);
    else if ((bek === "kacgun" || planBekliyor) && t.trim().split(" ").length < 5 && / (\d+|bir|iki|uc|dort|bes|one|two|three|four|five) /.test(t)) {
      const n = t.match(/ (\d+|bir|iki|uc|dort|bes|one|two|three|four|five) /)[1];
      if ((SAYI[n] || +n) < 31) yaz("gun", SAYI[n] || +n);
    }

    if (/ (arabam?|arabamiz|aracim|aracimiz|araba) (yok|olmadan|olmaz) | (arabasiz|aracsiz) | (no|without a|without|don t have a|have a) car .*bus | (no|without a|without|don t have a) car | none of us have a car | (no|don t have) car | otobusle gel\w* | (by|take the|taking the( intercity)?) bus /.test(t)) yaz("arac", false);
    else if (/ (arabam|arabamiz|aracim|aracimiz|araba|arac) var | kendi (arabam|aracim)\w* | (arabayla|aracla) (gel|gid|gez)\w* | arabayla (?!kac|ne) | (motorla|motosikletle|\d+ motor|motorcycles?) | araba kirala(dik|dim|yacagiz|yacagim|ycaz|ycam|ricaz) | (have|got|lend us|with) (a|our|the|my) car | by car | in one car | in my (car|suv) | (we re|i m|i ll be|we ll be) driving | (renting|rent) a( small)? car | road trip /.test(t) && !/ (kac saat|kac km|how long|how far) /.test(t)) yaz("arac", true);
    else if (bek === "arac" && (t.trim().split(" ").length < 5 || / araba\w* /.test(t))) {
      if (/^ var /.test(t) || / (evet|he|hee|aynen|olur|tabi\w*|arabayla|yes|yeah|yep|sure|yup) /.test(t)) yaz("arac", true);
      else if (/ (hayir|yok|yo|otobus\w*|tren\w*|no|nope|bus|train) /.test(t)) yaz("arac", false);
    }

    if (gezMi(t) && !soruVar) h.gezi = true;
    for (const s of window.BOLU_SOHBET.SEHIRLER) if (new RegExp(` ${sade(s)}(dan|den|tan|ten) `).test(t) && / (gel|yaz|cik|geliyor|yola)\w* /.test(t)) h.sehir = s;
    const en = t.match(/ (?:from|in) (istanbul|ankara|bursa|izmir) /);
    if (en) h.sehir = { istanbul: "İstanbul", ankara: "Ankara", bursa: "Bursa", izmir: "İzmir" }[en[1]];
    const gezi = h.gezi || gezMi(t) || h.gun;
    if (/ (cocu(k|g)\w*|oglum\w*|kizim\w*|bebe(k|g)\w*|torun\w*|kids?|children|toddler|my (son|daughter)) /.test(t) && gezi && !/ cocuklu(gum|k) /.test(t)) yaz("cocuk", true);
    if (/ (yasli\w*|dizleri|cok yuruyemez\w*|yurumekte zorlan\w*|dedem\w*|ninem\w*|babaannem\w*|anneannem\w*|elderly|bad knees|my (parents|grandparents)) /.test(t) && gezi) yaz("yasli", true);
    else if (/ (annem|babam|annemle|babamla|annemler\w*|ailemle|ailecek|ailece|my (mom|mum|dad|family)) /.test(t) && gezMi(t)) yaz("aile", true);
    if (/ (esim|esimle|sevgilim|sevgilimle|nisanlim\w*|nisanliyiz|balayi\w*|my (wife|husband|partner|girlfriend|boyfriend)|honeymoon) /.test(t) && gezi && !/ayrild|broke up/.test(t)) yaz("es", true);
    if (/ (arkadaslar\w*|arkadasimla|(\d|iki|uc|dort|bes) (arkadas|kisi)\w*|my friends|(two|three) friends|(three|four|five) of us) /.test(t) && gezMi(t)) yaz("grup", true);
    if (/ (tek basima|yalniz gel\w*|solo|alone) /.test(t) && gezi) yaz("yalniz", true);
    if (/ (kopegim\w*|kopekle|kedimle|my dog|dog friendly) /.test(t) && gezi) yaz("evcil", true);
    if (/ (kamp|cadir\w*|camp|camping|tent) /.test(t)) yaz("kamp", !VAZGEC.test(t) && !/ bungalow| otel /.test(t));
    if (/ (ucuz\w*|hesapli|butce\w*|cok para harcama\w*|parasiz|cheap\w*|budget\w*) /.test(t) && gezi) yaz("butce", true);
    for (const [ad, r] of Object.entries(MEVSIM)) {
      const m = t.match(r);
      if (m && !/d[ae]n $/.test(m[0]) && !/ (degil|vazgec\w*) /.test(t.slice(m.index + m[0].length - 1, m.index + m[0].length + 10)) && (gezi || bek === "mevsim")) { yaz("mevsim", ad); break; }
    }
    const ister = / (sev\w*|isti\w*|iste\w*|ariyo\w*|lazim|merak\w*|love|like|want|prefer|need|into|obsessed|huge|just|focus\w*|en) /.test(t) || bek === "sever" || planMi(t);
    for (const [ad, r] of Object.entries(ILGI)) {
      if (!r.test(t)) continue;
      if (VAZGEC.test(t)) h.ilgi.delete(ad);
      else if (ister && !soruVar | planMi(t) && !h.ilgi.has(ad)) { h.ilgi.add(ad); yeni.push(ad); }
    }
    return yeni;
  }

  const ETIKET = {
    sehir: () => y(`${h.sehir}’${/[fstkçşhp]$/i.test(h.sehir) ? "t" : "d"}${/[aıou][^aeıioöuü]*$/i.test(h.sehir) ? "an" : "en"} geliyorsun`, `coming from ${h.sehir.replace("İ", "I")}`),
    gun: () => y(`${h.gun} gün`, h.gun === 1 ? "one day" : `${h.gun} days`),
    arac: () => (h.arac ? y("araba var", "you have a car") : y("araba yok", "no car")),
    cocuk: () => y("çocuk da geliyor", "kids are coming"),
    yasli: () => y("az yürünen yerler", "not much walking"),
    aile: () => y("ailen de geliyor", "your family is coming"),
    es: () => y("baş başa bir gezi", "a trip for two"),
    grup: () => y("arkadaşlarla", "with friends"),
    yalniz: () => y("tek başına", "on your own"),
    evcil: () => y("dostun da yanında", "your pet is coming too"),
    kamp: () => (h.kamp ? y("kamp", "camping") : y("kamp yok", "no camping")),
    butce: () => y("hesaplı olsun", "on a budget"),
    mevsim: () => ({ kis: y("kışın", "in winter"), ilkbahar: y("ilkbaharda", "in spring"), yaz: y("yazın", "in summer"), sonbahar: y("sonbaharda", "in autumn") })[h.mevsim],
    doga: () => y("göl ve orman", "lakes and forest"), tarih: () => y("tarihi yerler", "historic places"),
    yemek: () => y("güzel yemek", "good food"), foto: () => y("fotoğraf", "photos"), kayak: () => y("kayak", "skiing"),
    termal: () => y("kaplıca", "hot springs"), sakin: () => y("sakin yerler", "quiet places")
  };
  const say = (ler, d) => ler.map((x) => ETIKET[x]()[d]).join(", ");

  /* Bilmediği ilk önemli şeyi sorar; hepsini biliyorsa plan önerir */
  function siradaki() {
    if (!h.gun) return { soz: y("Kaç gün kalacaksın?", "How many days will you stay?"), bek: "kacgun", dugme: [1, 2, 3].map((n) => sor(`${n} gün`, n === 1 ? "1 day" : `${n} days`)) };
    if (!("arac" in h)) return { soz: y("Arabayla mı geliyorsun?", "Are you coming by car?"), bek: "arac", dugme: [sor("Evet, arabayla", "Yes, by car"), sor("Hayır, arabam yok", "No, I have no car")] };
    return { soz: y("İstersen sana göre bir plan çıkarayım.", "I can make a plan to suit you."), bek: "planister", dugme: [PLAN] };
  }

  /* ---------------- Gezi planı ---------------- */
  const yer = (id, tr, en) => ({ id, tr, en });
  const GUNLER = [
    { puan: 5, yakin: 1, yer: [yer("golcuk", "Gölcük’te göl kenarında yürüyüş", "a lakeside walk at Gölcük"), yer("merkez", "merkezde Bolu Müzesi ile Yukarı Taşhan", "Bolu Museum and Yukarı Taşhan in the center")],
      ek: { doga: 1, foto: 1, cocuk: 1.5, yasli: 1, yok: 3, butce: 1, evcil: 0.5 } },
    { puan: 4.8, yer: [yer("abant", "Abant’ın çevresindeki düz yol", "the flat path around Abant"), yer("mudurnu", "Mudurnu’nun konakları ve çarşısı", "the mansions and bazaar of Mudurnu")],
      ek: { doga: 1, tarih: 3, yemek: 1, cocuk: 1, yasli: 1, es: 0.5, kis: 1 } },
    { puan: 4, yer: [yer("yedigoller", "bütün gün Yedigöller; yolu uzun, erken çık", "a full day at Yedigöller; the road is long, so leave early")],
      ek: { doga: 1.5, foto: 3, es: 0.5, kamp: 3, sonbahar: 3, ilkbahar: 1, kis: -5, cocuk: -3, yasli: -5, yok: -20 } },
    { puan: 2, yer: [yer("goynuk", "Göynük’ün ahşap evleri ve Zafer Kulesi", "the wooden houses and Victory Tower of Göynük"), yer("sunnet", "dönüşte Sünnet Gölü", "Lake Sünnet on the way back")],
      ek: { tarih: 3, sakin: 2.5, foto: 1, es: 1, yasli: -2, yok: -20 } },
    { puan: 1, yakin: 1, yer: [yer("karacasu", "Karacasu Kaplıcaları’nda dinlenme", "a rest at Karacasu Thermal Springs")],
      ek: { termal: 9, yasli: 3.5, kis: 1.5, yok: 4, sakin: 0.5 } },
    { puan: 0, yer: [yer("kartalkaya", "Kartalkaya’da kayak ya da kar manzarası", "skiing or snowy views at Kartalkaya")],
      ek: { kayak: 9, kis: 3, yaz: -4, yasli: -4, yok: -3, butce: -2 } },
    { puan: 1.5, yer: [yer("mengen", "Mengen’de pilav, höşmerim ve el açması börek", "pilaf, höşmerim and hand-rolled börek in Mengen")],
      ek: { yemek: 5, yok: -20 } },
    { puan: 1, yer: [yer("aladag", "Aladağ ve Sarıalan yaylaları", "the Aladağ and Sarıalan highlands")],
      ek: { yaz: 3, sakin: 1.5, doga: 1, kis: -6, yasli: -4, yok: -20 } }
  ];

  const etkenler = () => [...h.ilgi, h.mevsim, ...["cocuk", "yasli", "es", "kamp", "butce", "evcil"].filter((x) => h[x]), h.arac === false && "yok"].filter(Boolean);

  function gunSec(n) {
    const e = etkenler();
    const aday = GUNLER.map((g) => ({
      yakin: g.yakin || 0, yer: g.yer.filter((p) => !h.istemem.has(p.id)),
      puan: g.puan + e.reduce((t, x) => t + (g.ek[x] || 0), 0) + g.yer.reduce((t, p) => t + (h.isteyen.has(p.id) ? 12 : 0), 0)
    })).filter((g) => g.yer.length && g.puan > 0).sort((a, b) => b.puan - a.puan).slice(0, n);
    return aday.sort((a, b) => b.yakin - a.yakin || b.puan - a.puan);
  }

  function plan(giris, cikan) {
    planBekliyor = !h.gun;
    if (!h.gun) {
      const s = siradaki();
      return { metin: ikili((d) => (d === "tr" ? "Seve seve. " : "With pleasure. ") + s.soz[d]), bek: s.bek, hal: 1, aks: "kasif", dugme: s.dugme };
    }
    const n = Math.min(h.gun, 5), sec = gunSec(n);
    const git = sec.flatMap((g) => g.yer.map((p) => p.id));
    const not = [];
    if (h.arac === false) not.push(y("Araban olmadığı için uzak yerleri eklemedim; göller için günübirlik tur sorabilirsin.", "Since you have no car, I left out the far places; for the lakes, ask about day tours."));
    if ((h.cocuk || h.yasli) && !git.includes("yedigoller")) not.push(h.yasli ? y("Yolu ve yürüyüşü kolay yerleri seçtim.", "I picked places with easy roads and little walking.") : y("Yedigöller’in virajlı yolu çocuğu yorabilir, o yüzden eklemedim.", "The winding Yedigöller road can tire kids, so I left it out."));
    if (h.kamp) not.push(y("Çadırı yalnızca izin verilen alana kur, Gölcük’te çadır yasak.", "Pitch your tent only where it is allowed; tents are banned at Gölcük."));
    if (h.evcil) not.push(y("Evcil hayvan kurallarını gitmeden önce sor.", "Ask about the rules for pets before you go."));
    if (h.mevsim === "kis" && h.arac !== false) not.push(y("Kışın çıkmadan önce 159’dan yol durumunu öğren.", "In winter, call 159 for road conditions before you leave."));
    if (h.ilgi.has("yemek")) not.push(y("Sofrada Bolu köftesi ve Mengen pilavını da dene.", "At the table, try Bolu meatballs and Mengen pilaf too."));
    if (h.butce) not.push(y("Yiyeceğini yanında götürürsen masraf azalır.", "Bringing your own food keeps the cost down."));
    if (!("arac" in h)) not.push(y("Araban yoksa söyle, değiştireyim.", "If you have no car, tell me and I’ll change it."));
    if (h.gun > sec.length) not.push(y("Kalan zamanı dinlenmeye ya da beğendiğin yere bırak.", "Keep the rest of the time to relax or return to a favorite."));
    const satir = (d) => sec.map((g, i) => {
      const s = g.yer.map((p) => p[d]).join(d === "tr" ? ", ardından " : ", then ");
      return h.gun === 1 ? bas(s, d) + "." : d === "tr" ? `${i + 1}. gün: ${bas(s, d)}.` : `Day ${i + 1}: ${bas(s, d)}.`;
    }).join("\n");
    planVar = true;
    const yazi = satir("tr"), ayni = giris && yazi === sonPlan;
    sonPlan = yazi;
    if (ayni) return { metin: cikan ? y("Planda zaten yoktu, böyle kalsın.", "It wasn’t in the plan, so we can keep it as it is.") : y("Plan buna da uyuyor, değiştirmeye gerek yok.", "The plan already fits that, no need to change it."), bek: "planonay", hal: 3, dugme: sec.map((g) => bul(g.yer[0].id)).filter(Boolean).slice(0, 4).map((v) => ({ y: v.ad, git: v.id })) };
    git.forEach((id) => h.soylenen.add(id));
    const ana = sec.map((g) => bul(g.yer[0].id)).filter(Boolean);
    return {
      metin: ikili((d) => `${giris ? giris[d] : d === "tr" ? (h.gun === 1 ? "Bir gün için şöyle yapalım:" : `${h.gun} gün için planın hazır:`) : h.gun === 1 ? "For one day, let’s do this:" : `Your ${h.gun}-day plan:`}\n${satir(d)}${not.length ? "\n" + not.slice(0, 2).map((x) => x[d]).join(" ") : ""}`),
      kisa: ikili((d) => sec.map((g, i) => (d === "tr" ? `${i + 1}. gün ` : `day ${i + 1} `) + g.yer.map((p) => bul(p.id).ad[d]).join(d === "tr" ? " ve " : " and ")).join(", ") + "."),
      bek: "planonay", hal: 3, aks: "kasif", dugme: ana.slice(0, 4).map((v) => ({ y: v.ad, git: v.id }))
    };
  }

  function planMi(t) {
    if (/ plan\w* (yok|yapma\w*|degil) | no plans? /.test(t) || / (kaca|patlar|ne kadar|kac para|how much|cost) /.test(t)) return false;
    return / (itinerary|gezi plani|gezi rotasi) /.test(t) || / (plan\w*|rota\w*|program\w*|itinerary|route)( \w+){0,5} (yap\w*|cikar\w*|ciz\w*|hazirla\w*|olustur\w*|oner\w*|ver\w*|lazim|for (us|me)|that|with|around) /.test(t)
      || / (make|put together|map out|sketch out|build|plan|hit me with|give|cook up)( \w+){0,6} (plan|itinerary|route|days?) /.test(t)
      || / (\d|bir|iki|uc|dort|bes) (gunluk|gecelik)( \w+){0,3} (plan|rota|program|gezi)\w* /.test(t) || /^ (bana |bize )?(gezi )?(plan\w*|rota\w*) $/.test(t);
  }

  /* ---------------- Yer önerisi ---------------- */
  const YERLER = {
    golcuk: [5, { doga: 1, foto: 1, cocuk: 2, yasli: 1, yok: 3, butce: 1 }, "merkeze 13 kilometre, göl çevresinde kısa bir yürüyüş yolu ve piknik alanları var", "13 km from the center, with a short lakeside path and picnic areas"],
    abant: [4.5, { doga: 1, cocuk: 1, yasli: 1.5, es: 0.5 }, "geniş bir göl, çevresindeki yol düz, rahat yürünür", "a large lake with a flat path that is easy to walk"],
    yedigoller: [4, { doga: 1.5, foto: 3, sonbahar: 3, kis: -5, cocuk: -2, yasli: -5, yok: -20, kamp: 2 }, "ormanın içinde yedi göl; sonbaharda renkleri çok güzel ama yolu uzun", "seven lakes in the forest; lovely in autumn, though the road is long"],
    mudurnu: [3.5, { tarih: 3, yemek: 1 }, "Osmanlı konakları ve eski bir çarşı, üstüne Saray helvası", "Ottoman mansions and an old bazaar, with palace halva to finish"],
    goynuk: [2.5, { tarih: 3, sakin: 1.5, yasli: -1, yok: -20 }, "ahşap evler, dar sokaklar ve Zafer Kulesi; sakin bir ilçe", "wooden houses, narrow streets and the Victory Tower; a quiet town"],
    sunnet: [2, { sakin: 4, doga: 1, es: 1, yok: -20 }, "Göynük tarafında, sakin bir göl", "a quiet lake on the Göynük side"],
    akkaya: [2, { foto: 1, doga: 0.5 }, "Mudurnu yolunda, ormanın içinde bembeyaz travertenler", "white travertines in the forest on the Mudurnu road"],
    karacasu: [1, { termal: 9, yasli: 3, kis: 1, yok: 3 }, "merkeze 5 kilometre, dinlenmek için sıcak kaplıca", "hot springs 5 km from the center, good for resting"],
    kartalkaya: [1, { kayak: 9, kis: 3, yaz: -4, yasli: -4 }, "kışın kayak ve kar manzarası için", "for skiing and snowy views in winter"],
    aladag: [1.5, { yaz: 3, sakin: 1.5, kis: -6, yok: -20 }, "yazın serin yaylalar ve orman havası", "cool highlands and forest air in summer"],
    mengen: [1, { yemek: 5, yok: -20 }, "aşçılarıyla ünlü; pilavı ve höşmerimi denemeye değer", "famous for its chefs; try the pilaf and höşmerim"]
  };

  /* Aynı tarafta kalan yerler */
  const YAKIN = {
    abant: ["mudurnu", "akkaya"], mudurnu: ["akkaya", "abant"], akkaya: ["mudurnu", "abant"], golcuk: ["karacasu", "merkez"], karacasu: ["golcuk", "merkez"],
    goynuk: ["sunnet", "cubuk"], sunnet: ["goynuk", "cubuk"], cubuk: ["goynuk", "sunnet"], seben: ["solaklar", "hocas"], gerede: ["esentepe", "arkut"], yedigoller: ["mengen"], mengen: ["yedigoller", "sirinyazi"]
  };
  const uygunluk = (id) => YERLER[id][0] + etkenler().reduce((t, k) => t + (YERLER[id][1][k] || 0), 0) + (h.isteyen.has(id) ? 1 : 0);

  /* Söylenenlere göre o yere gitmeyi zorlaştıran şey */
  function engel(id) {
    const x = YERLER[id][1];
    if (h.arac === false && x.yok < 0) return y("araban olmadan oraya gitmek zor", "it is hard to reach without a car");
    if (id === "yedigoller" && h.mevsim === "kis") return y("kışın yolu kardan kapanabiliyor", "its road can close with snow in winter");
    if (id === "yedigoller" && (h.cocuk || h.yasli)) return y("yolu uzun ve virajlı, yorucu olabilir", "the road is long and winding, which can be tiring");
    if (id === "kartalkaya" && h.mevsim === "yaz") return y("orası daha çok kış için", "it is mostly a winter place");
    return null;
  }

  /* Kişiye göre öneri bunların yerine geçer; piknik, otel gibi özel konularda geçmez */
  const GENEL = new Set("enguzel gez baskayer haftasonu mevsim ulasim cocuk yasli romantik butce ogrenci goller sakin bolu birgun ikigun ucgun arabasiz yolkalite ilceler nerede ucret".split(" "));

  function oner(adet, baska) {
    const e = etkenler();
    if (!baska) h.soylenen.clear();
    const aday = Object.entries(YERLER).filter(([id]) => !h.istemem.has(id) && !h.soylenen.has(id) && !(baska && odak && odak.id === id))
      .map(([id, x]) => ({ id, x, p: x[0] + e.reduce((t, k) => t + (x[1][k] || 0), 0) })).filter((a) => a.p > 0).sort((a, b) => b.p - a.p).slice(0, adet);
    if (!aday.length) { h.soylenen.clear(); return null; }
    aday.forEach((a) => h.soylenen.add(a.id));
    const satir = (a, d) => `${bul(a.id).ad[d]}: ${a.x[d === "tr" ? 2 : 3]}.`;
    return {
      metin: ikili((d) => (adet > 1 ? (d === "tr" ? "Benim sıralamam şöyle:\n" : "Here is my list:\n") + aday.map((a, i) => `${i + 1}. ${satir(a, d)}`).join("\n")
        : `${baska ? (d === "tr" ? "O zaman " : "Then how about ") : d === "tr" ? "Sana " : "For you, "}${satir(aday[0], d).replace(": ", d === "tr" ? (baska ? " nasıl? " : " derim. ") : (baska ? "? " : ". ")).replace(/([?.] )(\S)/, (_, a, b) => a + b.toLocaleUpperCase(d))}`)),
      hal: 3, aks: "kasif", dugme: [...aday.slice(0, 3).map((a) => ({ y: bul(a.id).ad, git: a.id })), sor("Başka yer öner", "Suggest another place")]
    };
  }

  /* ---------------- "İkincisi", "orası", "az önce dediğin yer" ---------------- */
  const SIRA = [
    [/ (ilki|ilkini|ilkine|ilkinde|birincisi\w*|the first (one|option)|first one) /, 0],
    [/ (ikincisi\w*|the second (one|option)?|second one) (?!day)/, 1],
    [/ (ucuncusu\w*|the third (one|option)|third one) /, 2],
    [/ (sonuncu\w*|the last (one|option)|last one) /, -1]
  ];
  const ORASI = / ((az once|demin|biraz once|daha once|az onceki) (dedigin|soyledigin|bahsettigin|yazdigin|onerdigin) (yer|gol)\w*|(that|the) (lake|place|town|one) you (mentioned|said|suggested)( earlier)?|orasi\w*|oraya|orayi|orda|orada|ordan|oradan|oranin|oralar\w*|o yer\w*|that (lake|place|town|one)|(?:go|get|to|around|over|stay|eat) there) |(?<= how far | where )is it /;
  const TERS = /(gitmi|gitmeyel|gitmeyec|gitmem|gitmek istemi|kalmay|kalmi|kalmam|istemi|olmasin|haric|disinda|iptal|yerine|degmez|bulan|(sounds|is|looks|seems)( a| bit| way){0,2} too )/;
  const BEGENDI = / (ekle\w*|olsun|let s (go|do)( with)?|definitely|i love( the)?|i like the|looks so|sounds (great|amazing|good|nice|lovely|incredible)|ilgimi cekti|begendim) /;
  const ORDAMI = / (orda|orada|burda|burada) ?m[iu]s\w* | ordamis\w* | are you there /;

  function gonderme(t) {
    if (ORDAMI.test(t) || / (sen|siz|you) .*(yasiyor|oturuyor|live)/.test(t)) return null;
    for (const [r, i] of SIRA) {
      const m = t.match(r), v = m && (i < 0 ? liste[liste.length - 1] : liste[i]);
      if (v) return { v, t: t.replace(m[0], ` ${sade(v.ad.tr)} `) };
    }
    const m = t.match(ORASI), v = odak || liste[0];
    return m && v ? { v, t: t.replace(m[0], ` ${sade(v.ad.tr)} `) } : null;
  }

  /* Son cevapta hangi yerler geçti: "ikincisi" bunlara göre bulunur */
  function hatirla(c, soru) {
    sonCevap = c;
    sonSoru = sade(soru);
    const m = sade(c.metin.tr);
    const yemekler = yerleriBul(null).filter((x) => x.tur === "yemek");
    const yemekVar = yemekler.map((x) => ({ x, i: m.indexOf(sade(x.ad.tr)) })).filter((a) => a.i >= 0).sort((a, b) => a.i - b.i);
    if (yemekVar.length) yemek = yemekVar[0].x;
    const yalin = yemekler.reduce((s, x) => s.replace(sade(x.ad.tr), " "), m);
    const v = yerleriBul(null).filter((x) => x.tur !== "yemek").map((x) => ({ x, i: ` ${yalin} `.indexOf(` ${sade(x.ad.tr).split(" ").slice(0, 2).join(" ")}`) })).filter((a) => a.i >= 0).sort((a, b) => a.i - b.i).map((a) => a.x);
    const gez = v.filter((x) => x.id !== "merkez");
    if (gez.length) liste = gez;
    const adi = yerleriBul(soru).filter((x) => x.tur !== "yemek" && !h.istemem.has(x.id) && !(x.id === "merkez" && gez.length));
    if (adi.length) odak = adi.length > 1 && gez.length ? gez[0] : adi[adi.length - 1];
    else if (gez.length && !c.odakKalsin) odak = gez[0];
    if (c.once) odak = c.once;
    if (odak) yerYaz(odak);
    gez.forEach((x) => { if (x.id in YERLER) h.soylenen.add(x.id); });
  }

  /* ---------------- Cevap ---------------- */
  const ekle = (giris, c) => ({ ...c, metin: ikili((d) => `${giris[d]} ${c.metin[d]}`) });
  const dada = (s) => (/[aıou][^aeıioöuü]*$/i.test(s) ? "da" : "de");
  const cumleler = (s) => s.split(/(?<=[.!?…])\s+/);
  const SORUBASI = /^(is|are|do|does|did|can|could|should|will|would|what|where|when|which|who|how) /;

  function cevap(soru, bek) {
    const t = ` ${sade(dil() === "en" ? soru.replace(/['’]/g, " ") : soru).replace(/([iu])yoz(?= |$)/g, "$1yoruz").replace(/([iu])yom(?= |$)/g, "$1yorum").replace(/([iu])yon(?= |$)/g, "$1yorsun").replace(/([iu])yo(sun|lar)?(?= |$)/g, "$1yor$2").replace(/ bi /g, " bir ")} `;
    const ask = dil() === "en" ? /\?/.test(soru) || SORUBASI.test(t.slice(1)) || /(^|[,.] ?|and |so |but |wait )(is|are|do|does|can|could|should|what|where|which|how|when) /i.test(soru) : soruMu(soru) && !/ (di ?mi|degil mi) $/.test(t);
    let yerler = yerleriBul(soru).filter((v) => v.tur !== "yemek");
    /* "Orası merkeze uzak mı" sorusundaki yer merkez değildir */
    if (yerler.length === 1 && yerler[0].id === "merkez" && gonderme(t)) yerler = [];

    /* Selam ile başlayıp başka bir şey de söylüyor */
    const s = soru.match(/^\s*(selam(lar|un aleykum)?|merhaba(lar)?|slm|mrb|meraba|hello|hey+|hi( there)?|iyi (aksamlar|günler|gunler|akşamlar)|günaydın|gunaydin)[\s,!.]+(?:(?:geyik(?:cik)?|deer|little deer|buddy|abi|kanka)[\s,!.]+)?(?=\S+\s+\S+\s+\S+)/i);
    if (s) {
      const kalan = soru.slice(s[0].length);
      const c = cevap(kalan, "");
      if (!c.bilinmez && !c.git) return /^(Merhaba|Hello)/.test(c.metin.tr) ? c : ekle(y("Merhaba!", "Hello!"), c);
      return tek(soru, bek);
    }

    /* Son cevapla ilgili istekler */
    if (sonCevap) {
      if (!yerler.length && !/ yol\w* /.test(t) && (/ (kisalt\w*|ozetle\w*|ozet|shorter|summari[sz]e|tldr|in short|too long) /.test(t) || (/ (kisa|kisaca|uzun) /.test(t) && / (yaz\w*|anlat\w*|soyle\w*|olmus|cumle\w*) /.test(t))) && t.replace(/ (kisa\w*|uzun|ozet\w*|yaz\w*|anlat\w*|soyle\w*|olmus|cumle\w*|biraz|daha|cok|bir|iki|uc|yeter|lutfen|bunu|sunu|onu|karisik|misin|bana|neyse|tamam|ya|please|that|it|too|long|make|short\w*|in|summar\w*|can|you|tldr|a|bit)(?= )/g, "").trim().split(" ").filter(Boolean).length < 2) {
        const k = sonCevap.kisa || ikili((d) => cumleler(sonCevap.metin[d].replace(/^(Şunu demek istedim|What I meant was|Kısacası|In short|Merhaba|Hello)[:!] /, "")).find((x) => x.length > 14) || sonCevap.metin[d]);
        return { ...sonCevap, metin: ikili((d) => `${d === "tr" ? "Kısacası:" : "In short:"} ${k[d]}`), git: null, hal: 1 };
      }
      if (/ (yer\w*|dedigin\w*|soyledigin\w*|gol\w*|ilce\w*|what was) /.test(t) && / (adini|ismini|adi neydi|ismi neydi) .*(unut|hatirla|neydi|yaz|soyle)| neydi adi | what was (it|that|the name) /.test(t) && liste.length)
        return { metin: ikili((d) => (d === "tr" ? "Az önce şunlardan söz ettik: " : "We were just talking about: ") + liste.slice(0, 4).map((v) => v.ad[d]).join(", ") + "."), hal: 1, dugme: liste.slice(0, 4).map((v) => ({ y: v.ad, git: v.id })) };
    }
    if (/ aklinda ne | what do you know about me /.test(t)) {
      const b = Object.keys(ETIKET).filter((k) => k in h ? (k === "kamp" || k === "arac" ? true : h[k]) : h.ilgi.has(k));
      return b.length ? { metin: ikili((d) => (d === "tr" ? "Aklımda şunlar var: " : "Here is what I remember: ") + say(b, d) + "."), hal: 3, bek: "planister", dugme: [PLAN] }
        : { metin: y("Henüz bir şey anlatmadın. Kaç gün kalacağını söyle, oradan başlayalım.", "You haven’t told me anything yet. Tell me how many days you’ll stay and we’ll start there."), hal: 1, bek: "kacgun" };
    }

    /* Konuştuklarımızı hatırlıyor mu, yazılanlar nereye gidiyor? */
    if (/ (kisisel|veri|veriler\w*|verim\w*|gizliligim|privacy|my data|personal data) /.test(t) && ask) return { metin: y("Yazdıkların bu sayfada kalıyor, hiçbir yere gönderilmiyor. Sayfayı kapatınca hepsi siliniyor.", "What you write stays on this page and isn’t sent anywhere. It is all gone when you close the page."), hal: 1 };
    if (/ (hatirl\w*|onceki (sohbet|konusma)\w*|kaydet\w*|sifirlan\w*|remember|hakkimda) /.test(t) && ask && !/ (adim|adimi|ismim|my name) /.test(t)) {
      const b = Object.keys(ETIKET).filter((k) => (k === "kamp" || k === "arac" ? k in h : h[k] || h.ilgi.has(k)));
      return b.length ? { metin: ikili((d) => (d === "tr" ? "Aklımda şunlar var: " : "Here is what I remember: ") + say(b, d) + (d === "tr" ? ". Sayfayı kapatınca siliniyor." : ". It is gone when you close the page.")), hal: 3, bek: "planister", dugme: [PLAN] }
        : unutkan++ ? { metin: y("Bu sohbette henüz bir şey söylemedin. Nereden geleceğini ya da kaç gün kalacağını yaz, aklımda tutayım.", "You haven’t told me anything in this chat yet. Tell me where you’re coming from or how many days you’ll stay and I’ll keep it in mind."), hal: 1 }
        : { metin: y("Önceki ziyaretleri hatırlamam, sayfa kapanınca konuştuklarımız siliniyor. Bu sohbette söylediklerini ise aklımda tutarım.", "I don’t remember earlier visits; our chat is gone when the page closes. I do keep in mind what you tell me in this one."), hal: 1 };
    }
    /* Yanlış yönlendirildiğini söylüyor */
    if (!ask && / (kapali cikti\w*|bosuna (yol|gel|git|yor)\w*|magdur\w*|yanlis bilgi\w*|guncel degil|sikayet\w*|ozur dile\w*|it was closed|for nothing) /.test(t)) {
      uzgun++;
      return uzgun === 1 ? { metin: y("Çok üzüldüm, boşuna yorulmuşsun. Bir yerin o an açık olup olmadığını göremiyorum; çıkmadan önce aramak en sağlamı. Sana yakın başka bir yer önereyim mi?", "I’m really sorry you had that trip for nothing. I can’t see whether a place is open right now, so calling first is safest. Shall I suggest another place?"), hal: 4, bek: "oneri", sohbet: true, dugme: [sor("Başka yer öner", "Suggest another place")] }
        : { metin: y("Kızmakta haklısın. Ben yalnızca bu sitede yazanları biliyorum, günlük değişiklikleri göremiyorum.", "You have every right to be upset. I only know what is on this site and can’t see daily changes."), hal: 4, sohbet: true };
    }
    if (bek === "oneri" && / (evet|olur|tamam|yes|sure|ok|okay|please) /.test(t)) return oner(1, true) || tek(soru, "");
    if (ORDAMI.test(t)) return { metin: y("Buradayım, seni dinliyorum.", "I’m here, listening."), hal: 3, sohbet: true };
    if (/ best time (to|of) | when should (i|we) (go|visit|come) | when do the (leaves|colou?rs) /.test(t) && !yerler.length) return tek(/ (colou?rs?|leaves|foliage) /.test(t) ? "autumn" : "best season", "");
    if (/ (historic|old|ottoman) (\w+ )?(towns?|houses?) /.test(t) && ask && !yerler.length) return tek("historic towns", "");
    if (/ en sevdigin (yer|gol|ilce)\w* | favori (yerin|golun)\w* | your favou?rite (place|spot|lake) /.test(t)) return tek(dil() === "en" ? "best place" : "nereyi önerirsin", "");
    const sever = t.match(/ (sever misin|seviyor ?musun|sevdin mi|do you (like|love)) /);
    if (sever && t.trim().split(" ").length > 2 && !yerler.length && !/ (beni|bizi|sohbet\w*|me) /.test(t)) return { metin: y("Severim tabii. Sen sever misin?", "Of course I do. Do you?"), hal: 3, bek: "fikrin", sohbet: true };

    const sirali = SIRA.some(([r]) => r.test(t));
    const g = yerler.length && !sirali ? null : gonderme(t);
    if (g && yerler.length && !yerler.includes(g.v)) yerler = [g.v, ...yerler];
    const hedef = yerler[0] || (g && g.v);

    if (/ (neden|niye) .*sabah/.test(t)) return tek("sabah erken", "");
    if (/ (neden|niye|why) /.test(t) && / (oner\w*|ovdun|ovuyorsun|tavsiye\w*|sectin|suggest\w*|recommend\w*|orayi|orasi) /.test(t) && (hedef || odak) && bul((hedef || odak).id)) {
      const v = hedef || odak, x = YERLER[v.id];
      return { metin: ikili((d) => (d === "tr" ? "Şu yüzden: " : "Here is why: ") + (x ? `${x[d === "tr" ? 2 : 3]}.` : v[d])), hal: 1, aks: v.aks, dugme: dugmeler(v) };
    }
    /* "Oradan sonra nereye?" */
    if ((hedef || odak) && YAKIN[(hedef || odak).id] && / (yakin(lar)?(da|inda|larinda|)|civar\w*|oradan|ordan|cikip|sonra|nearby|near (there|it)|close to it) /.test(t) && / (nere\w*|neresi|baska|gez\w*|ne var|neler|where|what else) /.test(t) && !/ (ye|yen|yiy|kahvalti|otel)\w* /.test(t)) {
      const v = hedef || odak, b = YAKIN[v.id].map(bul);
      return { metin: ikili((d) => (d === "tr" ? `${v.ad.tr} sonrası için ${b.map((x) => x.ad.tr).join(" ya da ")} iyi gider, aynı tarafta kalıyorlar.` : `After ${v.ad.en}, ${b.map((x) => x.ad.en).join(" or ")} works well; they are on the same side.`)), hal: 3, aks: "kasif", dugme: b.map((x) => ({ y: x.ad, git: x.id })) };
    }
    if (/ (acikla\w*|detay\w*|biraz daha (anlat|bahset)\w*|daha fazla (anlat|bilgi)\w*|ne gorec\w*|tell me more|more about|more details?) /.test(t) && !/ (neden|niye|why) /.test(t)) {
      const v = / (yemek|yemegin|neyden|icinde|dish) /.test(t) && yemek ? yemek : hedef || odak;
      if (v) return { metin: v.gez && sonCevap && sonCevap.metin.tr.includes(v.tr.slice(-40)) ? v.gez : v, hal: 1, aks: v.aks, dugme: dugmeler(v) };
    }
    if (/ (neyden yapil\w*|icinde ne var|nasil yapil\w*|what s in it) /.test(t) && yemek && !yerleriBul(soru).length && (/ (o|bu|onu|bunu|yemek|it) /.test(t) || t.trim().split(" ").length < 4)) return { metin: yemek, hal: 3, aks: "asci", dugme: dugmeler(yemek) };

    const yeni = ogren(t, bek, ask);
    if (/^ \d{1,2} $/.test(t) && +t > 0 && +t < 15 && !yeni.length && h.gun !== +t) { h.gun = +t; yeni.push("gun"); }

    /* İstemediği ve istediği yerler */
    let cikan = null, giren = null;
    for (const v of yerler.length ? yerler : g ? [g.v] : []) {
      const ad = v.id === "merkez" ? "merkez" : sade(v.ad.tr).split(" ")[0].replace(/^(.{3,6}?).?$/, "$1").slice(0, 6);
      const m = t.match(new RegExp(` ${ad}\\w* ((\\w+ ){0,5})`));
      const once = t.slice(0, m ? m.index : 0).split(" ").slice(-3).join(" ");
      const sonra = m ? m[1].split(" ").slice(0, dil() === "en" ? 6 : 2).join(" ") + " " : g ? t : "";
      if (!(g && sirali && v === g.v) && ((TERS.test(sonra) && !(ask && /(haric|disinda|yerine|iptal|bulan|kal)/.test(sonra))) || (!ask && /^(listeden |plandan )?cikar/.test(sonra)) || (m && /(d|t)[ae]n vazgec/.test(m[0])) || /\b(skip|drop|remove|scrap|without)\b/.test(once))) { cikan = v; h.istemem.add(v.id); h.isteyen.delete(v.id); }
      else if ((!ask || / (can|could) (we|i) .*(add|stop|include|visit|fit|do) /.test(t)) && (BEGENDI.test(t) || / (stop at|include|visit|fit in) /.test(t) || / (gidelim|gitmek ist\w*|gitmeyi dusun\w*|gidecegi\w*|ekle\w*|olsun|geceyim|gecelim|daha guzel|daha iyi|let s (go|do)( with)?|add|definitely|also|prefer) /.test(t))) { giren = v; h.isteyen.add(v.id); h.istemem.delete(v.id); }
    }
    if (cikan && !giren) giren = yerler.find((v) => v !== cikan && v.id !== "merkez" && !h.istemem.has(v.id)) || null;

    if (!ask && !yerler.some((v) => v.id !== "merkez") && / (mola|molada|quick stop|short break) /.test(t)) {
      return { metin: y("Kısa mola için en kolayı Bolu merkez; İzzet Baysal Caddesi’nde bir tur atabilirsin. Biraz daha vaktin varsa Gölcük merkeze 13 kilometre.", "For a short stop, the center of Bolu is easiest; take a stroll along İzzet Baysal Street. With a little more time, Gölcük is 13 km from the center."), hal: 3, aks: "kasif", dugme: [bul("merkez"), bul("golcuk")].map((v) => ({ y: v.ad, git: v.id })) };
    }
    /* "İkisi de olur" */
    if (/ (ikisi|ikisini|ikisine|her ikisi|hepsi|hepsini|both|all of them) /.test(t) && !ask && !yerler.length && liste.length > 1 && t.trim().split(" ").length < 7) {
      const l = liste.slice(0, / (hepsi|hepsini|all) /.test(t) ? 4 : 2), s2 = siradaki();
      l.forEach((v) => h.isteyen.add(v.id));
      return { metin: ikili((d) => (d === "tr" ? `Güzel, ${l.map((v) => v.ad.tr).join(" ve ")} aklımda. ` : `Great, I’ll remember ${l.map((v) => v.ad.en).join(" and ")}. `) + s2.soz[d]), bek: s2.bek, hal: 3, dugme: s2.dugme };
    }
    if (planMi(t)) {
      yerler.forEach((v) => { if (v !== cikan) h.isteyen.add(v.id); });
      return plan();
    }
    if (planBekliyor && yeni.includes("gun")) return plan();
    if ((bek === "planister" || bek === "arac") && (yeni.includes("arac") || / (evet|olur|tamam|tabi\w*|hadi|cikar|yap|yes|sure|ok|okay|please) /.test(t)) && !ask && h.gun) return plan();
    if (bek === "planonay" && !yeni.length && !cikan && !giren) {
      if (/ (hayir|yok|gerek yok|boyle iyi|no|nope) /.test(t) && t.trim().split(" ").length < 4) return { metin: y("Tamam, o zaman iyi gezmeler!", "All right, have a great trip!"), hal: 3, sohbet: true };
      if (/ (degistir\w*|baska (plan|turlu)|change) /.test(t)) return { metin: y("Olur, hangi yeri çıkarayım?", "Sure, which place shall I take out?"), bek: "planonay", hal: 1, dugme: liste.slice(0, 4).map((v) => sor(`${v.ad.tr} olmasın`, `Skip ${v.ad.en}`)) };
    }
    if (planVar && h.gun && (!ask || giren) && (cikan || giren || (yeni.length && sonCevap && sonCevap.bek === "planonay"))) return plan(y("Tamam, değiştirdim:", "Done, I changed it:"), cikan);

    if (cikan) {
      if (giren && giren !== cikan) { odak = giren; return { metin: ikili((d) => (d === "tr" ? `Olur, ${cikan.i || cikan.ad.tr} geçelim. ` : `Sure, let’s skip ${cikan.ad.en}. `) + giren[d]), hal: 3, aks: giren.aks, dugme: dugmeler(giren) }; }
      if (/ baska | yerine | instead /.test(t)) return oner(1, true) || tek(soru, bek);
      const s2 = siradaki();
      return { metin: ikili((d) => (d === "tr" ? `Tamam, ${cikan.i || cikan.ad.tr} listeden çıkardım. ` : `All right, I took ${cikan.ad.en} off the list. `) + s2.soz[d]), bek: s2.bek, hal: 1, dugme: s2.dugme };
    }
    /* Söylediklerine göre bir yeri tartar */
    const tart = yerler.filter((v) => YERLER[v.id]);
    if (tart.length > 1 && !cikan && etkenler().length && / (mi|mu|yoksa|hangisi\w*|which|or|better|easier) /.test(t) && !/ (kac|uzak|how far) /.test(t)) {
      const [a, b] = [...tart].sort((p, r) => uygunluk(r.id) - uygunluk(p.id));
      return { metin: ikili((d) => (/ (ucuz\w*|pahali|hesapli|cheap\w*|expensive) /.test(t) ? (d === "tr" ? "Fiyatları bilmiyorum. " : "I don’t know the prices. ") : "") + (d === "tr" ? `Sana ${a.ad.tr} daha uygun: ${YERLER[a.id][2]}. ${b.ad.tr} ise ${YERLER[b.id][2]}.` : `${a.ad.en} suits you better: ${YERLER[a.id][3]}. ${b.ad.en}, on the other hand: ${YERLER[b.id][3]}.`) + (engel(b.id) && !/uzun/.test(engel(b.id).tr) ? " " + bas(engel(b.id)[d], d) + "." : "")), hal: 3, aks: "kasif", dugme: tart.map((v) => ({ y: v.ad, git: v.id })), once: a };
    }
    if (tart.length === 1 && !cikan && tek(soru, "").bilinmez && / (gitsek|gitsem|gecsek|gecsem|uygun|what about|how about|good idea|open up|suitable) /.test(t) && !/ (kisin|yol\w*|acik|kac|kamp|kopek\w*|what about winter) /.test(t)) {
      const v = tart[0], e = engel(v.id);
      if (!e) h.isteyen.add(v.id);
      return { metin: ikili((d) => (e ? (d === "tr" ? `Bence zorlar: ${e.tr}. Daha rahat bir yer istersen söyle.` : `It may be hard: ${e.en}. If you want somewhere easier, just say so.`) : (d === "tr" ? `Güzel olur. ${v.ad.tr}: ${YERLER[v.id][2]}.` : `Good idea. ${v.ad.en}: ${YERLER[v.id][3]}.`))), hal: e ? 1 : 3, aks: v.aks, dugme: e ? [sor("Başka yer öner", "Suggest another place"), ...dugmeler(v).slice(0, 1)] : dugmeler(v) };
    }
    if ((g || yerler.length) && !ask && / (gidiyoruz|gidiyorum|yola ciktik|yola ciktim|cikiyoruz|on our way|heading there) /.test(t) && !/ (hafta\w*|yarin|ay|yaz|gelecek|onumuzdeki) /.test(t)) {
      const v = yerler[0] || g.v;
      return { metin: ikili((d) => (d === "tr" ? `İyi yolculuklar! ${v.e || v.ad.tr} giden yolu haritada açabilirim.` : `Have a safe trip! I can open the route to ${v.ad.en} on the map.`)), hal: 3, dugme: dugmeler(v) };
    }
    if (giren && !ask && !yeni.includes("gun") && (g || BEGENDI.test(t))) {
      const s2 = siradaki();
      odak = giren;
      return { metin: ikili((d) => (d === "tr" ? `Güzel seçim, ${giren.i || giren.ad.tr} aklıma yazdım. ` : `Good choice, I’ll remember ${giren.ad.en}. `) + s2.soz[d]), bek: s2.bek, hal: 3, aks: giren.aks, dugme: s2.dugme };
    }
    const mev = t.match(/ (?:bence|i think|i prefer) .*?(ilkbahar|sonbahar|yaz|kis|spring|autumn|fall|summer|winter)\w* (?:daha|is|guzel)/);
    if (mev && !ask) {
      h.mevsim = { ilkbahar: "ilkbahar", spring: "ilkbahar", yaz: "yaz", summer: "yaz", kis: "kis", winter: "kis" }[mev[1]] || "sonbahar";
      return ekle(y("Olur, zevk meselesi.", "Fair enough, tastes differ."), tek({ kis: ["kışın", "winter"], yaz: ["yazın", "summer"], ilkbahar: ["ilkbahar", "spring"], sonbahar: ["sonbahar", "autumn"] }[h.mevsim][dil() === "en" ? 1 : 0], ""));
    }
    if (/ (katilmiyor\w*|bence .* daha (guzel|iyi)|i disagree|i prefer) /.test(t) && !ask) {
      if (giren) return { metin: ikili((d) => (d === "tr" ? `Olur, zevk meselesi. ${giren.ad.tr} ${dada(giren.ad.tr)} güzel seçim, plan yaparsak onu başa koyarım.` : `Fair enough, tastes differ. ${giren.ad.en} is a good choice too; I’ll put it first if we make a plan.`)), hal: 3, dugme: [PLAN, ...dugmeler(giren).slice(0, 2)], bek: "planister" };
    }

    /* Yer önerisi: kişiye göre ya da "başka", "3 tane" denmişse */
    const adet = t.match(/ (\d|iki|uc|dort|bes|two|three|four|five) (tane |adet )?(yer|gol|places?|lakes?)\w* /);
    const istek = / (yer|nere\w*|baska|bir yer|places?|somewhere) (\w+ ){0,3}(oner\w*|soyle\w*|soyler|lazim|ariyor\w*|goster\w*) | (onerir\w*|onersene|tavsiye ed\w*|recommend|suggest) | where should (i|we) go | need somewhere | (gidilecek|gezilecek|gidecegimiz|gidebilecegimiz)( \w+){0,3} yer $/.test(t) && !(g && !/ baska /.test(t)) && !/ (otel|pansiyon|bungalov|bungalow|lokanta|restoran|mekan|kofte|yemek|yemeg|corba|kahvalti|kafe|kaplica|termal|kamp|film|dizi|kitap|sarki|muzik|hotel|restaurant|cafe|movie|book|song|lakes? allow)\w* /.test(t);
    if (adet && (istek || / (soyle\w*|say|yaz|name|list) /.test(t)) || (istek && !yerler.length && !/ (canim|moral\w*|gunbatimi|gun batimi|manzara|tarihi|ayrild\w*) /.test(t) && (etkenler().length || / (baska|another|else) /.test(t)))) {
      const c0 = tek(soru, "");
      if (!adet && c0.konu && !GENEL.has(c0.konu)) return c0;
      const c = oner(adet ? Math.min(SAYI[adet[1]] || +adet[1], 5) : 1, / (baska|another|else) /.test(t));
      if (c) return c;
    }
    if (h.gun && yeni.includes("gun") && ask && / (nere\w*|ne yap\w*|neler|where|what) /.test(t)) return plan();

    /* Gezisini anlatıyor: aklında tut, eksik olanı sor */
    const genel = yeni.filter((x) => !["kamp", "evcil", "kayak", "termal", "foto", "yemek", "doga", "tarih", "sakin"].includes(x));
    if (yeni.length && bek !== "sever" && !(ask && !/ (dimi|di mi|degil mi) /.test(t)) && !yerler.length && (genel.length || (h.gun && !["kamp", "evcil"].some((x) => yeni.includes(x)))) && !(yeni.length === 1 && yeni[0] === "mevsim" && !gezMi(t))) {
      if (!yeni.some((x) => ["gun", "arac", "cocuk", "yasli", "aile", "es", "grup", "yalniz", "mevsim"].includes(x))) {
        const c = tek(soru, bek);
        if (!c.bilinmez && !c.sohbet) return c;
      }
      const s2 = siradaki();
      const goster = yeni.slice(0, 4);
      const nefes = / (bunald\w*|yoruld\w*|yorgun\w*|stres\w*|rough|burned out|overwhelmed|exhausted|tired|stressed) /.test(t);
      return { metin: ikili((d) => (nefes ? (d === "tr" ? "Biraz nefes almak iyi gelecek. " : "A break will do you good. ") : "") + (d === "tr" ? "Tamam, aklımda: " : "Got it: ") + say(goster, d) + ". " + s2.soz[d]), bek: s2.bek, hal: 3, dugme: s2.dugme };
    }

    /* Bir mesajda iki soru */
    const p = soru.split(/\s(?:bi\s?de|bir\s?de|ayrıca|ayrica|and also)\s|\?\s+(?=\S+\s+\S+)|\sand\s(?=(?:is|are|do|does|can|where|what|how|which|when)\s)/i).map((x) => x.trim()).filter((x) => x.split(/\s+/).length > 1);
    if (p.length === 2 && (soruMu(p[1]) || SORUBASI.test(sade(p[1]) + " ")) && (soruMu(p[0]) || SORUBASI.test(sade(p[0]) + " "))) {
      const biri = (x) => {
        const v = yerleriBul(x).length ? null : yerler[0];
        const gg = v ? null : gonderme(` ${sade(x)} `);
        return tek((gg ? gg.t.trim() : v ? `${sade(v.ad.tr)} ${x}` : x) + "?", "");
      };
      const c = p.map(biri).filter((x) => x && !x.bilinmez && !x.sohbet && !x.ciddi);
      if (c.length === 2 && c[0].metin.tr !== c[1].metin.tr) {
        const kis = (x, d) => cumleler(x.metin[d]).slice(0, 3).join(" ");
        const dg = [...(c[0].dugme || []).slice(0, 2), ...(c[1].dugme || []).slice(0, 2)].filter(Boolean);
        return { metin: ikili((d) => `${kis(c[0], d)}\n${kis(c[1], d)}`), hal: c[0].hal, aks: c[0].aks, dugme: dg.filter((a, i) => dg.findIndex((b) => b.y.tr === a.y.tr) === i) };
      }
      if (c.length) return { ...c[0], git: null };
    }

    const c = tek(g ? g.t.trim() + (ask ? "?" : "") : soru, bek);
    if (!ask && c.bilinmez && h.gezi && gezMi(t)) { const s2 = siradaki(); return { metin: ikili((d) => (d === "tr" ? "Tamam, not ettim. " : "All right, noted. ") + s2.soz[d]), bek: s2.bek, hal: 1, dugme: s2.dugme }; }
    if (!yerler.some((v) => v.id !== "merkez") && !ask && / vazgec\w* /.test(t) && !c.bilinmez && !c.sohbet) return ekle(y("Olur, fikir değiştirmek serbest.", "Sure, you can always change your mind."), c.konu === "kamp" ? tek(dil() === "en" ? "hotel" : "otel", "") : c);
    if (!yerler.some((v) => v.id !== "merkez") && !ask && / vazgec\w* /.test(t)) return { metin: y("Olur, fikir değiştirmek serbest. Nasıl istersin?", "Sure, you can always change your mind. What would you like instead?"), hal: 1, sohbet: true, bek: "" };
    /* Yer adı kullanıcıdan değil bizden geldiyse sayfayı kaydırma */
    if (g && c.git && !/ (goster\w*|gotur\w*|show|take me) /.test(t)) return { metin: g.v, hal: 1, aks: g.v.aks, dugme: dugmeler(g.v) };
    /* Aynı cevabı üst üste verme */
    if (sonCevap && !ask && !c.git && !c.sohbet && c.metin.tr === sonCevap.metin.tr) return { metin: y("Olabilir, sen bilirsin.", "Could be, it’s up to you."), hal: 1, sohbet: true };
    if (sonCevap && !c.git && !c.ciddi && !c.sohbet && c.metin.tr === sonCevap.metin.tr && sade(soru) !== sonSoru && (g || / (neden|niye|emin|yani|ama|why|but|sure) /.test(t))) return { metin: y("Bu konuda bildiğim bu kadar, fazlasını uydurmak istemem. Başka ne merak ediyorsun?", "That’s all I know about this, and I won’t make up more. What else are you curious about?"), hal: 1, dugme: c.dugme };
    return c;
  }

  return { cevap, hatirla };
};
