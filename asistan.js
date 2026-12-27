/* ==========================================================================
   GEYİK ASİSTAN — motor
   Köşede bekler; soruyu anlar, cevaplar ve sayfada ilgili yere götürür.
   Bildikleri asistan-cevaplar.js, günlük sohbeti asistan-sohbet.js dosyasında;
   ikisi de asistan ilk açılırken yüklenir.
   Yapay zekâ ya da sunucu kullanmaz, yazılanlar hiçbir yere gönderilmez.
   ========================================================================== */
(() => {
  "use strict";

  const SITE = window.BOLU_SITE;
  const geyikHtml = window.BOLU_GEYIK;
  if (!SITE || !geyikHtml) return;

  const CIZIM = "assets/images/quiz/";
  const EN_COK_MESAJ = 30;
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const telefon = matchMedia("(max-width: 700px)");
  const dil = () => (document.documentElement.lang === "en" ? "en" : "tr");
  const oku = (m) => (typeof m === "function" ? m() : m)[dil()];

  let bilgi = null; /* asistan-cevaplar.js */
  let yukleme = null;
  let hafiza = null; /* asistan-hafiza.js */
  let dizin = null; /* aranmaya hazır kökler */
  let durum = "kapali"; /* kapali | acik | kisa */
  let mesajlar = [];
  let dugmeler = [];
  let sonYer = null; /* "peki kaç km?" gibi devam soruları için */
  let bekleyen = 0; /* düşünme payının zamanlayıcısı */
  let bekleyenCevap = null;

  /* ---------------- İskelet ---------------- */
  const KAPALI_SOZ = {
    tr: { dugme: "Bana sor", ac: "Ayvaz’a sor, site asistanını aç", selam: "Hoş geldin, ben Ayvaz! Aradığın bir şey olursa buradayım.", hata: "Cevaplarım yüklenemedi. Sayfayı yenileyip tekrar dener misin?" },
    en: { dugme: "Ask me", ac: "Ask Ayvaz, open the site assistant", selam: "Welcome, I’m Ayvaz! I’m here if you’re looking for something.", hata: "My answers didn’t load. Please refresh the page and try again." }
  };

  const kok = document.createElement("div");
  kok.className = "as";
  kok.dataset.durum = "kapali";
  kok.innerHTML = `
    <p class="as-selam" hidden></p>
    <button type="button" class="as-ac" aria-expanded="false" aria-controls="as-panel">
      <span class="as-sor"></span><span class="as-figur">${geyikHtml(1, "", "")}</span>
    </button>
    <section id="as-panel" class="as-panel" aria-labelledby="as-baslik" hidden>
      <div class="as-ust">
        <div class="as-kes" aria-hidden="true"></div>
        <h2 id="as-baslik"></h2>
        <button type="button" class="as-kapat"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
      </div>
      <div class="as-akis" role="log" aria-live="polite"></div>
      <div class="as-cip"></div>
      <form class="as-form" autocomplete="off">
        <input type="text" maxlength="120" enterkeyhint="send" autocapitalize="sentences" />
        <button type="submit"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg></button>
      </form>
    </section>`;
  document.body.appendChild(kok);

  const $ = (s) => kok.querySelector(s);
  const selam = $(".as-selam"), acDugme = $(".as-ac"), panel = $(".as-panel"), kes = $(".as-kes");
  const akis = $(".as-akis"), cip = $(".as-cip"), form = $(".as-form"), kutu = $(".as-form input");

  function yaziDil() {
    const k = KAPALI_SOZ[dil()];
    $(".as-sor").textContent = k.dugme;
    acDugme.setAttribute("aria-label", k.ac);
    selam.textContent = selam.dataset.hata ? k.hata : k.selam;
    if (!bilgi) return;
    const s = bilgi.SOZ;
    $("#as-baslik").textContent = oku(s.baslik);
    $(".as-kapat").setAttribute("aria-label", oku(s.kapat));
    form.querySelector("button").setAttribute("aria-label", oku(s.gonder));
    kutu.placeholder = oku(s.yer);
    kutu.setAttribute("aria-label", oku(s.yer));
  }

  function geyik(durus, aks) {
    /* Atkının birinci duruş için çizimi yok */
    const p = aks === "spor" && durus < 2 ? 3 : durus;
    const anahtar = p + (aks || "");
    if (kes.dataset.p === anahtar) return;
    kes.innerHTML = geyikHtml(p, aks || "", kes.dataset.aks || "");
    kes.dataset.p = anahtar;
    kes.dataset.aks = aks || "";
    kes.dataset.durus = p;
  }

  /* ---------------- Yükleme ---------------- */
  function yukle() {
    if (window.BOLU_ASISTAN && window.BOLU_SOHBET && window.BOLU_HAFIZA) return Promise.resolve();
    if (!yukleme) {
      yukleme = Promise.all(["asistan-cevaplar.js", "asistan-sohbet.js", "asistan-hafiza.js"].map((ad_) => new Promise((tamam, hata) => {
        const e = document.createElement("script");
        e.src = ad_;
        e.onload = tamam;
        e.onerror = () => { yukleme = null; e.remove(); hata(); };
        document.head.appendChild(e);
      })));
      [2, 3, 4].forEach((p) => { const g = new Image(); g.src = `${CIZIM}geyik-${p}.webp`; });
    }
    return yukleme;
  }

  /* ---------------- Anlama ---------------- */
  const sade = (s) => SITE.norm(s).replace(/[’'`´]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

  /* Kök kelimenin başında mı? Son harf yumuşayabilir: "ekmek" → "ekmeği", "kebap" → "kebabı" */
  const ES = { p: "b", b: "p", t: "d", d: "t", k: "g", g: "k" };
  function uyar(yazi, { k, tam }) {
    if (tam) return yazi === k;
    const son = ES[k[k.length - 1]];
    return yazi.startsWith(k) || (!!son && k.length > 3 && yazi.startsWith(k.slice(0, -1) + son));
  }

  /* "|" ile ayrılmış seçenekler → [[{k: kök, tam}], …] */
  function kokler(metin) {
    return metin.replace(/\bsu an\b/g, "suan").split("|").map((secenek) => {
      const s = secenek.trim().split(" ");
      return s.map((k) => ({ k: sade(k.replace("=", "")), tam: k.endsWith("=") || k.length < (s.length > 1 ? 3 : 4) }));
    });
  }

  function hazirla() {
    bilgi = window.BOLU_ASISTAN;
    dizin = {
      varlik: bilgi.VARLIKLAR.map((v) => ({ v, s: kokler(v.anahtar) })),
      konu: bilgi.KONULAR.map((v) => ({ v, s: kokler(v.anahtar) })),
      nitelik: Object.entries(bilgi.NITELIK).map(([v, a]) => ({ v, s: kokler(a) })),
      bos: new Set(bilgi.BOS.map(sade)),
      argo: bilgi.ARGO,
      /* Günlük konuşma kelimeleri yer adının yanlış yazılmışı sanılmasın */
      bilinen: new Set(Object.values(window.BOLU_SOHBET.ORNEK).join("|").split(/[| ]/))
    };
    sohbetHazirla();
    hafiza = window.BOLU_HAFIZA({
      sade, bul, dil, tek: tekCevap, dugmeler: yerDugmeleri,
      yerleriBul: (soru) => (soru === null ? bilgi.VARLIKLAR : varliklar(ayir(soru)).map((x) => x.v)),
      soruMu: (soru) => soruMu(soru, ayir(soru)),
      yerYaz: (v) => { sonYer = v.kart ? bul(v.kart) : v; }
    });
    yaziDil();
  }

  /* İki kelime arasındaki harf farkı (yer değiştirme tek hata sayılır) */
  function fark(a, b) {
    const t = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) t[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) t[i][j] = Math.min(t[i][j], t[i - 2][j - 2] + 1);
      }
    }
    return t[a.length][b.length];
  }

  function yakinMi(kelime, k) {
    if (kelime[0] !== k[0]) return false;
    const izin = k.length > 8 ? 2 : 1;
    for (let n = k.length - 1; n <= k.length + 1; n++) {
      if (n <= kelime.length && fark(kelime.slice(0, n), k) <= izin) return true;
    }
    return false;
  }

  /* Soruyu kelimelere ayırır; bitişik yazım için komşu ikilileri de ekler */
  function ayir(soru) {
    const w = sade(soru).replace(/\bsu an(da)?\b/g, "suan").replace(BITISIK, "$1yor mu$2").split(" ").flatMap((x) => (x in dizin.argo ? dizin.argo[x].split(" ") : x)).filter(Boolean).slice(0, 40);
    const tumKokler = [...dizin.varlik, ...dizin.konu, ...dizin.nitelik].flatMap((x) => x.s.flat());
    return w.map((yazi, i) => ({
      yazi,
      ikili: w[i + 1] ? yazi + w[i + 1] : "",
      /* Tanınan ya da boş bir kelime yazım hatası sayılmaz */
      hatali: yazi.length > 3 && !dizin.bos.has(yazi) && !dizin.bilinen.has(yazi) && !tumKokler.some((p) => uyar(yazi, p))
    }));
  }

  /* Bir seçeneğin bütün kökleri geçiyorsa puanını ve kelimelerini döndürür */
  const SORU = new Set("kac ne nasil en hangi nerede nereden nereye bir iki uc dort 1 2 3 4 how what where".split(" "));

  /* enKisa: yazım hatası aranacak en kısa kök (yer adları 5, konular 7, 0 = arama) */
  function eslesme(secenekler, w, enKisa = 5) {
    let en = null;
    for (const s of secenekler) {
      const yer = new Set();
      let puan = 0;
      for (const p of s) {
        const { k, tam } = p;
        /* "kaç saat", "ne yenir": soru sözcüğünün ardından gelen kelime uzakta olmamalı */
        const yakin = s.length > 1 && p === s[1] && SORU.has(s[0].k) ? [...yer][0] : -1;
        const uygun = (n) => !yer.has(n) && (yakin < 0 || (n > yakin && n <= yakin + 3));
        let i = w.findIndex((x, n) => uygun(n) && uyar(x.yazi, p));
        let deger = Math.min(k.length, 8);
        if (i < 0 && !tam && k.length > 6) {
          i = w.findIndex((x, n) => !yer.has(n) && !yer.has(n + 1) && x.ikili.startsWith(k));
          if (i >= 0) yer.add(i + 1);
        }
        if (i < 0 && enKisa && !tam && k.length >= enKisa) {
          i = w.findIndex((x, n) => x.hatali && !yer.has(n) && yakinMi(x.yazi, k));
          deger *= 0.6;
        }
        if (i < 0) { puan = 0; break; }
        yer.add(i);
        puan += deger;
      }
      if (!puan) continue;
      puan += (s.length - 1) * 4;
      if (!en || puan > en.puan) en = { puan, yer };
    }
    return en;
  }

  /* Geçen yerler: en uzun eşleşme önce, aynı kelime iki kez kullanılmaz */
  function varliklar(w) {
    const dolu = new Set(), bulunan = [];
    dizin.varlik.map((x) => ({ v: x.v, e: eslesme(x.s, w) })).filter((x) => x.e)
      .sort((a, b) => b.e.puan - a.e.puan)
      .forEach((x) => {
        if ([...x.e.yer].some((i) => dolu.has(i))) return;
        x.e.yer.forEach((i) => dolu.add(i));
        /* "Abant değil, Gölcük dedim" */
        const n = w[Math.max(...x.e.yer) + 1];
        if (!(n && n.yazi === "degil")) bulunan.push(x);
      });
    /* "Sünnet Gölü merkeze ne kadar uzak": merkez burada yer değil, ölçü */
    let son = bulunan.length > 1 ? bulunan.filter((x) => x.v.id !== "merkez") : bulunan;
    /* "Göynük Zafer Kulesi": karşılaştırma yoksa ilçe değil, içindeki yer soruluyor */
    if (son.some((x) => x.v.tur !== "ilce") && son.some((x) => x.v.tur === "ilce") && !son.some((x) => { const n = w[Math.max(...x.e.yer) + 1]; return n && KIYAS.has(n.yazi); })) son = son.filter((x) => x.v.tur !== "ilce");
    return son.sort((a, b) => Math.min(...a.e.yer) - Math.min(...b.e.yer));
  }
  const KIYAS = new Set("mi mu yoksa veya or vs versus".split(" "));

  /* ---------------- Cevap kurma ---------------- */
  const ikili = (f) => ({ tr: f("tr"), en: f("en") });
  const bul = (id) => bilgi.VARLIKLAR.find((v) => v.id === id);

  function yerDugmeleri(v) {
    const s = bilgi.SOZ;
    if (v.tur === "yemek") return [{ y: ikili((d) => (d === "tr" ? "Fotoğrafını göster" : "Show the photo")), git: v.id }, s.neYenir && { y: s.neYenir, sor: s.neYenir }];
    const goster = { y: ikili((d) => (d === "tr" ? `${v.i || v.ad.tr + "’nü"} göster` : `Show ${v.ad.en}`)), git: v.id };
    if (v.tur === "nokta") goster.y = ikili((d) => (d === "tr" ? "Yerini göster" : "Show it on the page"));
    const d = [goster];
    if (v.rota) d.push({ y: s.tarif, rota: v.rota });
    if (v.tur === "ilce") d.push({ y: s.neYenir, nitelik: ["yemek", v.id] }, { y: s.neGezilir, nitelik: ["gez", v.id] });
    return d;
  }

  function goturCevap(v) {
    const k = v.tur === "nokta" && v.kart ? bul(v.kart) : v;
    const git = { hedef: v.id };
    if (v.tur === "nokta" || v.tur === "yemek") return { metin: v, aks: v.aks || (v.tur === "yemek" ? "asci" : ""), git, dugme: v.tur === "yemek" ? [] : yerDugmeleri(k).slice(1, 3) };
    const ac = { y: v.tur === "ilce" ? bilgi.SOZ.ilceAc : bilgi.SOZ.yerAc, ac: v.id };
    /* "Mengen’e geldik. Mengen, usta…" yerine "Mengen’e geldik. Usta…" */
    const bas = [`${v.ad.tr}, `, `${v.ad.tr}; `].find((x) => v.tr.startsWith(x));
    const tr = bas ? v.tr.charAt(bas.length).toLocaleUpperCase("tr") + v.tr.slice(bas.length + 1) : v.tr;
    return {
      metin: { tr: `${v.e} geldik. ${tr}`, en: `Here we are. ${v.en}` },
      aks: v.aks, git, dugme: [ac, ...yerDugmeleri(v).slice(1, 3)]
    };
  }

  function nitelikCevap(n, v) {
    const temel = { aks: v.aks, dugme: yerDugmeleri(v).slice(0, 2) };
    const kart = v.kart ? bul(v.kart) : null;
    if (n === "git") return goturCevap(v);
    if (v.tur === "yemek" && n === "deger") return { ...temel, aks: "asci", metin: ikili((d) => (d === "tr" ? "Bence denemeye değer. " : "I think it’s worth trying. ") + v[d]) };
    if (v.tur === "yemek") return n === "nerede" || n === "yemek" ? { ...temel, aks: "asci", metin: v } : null;
    if (n === "rota" || n === "km") {
      const sure = n === "km" ? { tr: " Süre yola ve havaya göre değişir, yol tarifinden bakabilirsin.", en: " Travel time depends on the road and weather; the directions will show it." } : { tr: " Yolu haritada açabilirim.", en: " I can open the route on the map." };
      if (v.km) return { ...temel, metin: ikili((d) => (d === "tr" ? `${v.ad.tr}, Bolu merkeze yaklaşık ${v.km} kilometre.` : `${v.ad.en} is about ${v.km} km from the center of Bolu.`) + (v.rota ? sure[d] : "")), dugme: v.rota ? [{ y: bilgi.SOZ.tarif, rota: v.rota }, temel.dugme[0]] : temel.dugme };
      if (v.id === "merkez") return konuCevap(bilgi.KONULAR.find((k) => k.id === "ulasim"));
      if (v.nerede) return { ...temel, metin: v.rota && n === "km" ? ikili((d) => `${v.nerede[d]} ${d === "tr" ? "Tam mesafeyi yol tarifinden görebilirsin." : "The directions will show the exact distance."}`) : v.nerede, dugme: v.rota ? [{ y: bilgi.SOZ.tarif, rota: v.rota }, temel.dugme[0]] : [temel.dugme[0], ...(kart ? [{ y: ikili((d) => (d === "tr" ? `${kart.ad.tr} yolu` : `Route to ${kart.ad.en}`)), rota: kart.rota }] : [])] };
      return { ...temel, metin: v };
    }
    if (n === "nerede") {
      if (v.nerede) return { ...temel, metin: v.nerede };
      if (v.yon) return { ...temel, metin: ikili((d) => (d === "tr" ? `${v.ad.tr}, Bolu merkezin ${v.yon.tr}; yaklaşık ${v.km} kilometre uzakta.` : `${v.ad.en} is about ${v.km} km ${v.yon.en} of the center of Bolu.`)) };
      return nitelikCevap("km", v);
    }
    if (n === "nufus" && v.tur === "ilce") {
      const p = SITE.district(v.id).population.replace("~", "");
      return { ...temel, metin: ikili((d) => (d === "tr" ? `${v.ad.tr} ilçesinin nüfusu yaklaşık ${p}.` : `${v.ad.en} has a population of about ${p.replace(".", ",")}.`)) };
    }
    if (n === "rakim") {
      const r = v.rakim || (v.tur === "ilce" && SITE.district(v.id).altitude.replace(" m", ""));
      if (r) return { ...temel, metin: ikili((d) => (d === "tr" ? `${v.ad.tr} yaklaşık ${r} metre yükseklikte.` : `${v.ad.en} is at about ${r.replace(/\./g, ",")} m.`)) };
    }
    if (n === "deger") return { ...temel, metin: ikili((d) => (d === "tr" ? "Bence değer. " : "I think so. ") + v[d]) };
    if (n === "zaman" && v.zaman) return { ...temel, metin: v.zaman };
    if (n === "yemek" && v.yemek) return { ...temel, aks: "asci", metin: v.yemek };
    if (n === "gez" && v.gez) return { ...temel, metin: v.gez };
    return null;
  }

  /* "Abant mı Gölcük mü": her birinin öne çıkan yanı ve yakın olanı */
  function kiyasCevap(ad) {
    const oz = (v, d) => (bilgi.OZ[v.id] ? oku2(bilgi.OZ[v.id], d) : "");
    const olan = ad.filter((v) => bilgi.OZ[v.id]);
    const dugme = ad.map((v) => ({ y: v.ad, git: v.id }));
    if (olan.length < 2) return { metin: bilgi.SOZ.kararsiz, dugme };
    const yakin = olan.every((v) => v.km) && [...olan].sort((a, b) => a.km - b.km)[0];
    return {
      metin: ikili((d) => (d === "tr" ? "Ne aradığına bağlı. " : "It depends on what you want. ")
        + olan.map((v) => `${v.ad[d]}: ${oz(v, d)}.`).join(" ")
        + (yakin ? (d === "tr" ? ` Vaktin azsa ${yakin.ad.tr} merkeze daha yakın, ${yakin.km} kilometre.` : ` If you are short of time, ${yakin.ad.en} is closer to the center, at ${yakin.km} km.`) : "")),
      dugme
    };
  }
  const oku2 = (y, d) => y[d];

  /* Kelimeyle yakalanan sohbet konuları da sohbet cevaplarını kullanır */
  const ESLE = { selam: "selam", nasilsin: "nasilsin", tesekkur: "tesekkur", veda: "veda", olur: "evet", hayir: "hayir", laf: "laf", kim: "bot", begeni: "iltifat", saka: "fikra" };
  function konuCevap(k) {
    if (k.id in ESLE) return sohbetCevap(ESLE[k.id]);
    return { konu: k.id, metin: k, aks: k.aks, hal: k.hal, ciddi: k.ciddi, git: k.git && { hedef: k.git }, dugme: k.dugme || [] };
  }

  function havaCevap(yarin, v) {
    const s = bilgi.SOZ, h = SITE.weather();
    if (!h) return { metin: s.havaYok, hal: 4, dugme: s.havaDugme };
    const metin = () => {
      const g = SITE.weather() || h;
      const gok = g.label.toLocaleLowerCase(dil());
      return {
        tr: `${yarin ? "İlerideki günleri bilmiyorum, yanlış bilgi vermek de istemem. " : ""}Şu an Bolu merkezde hava ${g.temp}°C ve ${gok}.${v && v.id !== "merkez" ? " Yükseklere çıktıkça hava daha soğuk olabilir." : ""}`,
        en: `${yarin ? "I don’t know the coming days and I’d rather not guess. " : ""}Right now it is ${g.temp}°C and ${gok} in the center of Bolu.${v && v.id !== "merkez" ? " It can be colder higher up." : ""}`
      };
    };
    return { metin, hal: yarin ? 4 : 1, aks: h.temp <= 3 ? "bere" : "", dugme: s.havaDugme };
  }

  /* ---------------- Sitenin yazılarında arama ----------------
     Hazır cevap yoksa sayfadaki cümlelerden soruya gerçekten uyanı bulur. */
  let yazilar = null, yaziDili = "";
  function yaziTopla() {
    if (yazilar && yaziDili === dil()) return yazilar;
    yaziDili = dil();
    const ham = SITE.texts().map((t) => ({ ad: t.name, id: t.id, metin: t.text }));
    document.querySelectorAll(".faq-item").forEach((e) => ham.push({ ad: e.querySelector(".faq-q").textContent, git: "#sorular", metin: e.querySelector(".faq-a").textContent }));
    document.querySelectorAll("main section[id] p, main section[id] li").forEach((e) => {
      const b = e.closest("section[id]");
      if (b.id === "quiz" || b.id === "sorular" || b.id === "hero" || e.closest(".as, [hidden]")) return;
      const kart = e.closest("article, .campus-card, li");
      const h = kart && kart.querySelector("h3, h4");
      ham.push({ ad: h ? h.textContent : "", git: `#${b.id}`, metin: e.textContent });
    });
    const gorulen = new Set();
    yazilar = ham.flatMap((h) => h.metin.replace(/\s+/g, " ").trim().split(/(?<=[.!?;])\s+(?=[A-ZÇĞİÖŞÜ0-9])/).map((c) => ({ ...h, metin: c })))
      .filter((h) => h.metin.length > 35 && h.metin.length < 330 && /[.!]$/.test(h.metin) && !gorulen.has(h.metin) && gorulen.add(h.metin))
      .map((h) => ({ ...h, k: sade(`${h.ad} ${h.metin}`).split(" ") }));
    return yazilar;
  }

  /* Ekleri atmak için kelimenin ilk harfleri karşılaştırılır */
  const govde = (x) => x.slice(0, x.length > 7 ? 6 : x.length > 5 ? 5 : x.length);
  function sitedeAra(w, v) {
    const aranan = [...new Set(w.map((x) => x.yazi).filter((x) => x.length > 2 && !dizin.bos.has(x)).map(govde))];
    if (!aranan.length) return null;
    let hepsi = yaziTopla();
    if (v) { /* yalnızca sorulan yerden söz eden cümleler */
      const ad = sade(v.ad[dil()]).split(" ")[0];
      hepsi = hepsi.filter((y) => y.id === v.id || y.k.some((x) => x.startsWith(ad)));
      if (!hepsi.length) return null;
    }
    const agirlik = aranan.map((g) => {
      const n = hepsi.filter((y) => y.k.some((x) => x.startsWith(g))).length;
      return n ? Math.log(1 + hepsi.length / n) : 4;
    });
    const toplam = agirlik.reduce((a, b) => a + b, 0);
    let en = null;
    for (const y of hepsi) {
      let puan = 0, tutan = 0;
      aranan.forEach((g, i) => { if (y.k.some((x) => x.startsWith(g))) { puan += agirlik[i]; tutan++; } });
      const oran = puan / toplam;
      if (oran > 0.66 && (tutan > 1 || aranan.length === 1) && (!en || oran > en.oran)) en = { y, oran };
    }
    return en && en.y;
  }

  function siteCevap(b, w) {
    const tur = soruTuru(w), kesin = tur === "kac" || tur === "zaman" || tur === "neden";
    const v = b.id && bul(b.id);
    const d = v ? yerDugmeleri(v).slice(0, 2) : [{ y: bilgi.SOZ.bolumGoster, git: b.git }];
    return { metin: ikili((dl) => (kesin ? `${bilgi.SOZ.bilmem[tur][dl]} ${bilgi.SOZ.sitedeAz[dl]}` : bilgi.SOZ.sitede[dl]) + b.metin), hal: 3, aks: "gozluk", dugme: d };
  }

  function soruTuru(w) {
    const var_ = (...a) => w.some((x) => a.includes(x.yazi));
    const son = w.length ? w[w.length - 1].yazi : "";
    return var_("neden", "niye", "nicin", "why") ? "neden"
      : var_("kim", "kimdir", "kimin", "kimdi", "who") ? "kim"
      : var_("nerede", "nereden", "neresi", "nereye", "where") ? "nerede"
      : var_("saat", "tarihte", "yilinda", "when") || w.some((x, i) => /^(ne|hangi)$/.test(x.yazi) && w[i + 1] && w[i + 1].yazi === "zaman") ? "zaman"
      : var_("kac", "many", "much") || w.some((x, i) => x.yazi === "ne" && w[i + 1] && w[i + 1].yazi === "kadar") ? "kac"
      : /^m[iu]/.test(son) || var_("mi", "mu", "misin", "musun", "miyim", "miyiz") || /^(is|are|do|does|can|will)$/.test(w.length ? w[0].yazi : "") ? "evet" : "genel";
  }

  const soruMu = (soru, w) => soru.includes("?") || w.some((x) => SORU_KELIME.test(x.yazi) || (dil() === "en" && SORU_EN.test(x.yazi)));

  /* Bilinmeyen soru: ne sorulduğuna göre dürüst bir söz, ardından doğru bir bilgi */
  function bilmemCevap(soru, w, v) {
    const s = bilgi.SOZ;
    const t = soruTuru(w);
    const tur = t === "evet" && v && v.tur !== "yemek" ? "evetYer" : t;
    const bas = s.bilmem[tur];
    if (v && !soruMu(soru, w)) {
      if (w.some((x) => GECMIS.test(x.yazi))) return sohbetCevap("gittim");
      const giris = sirayla("yerSoz", sohbet.SOZ.yerSoz);
      return { metin: ikili((d) => `${giris[d]} ${v[d]}`), hal: 3, aks: v.aks, dugme: yerDugmeleri(v) };
    }
    /* "Kule kaç yılında yapılmış": tarih zaten cevabın içinde */
    if (v && ((t === "zaman" && w.some((x) => /^(yil|year|built)/.test(x.yazi)) && /\d{4}/.test(v.tr)) || (w.some((x) => /^(derece|degree|hot$)/.test(x.yazi)) && /\d+ derece/.test(v.tr)))) return { metin: v, aks: v.aks, dugme: yerDugmeleri(v) };
    if (v) return { bilinmez: true, metin: ikili((d) => `${bas[d]} ${s.amaYer[d]} ${v[d]}`), hal: 4, aks: v.aks, dugme: yerDugmeleri(v) };
    /* Tek iki kelimelik aramada sitedeki başlıklar işe yarar */
    const dolu = w.filter((x) => x.yazi.length > 2 && !dizin.bos.has(x.yazi));
    if (dolu.length && dolu.length < 3) {
      const cikan = SITE.find(dolu.map((x) => x.yazi).join(" ")).filter((m) => m.score > 1).slice(0, 3);
      if (cikan.length) return { metin: s.bulunan, hal: 2, dugme: cikan.map(({ it }) => ({ y: { tr: it.title, en: it.titleEn || it.title }, sonuc: it })) };
    }
    const acik = acikUc(w, soruMu(soru, w));
    if (acik) return acik;
    if (!w.some((x) => /^bolu/.test(x.yazi))) return { ...soz(sirayla("bilmez", sohbet.SOZ.bilmez), 4), bilinmez: true };
    const devam = sirayla("devam", sohbet.SOZ.devam);
    return { bilinmez: true, metin: ikili((d) => `${bas[d]} ${devam[d]}`), hal: 4, dugme: s.bilmemDugme.slice(0, 3) };
  }

  /* Küçük hesaplar ve takvim: yanlış söylenemeyecek şeyler */
  function hesapCevap(soru, w) {
    soru = soru.replace(/(\d)\s*(çarpı|kere|times)\s*(?=\d)/gi, "$1*").replace(/(\d)\s*(artı|plus)\s*(?=\d)/gi, "$1+")
      .replace(/(\d)\s*(eksi|minus)\s*(?=\d)/gi, "$1-").replace(/(\d)\s*(bölü|divided by)\s*(?=\d)/gi, "$1/");
    const h = soru.replace(/,/g, ".").match(/(-?\d+(?:\.\d+)?)\s*([+\-x*×/÷:])\s*(\d+(?:\.\d+)?)/);
    if (h && !/[a-zçğıöşü]{4}/i.test(soru.replace(h[0], "").replace(/kaç|kac|eder|yapar|what|nedir|bakal[ıi]m|s[öo]yle|sence|peki|acaba|tamam|zaman|bana|hemen|equals|tell/gi, ""))) {
      const a = +h[1], b = +h[3], i = h[2];
      if ("/÷:".includes(i) && !b) return null;
      const r = i === "+" ? a + b : i === "-" ? a - b : "/÷:".includes(i) ? a / b : a * b;
      const t = String(Math.round(r * 1000) / 1000);
      return { metin: { tr: `${t.replace(".", ",")} eder. Bolu sorularında daha da iyiyim.`, en: `That makes ${t}. I’m even better with questions about Bolu.` }, hal: 3, aks: "gozluk", dugme: [bilgi.SOZ.bilmemDugme[0]] };
    }
    const q = w.map((x) => x.yazi).join(" ");
    if (/gunlerden ne|ayin kaci|bugun gunler|bugun ne gun|what day is|todays date|what date/.test(q)) {
      const t = new Date();
      const y = (d) => t.toLocaleDateString(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      return { metin: { tr: `Bugün ${y("tr-TR")}.`, en: `Today is ${y("en-GB")}.` }, hal: 3 };
    }
    if (/^(suan )?saat kac( oldu)?$|^what time is it( now)?$/.test(q)) {
      const y = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      return { metin: { tr: `Cihazına göre saat ${y}.`, en: `Your device says ${y}.` }, hal: 3 };
    }
    return null;
  }

  const HAVA = new Set("hava havasi havalar havada havadurumu sicaklik derece yagmur weather forecast temperature rain raining".split(" ").map(sade));

  /* Ayvaz adı: "Ayvaz naber" bir sesleniştir, ad atlanır; "Ayvaz kim?" ise adı soruyor */
  const AD = /(^|[^\p{L}])ayvaz(['’]?\p{L}+)?(?!\p{L})/giu;
  function adCevap(soru, bek) {
    const t = ` ${sade(soru)} `;
    const adVar = / ayvaz/.test(t);
    const soz2 = (tr, en) => ({ metin: { tr, en }, hal: 3, sohbet: true, dugme: [] });
    const HIKAYE = ["Köroğlu destanında Ayvaz, Köroğlu’nun en yakın yoldaşıdır. Ben de Bolu’da sana yoldaşlık ediyorum.", "In the epic of Köroğlu, Ayvaz is the hero’s closest companion. Here in Bolu, I keep you company."];
    if (/ (adin\w*|ismin\w*) (\w+ ){0,3}(neden|niye|nereden|nerden|anlam\w*|kim koydu|koydu\w*) | (neden|niye|kim) (\w+ ){0,2}(adin\w*|ismin\w*) | (why|mean\w*|who) (\w+ ){0,4}your name | your name (mean|come)\w* /.test(t)) return soz2(...HIKAYE);
    if (!adVar) return / koroglu\w* (\w+ )?(yoldas|arkadas|dost|evlatlig)\w* /.test(t) ? soz2(...HIKAYE) : "";
    if (/ (benim (adim|ismim)|adim|ismim|my name is|im called|call me)( da)? ayvaz | ben (de )?ayvaz /.test(t) || (bek === "isim" && / ayvaz (da |de )?$/.test(t) && t.trim().split(" ").length < 4)) {
      ad = "Ayvaz";
      return soz2("Demek adaşız! Memnun oldum. Bolu’da nereyi görmek istersin?", "So we share a name! Nice to meet you. What would you like to see in Bolu?");
    }
    if (/ (neden|niye|kim|kimdir|kimmis|nedir|ne demek|anlam\w*|nereden|nerden|koroglu\w*|destan\w*|why|who|mean\w*|epic) /.test(t)) return soz2(...HIKAYE);
    if (/ (adin\w*|ismin\w*|your name|are you|sen) /.test(t) && /( mi| misin| are you.*| is your name.*) $/.test(t) && t.trim().split(" ").length < 6) return soz2("Evet, Ayvaz benim. Sana nasıl yardımcı olayım?", "Yes, I’m Ayvaz. How can I help?");
    const kalan = soru.replace(AD, "$1").trim();
    return sade(kalan) ? kalan : soz2("Efendim, buradayım. Ne merak ediyorsun?", "Yes, I’m here. What would you like to know?");
  }

  /* Önce önemli konular, sonra hafızayla birlikte cevap */
  function cevapBul(yazilan, bek) {
    const adla = adCevap(yazilan, bek);
    if (adla && adla.metin) return adla;
    const soru = adla || yazilan;
    const w = ayir(soru);
    const ciddi = !sade(soru) || dizin.konu.some((x) => x.v.ciddi && eslesme(x.s, w, 0));
    const c = ciddi ? tekCevap(soru, bek) : hafiza.cevap(soru, bek);
    if (!c.ciddi) hafiza.hatirla(c, soru);
    return c;
  }

  /* "Tatlı ne var?", "kahvaltı": mesajda konunun kendisinden başka bir şey yoksa bu bir
     bilgi sorusudur; "tatlısın" gibi bir sohbet sözüne benzese de sohbete sayılmaz */
  const EK_KELIME = /^(ne|neler|nedir|nasil|nerede|nerde|neresi|nereden|nerden|nereye|hangi|hangisi|hangileri|kim|kac|var|varmi|yok|mi|mu|midir|en|iyi|guzel|iyisi|guzeli|bir|bi|baska|daha|de|da|ve|ya|peki|acaba|sence|bence|bana|bize|icin|ile|gibi|olarak|falan|biraz|cok|burada|burda|orada|orda|sizde|bolu\w*|oner\w*|soyle\w*|anlat\w*|goster\w*|istiyor\w*|ister\w*|ariyor\w*|lazim|yemek|yemeye|yemeli|yiyecek|canim|cekti|cekiyor|yer|yeri|yerler|yerleri|yenir|yiyelim|yesem|yesek|yemeli\w*|alinir|olur|olsun|bilgi|hakkinda|tavsiye\w*|meshur|unlu|what|which|where|how|is|are|there|any|the|a|an|some|do|you|have|i|can|we|for|of|to|in|about|tell|me|best|good|find|recommend|suggest|please)$/;
  const YANIT_BEKLER = /^(sevdigiyemek|pisir|neyersin|takimsor|hobisor|renksor|hayvanadi|hayvan|mevsim|sever|sevdigiyer|paylas|ilce|isim|sehir)$/;
  /* Doğrudan Ayvaz'a söylenenler: içinde "sıcak" ya da "sweet" geçse de konu değildir */
  const AYVAZA = [
    [/(soguk|mesafeli|ters|kaba) (davran|konus|cevap)/, () => soz({ tr: "Öyle geldiyse kusura bakma, niyetim o değildi. Baştan başlayalım mı?", en: "Sorry if it came across that way, I didn’t mean it. Shall we start over?" }, 4)],
    [/kizmadin|kizdin mi|darildin|cok soru sordum|are you (mad|angry)|too many questions/, () => soz({ tr: "Kızmadım, istediğin kadar sorabilirsin.", en: "Not at all, ask as many as you like." }, 3)],
    [/biraz gul( |$)|cok ciddi(sin| dur)|you.* (so|too) serious/, () => sohbetCevap("fikra")],
    [/^fair enough/, () => sohbetCevap("anladim")],
    [/how is your day|hows your day/, () => sohbetCevap("nasilsin")],
    [/(just|only) (wanted to |want to )?say(ing)? (hi|hello)/, () => sohbetCevap("selam")],
    [/(sicak ?kanli|temiz kalpli|iyi kalpli|harika|guzel|iyi|tatli|akilli|zeki|super|tam).* (asistansin|botsun|geyiksin|ustasin|birisin|dostsun)( |$)|(^| )(tatli|guzel|sirin|sevimli|kibar|akilli|zeki|sicak ?kanli|komik|super|mukemmel)s[iu]n( |$)|(tatli|guzel|sirin|sevimli|hos) (bir |bi )?seysin|kalbimi kazan|agzindan bal|(sohbet|konusmak|muhabbet).*(hosuma|keyifli|guzeldi)|seninle.*muhabbet|ailemden biri|enerjik gorun|on ikiden|gedigine koy|(^| )(you are|youre) (so |very |way |really |too |such |a |an |pretty |super |just )*(sweet|cool|nice|kind|awesome|great|funny|clever|smart|cute|amazing|lovely|adorable|helpful|polite)|(talking|chatting) (to|with) you|sense of humor|keep up the|know your stuff|super fresh answer/, () => sohbetCevap("iltifat")]
  ];
  function ayvazaSoz(soru) {
    const t = sade(soru);
    if (/( mi| misin| musun)$/.test(t) && !/kizmadin|kizdin|darildin/.test(t)) return null;
    const x = AYVAZA.find(([r]) => r.test(t));
    return x ? x[1]() : null;
  }

  function dogrudan(konular, w, bek, soruMu_) {
    if (!soruMu_ && YANIT_BEKLER.test(bek)) return false;
    if (w.some((x) => /^(kedim|kopegim|karnim|annem|babam|esim)$/.test(x.yazi)) && !soruMu_) return false;
    const k = konular.find((x) => !x.v.sohbet && !(x.v.id in ESLE) && !/^(siir|quiz|kimsin)$/.test(x.v.id));
    return !!k && w.every((x, i) => k.e.yer.has(i) || EK_KELIME.test(x.yazi));
  }

  function tekCevap(soru, bek) {
    const w = ayir(soru);
    if (!sade(soru)) return isaretCevap(soru);
    const hesap = hesapCevap(soru, w);
    if (hesap) return hesap;
    const yerler = varliklar(w);
    const nitelikler = dizin.nitelik.map((x) => ({ v: x.v, e: eslesme(x.s, w, 0) })).filter((x) => x.e).sort((a, b) => b.e.puan - a.e.puan);
    const var_ = (...a) => w.some((x) => a.some((k) => (k.length < 4 ? x.yazi === sade(k) : x.yazi.startsWith(sade(k)))));
    const agir = (k) => k.e.puan + (k.v.yerle ? 3 : 0) + (k.v.oncelik && var_("istanbul", "ankara") ? k.v.oncelik : 0); /* özel konular genel konulardan önce gelir */
    const konular = dizin.konu.map((x) => ({ v: x.v, e: eslesme(x.s, w, x.v.ciddi ? 0 : 7) }))
      .filter((x) => x.e && !(x.v.id === "yolkalite" && var_("istanbul", "ankara")))
      .sort((a, b) => !!a.v.dusuk - !!b.v.dusuk || agir(b) - agir(a));
    const ilk = yerler[0];

    /* Önce önemli konular */
    const ciddi = konular.find((k) => k.v.ciddi);
    if (ciddi) return konuCevap(ciddi.v);

    const ona = !ilk && ayvazaSoz(soru);
    if (ona) return ona;

    /* Sohbet mi, soru mu? */
    const havaMi = w.some((x) => HAVA.has(x.yazi)) && !var_("havaalan", "havaliman", "kaplica", "termal", "hamam", "spring", "thermal");
    const laf = !dogrudan(konular, w, bek, soruMu(soru, w)) && sohbetBul(soru, w, bek, {
      yer: ilk && ilk.v, hava: havaMi, soruMu: soruMu(soru, w),
      genelVar: konular.some((k) => !k.v.sohbet && !(k.v.id in ESLE)),
      konuVar: konular.some((k) => !k.v.dusuk && !k.v.sohbet && !(k.v.id in ESLE))
    });
    if (laf) return laf;
    /* "Merkez dedim": geyik karıştırmış, düzeltip devam eder */
    if (ilk && var_("dedim", "diyorum") && yerler.length === 1 && !nitelikler.length) {
      sonYer = ilk.v.kart ? bul(ilk.v.kart) : ilk.v;
      return { metin: ikili((d) => `${sohbet.SOZ.karistirdim[d]} ${ilk.v[d]}`), hal: 3, aks: ilk.v.aks, dugme: yerDugmeleri(ilk.v) };
    }

    /* Yer adını da içine alan konu, yerin kendisinden önce gelir ("Mengen festivali") */
    const kapsar = konular.find((k) => !k.v.dusuk && ilk && yerler.every((x) => [...x.e.yer].every((i) => k.e.yer.has(i))) && k.e.puan > ilk.e.puan);
    const yerle = konular.find((k) => k.v.yerle);
    if (kapsar && !(yerle && yerle.e.puan > kapsar.e.puan)) return konuCevap(kapsar.v);

    /* Soruda yer adı da hava da geçse asıl sorulan bu konulardır */
    const tatli = ilk && ilk.v.tur !== "yemek" && konular.find((k) => k.v.id === "tatli");
    if (tatli && !yerle) return konuCevap(tatli.v);
    if (yerle && (ilk || havaMi)) {
      if (ilk) sonYer = ilk.v.kart ? bul(ilk.v.kart) : ilk.v;
      return konuCevap(yerle.v);
    }

    /* Hava: "havaalanı" ile karışmasın diye tam kelimelere bakılır */
    if (havaMi) return havaCevap(var_("yarin", "hafta", "gelecek", "tomorrow", "week", "next"), ilk && ilk.v);

    if (ilk) {
      if (yerler.length > 1) {
        const ad = yerler.slice(0, 3).map((x) => x.v);
        const uzak = nitelikler.some((n) => n.v === "km" || n.v === "rota") && ad.every((v) => v.km);
        if (!uzak) return kiyasCevap(ad);
        return {
          metin: ikili((d) => (d === "tr" ? "Aralarındaki yolu bilmiyorum ama Bolu merkeze uzaklıkları şöyle: " : "I don’t know the distance between them, but from the center of Bolu: ") + ad.map((v) => `${v.ad[d]} ${v.km} km`).join(", ") + "."),
          dugme: ad.map((v) => ({ y: v.ad, git: v.id }))
        };
      }
      sonYer = ilk.v.kart ? bul(ilk.v.kart) : ilk.v;
      /* "İstanbul’dan Abant’a kaç saat" */
      const sehir = var_("istanbul") ? ["İstanbul", "Istanbul", 3] : var_("ankara") ? ["Ankara", "Ankara", 2] : null;
      if (sehir && ilk.v.km) {
        return {
          metin: ikili((d) => (d === "tr"
            ? `${sehir[0]}’dan Bolu’ya otomobille yaklaşık ${sehir[2]} saat. ${ilk.v.ad.tr}, merkeze yaklaşık ${ilk.v.km} kilometre. Hangi yönden geldiğine göre yol kısalabilir, en doğrusu yol tarifinden bakmak.`
            : `From ${sehir[1]} to Bolu it is about ${sehir[2]} hours by car, and ${ilk.v.ad.en} is about ${ilk.v.km} km from the center. The route can be shorter depending on where you come from, so check the directions.`)),
          dugme: yerDugmeleri(ilk.v).slice(0, 2).reverse()
        };
      }
      for (const n of nitelikler) {
        const c = nitelikCevap(n.v, ilk.v);
        if (c) return c;
      }
      const baska = konular.find((k) => !k.v.dusuk && [...k.e.yer].some((i) => !ilk.e.yer.has(i) && !dizin.bos.has(w[i].yazi)));
      if (baska) return konuCevap(baska.v);
      /* Yalnızca yerin adı yazılmışsa götür */
      const kokleri = kokler(ilk.v.anahtar).flat();
      const kalan = w.filter((x, i) => !ilk.e.yer.has(i) && !dizin.bos.has(x.yazi) && !kokleri.some((p) => uyar(x.yazi, p)));
      const soruMu = var_("nedir", "hakkinda", "anlat", "what", "about");
      if (!kalan.length && !soruMu && w.length < 5) return goturCevap(ilk.v);
      if (kalan.length) {
        const b = sitedeAra(kalan, ilk.v);
        return b ? siteCevap(b, w) : bilmemCevap(soru, w, ilk.v);
      }
      return { metin: ilk.v, aks: ilk.v.aks || (ilk.v.tur === "yemek" ? "asci" : ""), dugme: yerDugmeleri(ilk.v) };
    }

    /* "Peki orası kaç km?" */
    const devam = nitelikler.find((n) => n.v !== "git");
    const orasi = var_("ora", "orasi", "orada", "oraya", "oranin", "orayi", "there", "it");
    const yalniz = devam && ["km", "rakim", "nerede", "rota"].includes(devam.v) && !w.some((x, i) => !devam.e.yer.has(i) && !dizin.bos.has(x.yazi));
    if (sonYer && devam && !yerle && !w.some((x) => x.yazi.startsWith("bolu")) && (orasi || yalniz)) {
      const c = nitelikCevap(devam.v, sonYer);
      if (c) return c;
    }

    /* Genel tanıtım cevapları, soruda tanınmayan bir kelime varsa geçerli sayılmaz */
    const kokListe = new Map(dizin.konu.map((x) => [x.v, x.s.flat()]));
    const taninmayan = (k) => w.some((x, i) => !k.e.yer.has(i) && !kokListe.get(k.v).some((p) => uyar(x.yazi, p)) && !dizin.bos.has(x.yazi) && !nitelikler.some((n) => n.e.yer.has(i)) && !konular.some((o) => o.e.yer.has(i)));
    const yolSorusu = nitelikler.some((n) => n.v === "rota") && !var_("istanbul", "ankara", "tren", "ucak", "otobus", "airport", "train");
    const konu = konular.find((k) => !((["bolu", "nerede", "olur", "hayir"].includes(k.v.id) || (k.v.id === "ulasim" && yolSorusu)) && taninmayan(k)));
    /* "Filanca Köyü’ne nasıl gidilir": bilinmeyen bir yer için Bolu’ya gelişi anlatma */
    if (!konu && konular.some((k) => k.v.id === "ulasim")) return { metin: bilgi.SOZ.yolBilinmez, hal: 4, dugme: [{ y: bilgi.SOZ.boluYolu, sor: bilgi.SOZ.boluYolu }, bilgi.SOZ.bilmemDugme[0]] };
    const genel = konu && konu.v.dusuk && !konu.v.sohbet && taninmayan(konu);
    if (konu && !genel) return konuCevap(konu.v);
    const b = (soruMu(soru, w) || (w.length < 4 && !w.some((x) => KENDI.test(x.yazi)))) && sitedeAra(w);
    if (b) return siteCevap(b, w);
    return genel && konu.e.puan > 6 ? konuCevap(konu.v) : bilmemCevap(soru, w);
  }

  /* ---------------- Günlük sohbet ----------------
     Mesaj, asistan-sohbet.js içindeki örneklerle harf üçlüleri üzerinden
     karşılaştırılır; en çok benzeyen örneğin konusu mesajın konusu sayılır. */
  let sohbet = null, ornekler = null, nadirlik = null;
  let beklenen = ""; /* geyiğin son sorduğu sorunun adı */
  let sonMetin = null, ad = "";
  const sira = {}; /* cevaplar sırayla kullanılır, aynı söz üst üste gelmez */

  const DOLGU = new Set("ya yaa yaw be valla vallahi walla kanka kankam knk kanki dostum abi abla hocam reis kardes kardesim moruk lan geyik geyikcik deer bugun cok biraz baya bayagi yani iste ki bak hele aslinda simdi simdilik suan su an bu arada acikcasi bence sence cunku ama fakat so just very really little bit right now today kind of".split(" "));
  const BITISIK = /([iu])yor?\s?mu(sun|sunuz|yuz|yum)\b/g; /* "seviyomusun" */
  const KISA = { gelcem: "gelecegim", gelicem: "gelecegim", gelecem: "gelecegim", gitcem: "gidecegim", gidicem: "gidecegim", yapcam: "yapacagim", yapicam: "yapacagim", sagol: "sagol", heralde: "herhalde" };
  /* Uzun cümlede duyguyu ele veren kelimeler */
  const DUYGU = [[/^(yorgun|yoruld|bitkin|uykusuz|tired|exhausted|sleepy)/, "yorgunum"], [/^(sikild|bunald|bored)/, "sikildim"], [/^(uzgunum|uzuld|moralim|stresli|mutsuz|kotuyum|sad$|stressed|depressed)/, "kotuyum"], [/^(aciktim|acim$|hungry|starving)/, "acim"], [/^(hastayim|hastaland|grip|sick$|fever)/, "hastayim"], [/^(mutluyum|sevindim|happy$)/, "mutluyum"], [/^(sinirliyim|kizginim|sinirlend|angry$)/, "sinirliyim"], [/^(ogrenciyim|vizeler|finaller|sinavim)/, "ogrenci"]];
  /* Bunlar soru değil sözdür; soru cümlesinde ancak çok benzerse geçerli */
  const SOZ_NIYET = /^(evet|hayir|belki|bilmiyorum|iyiyim|kotuyum|mutluyum|yasen|gittim|gelecegim|gelemem|ilkkez|anladim|hmm|hakli|tesekkur|geziseven|calisiyorum|evdeyim|meslek|ogrenci|yedim|havaguzel|hayvan|sikicisehir|bakiniyorum|asik|acim)$/;
  const ISTEK = /vejetaryen|vegan|alerji|engelli|isti(yor|yom|yoz)|ister(im|iz|dim|dik)|ariyor|bakiyoruz|lazim|planliyor|dusunuyor|merak ed|sever|seviyor|want|would like|looking for|planning|love to/;
  const SORU_EN = /^(what|where|when|which|who|how|is|are|do|does|did|can|could|should|will|any|tell|show|give|help|write)$/;
  const SORU_KELIME = /^(ne|neden|niye|nasil|nerede|nereye|nereden|neresi|nereyi|nereleri|kac|kacta|hangi|hangisi|kim|kimdir|kimin|nedir|neler|mi|mu|midir|miyim|miyiz|misin|musun|misiniz|onerir|onerirsin|oner|goster|gotur|onersene|gostersene|soylesene|anlat|anlatir|anlatsana|soyle|cizsen|ver|versene)$/;
  const KENDI = /^(ben|benim|bana|beni|bizim|biz|bize|im|ive|my|me|i|we|our)$|(yorum|yoruz|yordum|yorduk|dim|dum|tim|tum|dik|duk|tik|tuk|yim|yum|cagim|cegim|cagiz|cegiz|mistim|mistik|acam|ecem|icam|icem|misim)$/;
  const GECMIS = /(dim|dum|tim|tum|dik|duk|tik|tuk|mistim|mistik|mustum)$|^(was|went|visited|been)$/;

  function duz(yazi) {
    const w = sade(yazi).replace(BITISIK, "$1yor mu$2").split(" ").filter(Boolean)
      .map((x) => x.replace(/([iu])yom$/, "$1yorum").replace(/([iu])yon$/, "$1yorsun").replace(/([iu])yosun$/, "$1yorsun").replace(/([iu])yo$/, "$1yor").replace(/([iu])yodum$/, "$1yordum").replace(/([iu])yoz$/, "$1yoruz").replace(/([a-z])\1{1,}$/, "$1"))
      .map((x) => KISA[x] || x);
    const oz = w.filter((x) => !DOLGU.has(x));
    return oz.length ? oz : w;
  }

  function parcala(w) {
    const p = new Map();
    const koy = (k, n) => p.set(k, (p.get(k) || 0) + n);
    for (const x of w) {
      koy(` ${x}`, 1.4);
      const t = `_${x}_`;
      for (let i = 0; i + 3 <= t.length; i++) koy(t.slice(i, i + 3), 1);
    }
    return p;
  }

  function agirlikla(p) {
    let boy = 0;
    for (const [k, n] of p) { const d = n * (nadirlik.get(k) || nadirlik.en); p.set(k, d); boy += d * d; }
    p.boy = Math.sqrt(boy);
    return p;
  }

  function sohbetHazirla() {
    sohbet = window.BOLU_SOHBET;
    ornekler = Object.entries(sohbet.ORNEK).flatMap(([id, m]) => m.split("|").map((x) => ({ id, p: parcala(duz(x)) })));
    nadirlik = new Map();
    ornekler.forEach((o) => { for (const k of o.p.keys()) nadirlik.set(k, (nadirlik.get(k) || 0) + 1); });
    nadirlik.forEach((n, k) => nadirlik.set(k, Math.log(1 + ornekler.length / n)));
    nadirlik.en = Math.log(1 + ornekler.length);
    ornekler.forEach((o) => agirlikla(o.p));
  }

  function niyetBul(w) {
    if (!w.length) return { id: "", puan: 0 };
    const p = agirlikla(parcala(w));
    let en = { id: "", puan: 0 };
    for (const o of ornekler) {
      let c = 0;
      for (const [k, d] of p) { const e = o.p.get(k); if (e) c += e * d; }
      const puan = c / (p.boy * o.p.boy);
      if (puan > en.puan) en = { id: o.id, puan };
    }
    return en;
  }

  const sirayla = (ad_, liste) => liste[(sira[ad_] = (sira[ad_] ?? -1) + 1) % liste.length];
  const soz = (x, hal, aks) => ({ metin: { tr: x.tr, en: x.en }, bek: x.bek, hal: hal || 1, aks, dugme: x.dugme || [], sohbet: true });
  const onune = (s, x) => ({ ...x, tr: `${s.tr} ${x.tr}`, en: `${s.en} ${x.en}` });

  /* Bir sohbet konusunun sıradaki cevabı */
  function sohbetCevap(id) {
    const s = sohbet.SOZ;
    if (id === "bilgi") {
      const b = sirayla(id, bilgi.BILGILER);
      return { metin: ikili((d) => `${s.biliyorMuydun[d]} ${d === "en" ? b.y.en.charAt(0).toUpperCase() + b.y.en.slice(1) : b.y.tr} ${s.birDaha[d]}`), bek: "bilgi", hal: 3, dugme: [b.dugme, { y: { tr: "Bir tane daha", en: "Another one" }, sor: { tr: "Bir tane daha", en: "Another one" } }] };
    }
    if (id === "tekrar") return sonMetin ? soz({ tr: `${s.tekrar.tr} ${oku(sonMetin)}`, en: `${s.tekrar.en} ${oku(sonMetin)}` }) : soz(sirayla("anlamadim", s.anlamadim), 4);
    if (id === "veda" && ad) return soz(s.vedaAd(ad), 1);
    const k = sohbet.CEVAP[id];
    return soz(sirayla(id, k.c), k.hal, k.aks);
  }

  const IYI = ["iyiyim", "mutluyum"], KOTU = ["kotuyum", "yorgunum", "sikildim", "sinirliyim", "hastayim", "yalnizim", "asik"];

  /* Geyiğin sorusuna verilen karşılık */
  function bekleCevap(bek, id) {
    if ((bek === "fikra" || bek === "bilgi") && (id === "evet" || id === "baska")) return sohbetCevap(bek);
    if ((bek === "quiz" || bek === "eglence") && id === "oyun" || (bek === "quiz" && id === "evet")) return konuCevap(bilgi.KONULAR.find((k) => k.id === "quiz"));
    if (bek === "nasil" && id === "nasilsin") return sohbetCevap("yasen");
    const b = sohbet.BEKLE[bek];
    const x = b && (b[id] || (IYI.includes(id) && b.iyi) || (KOTU.includes(id) && b.kotu));
    if (!x) return null;
    const hal = id === "hayir" || KOTU.includes(id) ? 4 : 3;
    return soz(x, x.tr.startsWith("Üzüldüm") ? 4 : hal === 4 ? 1 : 3);
  }

  function isimBul(soru, bek, niyet) {
    const m = soru.match(/(?:^|\s)(?:adım|adim|ismim|my name is|my names|i['’]?m called|call me)\s+([\p{L}]{2,14})/iu);
    let x = m && m[1];
    if (!x && bek === "isim" && niyet.puan < 0.75) {
      const k = soru.replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter((a) => !/^(ben|benim|bana|i|im|m|its|it|is|my|name|adım|adim|de|da|derler|the)$/i.test(a) && !DOLGU.has(sade(a)));
      if (k.length && k.length < 3) x = k[0];
    }
    if (!x || x.length < 2 || SORU_EN.test(sade(x)) || SORU_KELIME.test(sade(x)) || sade(x) === "yok") return "";
    const d = dil() === "en" ? "en" : "tr";
    return x.charAt(0).toLocaleUpperCase(d) + x.slice(1).toLocaleLowerCase(d);
  }

  function sehirBul(w, bek) {
    const yazan = w.some((x) => /^(yaziyorum|yasiyorum|oturuyorum|geliyorum|from|live)$/.test(x));
    for (const s of sohbet.SEHIRLER) {
      const k = sade(s);
      for (const x of w) {
        if (!x.startsWith(k)) continue;
        const ek = x.slice(k.length);
        if (/^([dt][ae](y[iu]m|y[iu]z|n[iu]m)|l[iu]y[iu]m)$/.test(ek) || ((yazan || bek === "sehir") && /^([dt][ae]n?|l[iu])?$/.test(ek))) return s;
      }
    }
    return "";
  }

  /* Sohbet olarak karşılanacaksa cevabı, değilse null döner */
  function sohbetBul(soru, w, bek, durumu) {
    const { yer, hava, konuVar, soruMu } = durumu;
    const s = sohbet.SOZ, k = duz(soru);
    const ham = `${soru.toLocaleLowerCase("tr")} ${k.join(" ")}`;
    let niyet = niyetBul(k);
    /* Tek kelimesiyle bile anlamı belli olan sözler */
    const BELLI = [[/iyi geceler|uyuyacagim|uyuycam|good night/, "iyigeceler"], [/gorusuruz|kapatiyorum|ben kactim|(^| )(bb|baybay|bay bay|bye|allaha emanet)( |$)|(gidiyorum|gidiyom|gittim) ben( |$)|hosca ?kal|goodbye|see you/, "veda"], [/komik degil|gulmedim|not funny/, "komikdegil"], [/saka (yap|idi)|sakayd|just kidding/, "saka"], [/sevdim seni|seni sevdim|tatlisin|sirinsin|masallah|muhabbet sar|(^| )adamsin|kralsin|(^| )cansin|helal|aferin|bravo/, "iltifat"], [/hangi takim/, "takim"], [/boynuz/, "boynuz"], [/(cok|baya|super|harika).*(iyisin|bilgiler)|harikasin|tatli (bir |bi )?(bot|sey)|bayildim sana/, "iltifat"], [/allah razi|yardimci old|isime yara|very helpful|so helpful|birisin.*tesekkur|(^| )(sagol|saol|tesekkur\w*|tesekkurler|eyvallah|eyv|thanks|thank you)$/, "tesekkur"], [/yanlis anla|anlamadin|anlamiyorsun|onu sorma|onu demedim|oyle degil|konuyla ne/, "laf"], [/^(tamam |neyse |super |ok )*(cok )?(sagol|saol|saolasin|sagolasin|tesekkur|tsk|eyvallah|thank)/, "tesekkur"]];
    const belli = !yer && BELLI.find(([r]) => r.test(k.join(" ")) || r.test(sade(soru)));
    /* Konusu belli bir soru, iltifat ya da duygu sözü sayılmaz ("tatlı olarak ne önerirsin") */
    if (soruMu && konuVar && /^(iltifat|seviyorum|mutluyum|tatil|yemekte|afiyet)$/.test(niyet.id) && !/(^| )(sen|seni|senin|sana|misin|musun|you|your)( |$)/.test(sade(soru))) niyet = { id: "", puan: 0 };
    if (belli && (belli[1] === "boynuz" || !(soruMu && konuVar))) niyet = { id: belli[1], puan: 1 };
    if (/fikra|espri yap|joke/.test(ham) && !/anlatma( |$)|not a joke/.test(ham)) return bek === "fikra" && niyet.id === "hayir" ? bekleCevap(bek, "hayir") : sohbetCevap("fikra");
    if (niyet.puan < 0.8 && !soruMu && !k.some((x) => /^(degil|degilim|not|never|less)$/.test(x))) {
      const his = DUYGU.find(([r]) => k.some((x) => r.test(x)));
      if (his) niyet = { id: his[1], puan: 0.81 };
      else if (k.some((x) => /^(belki|maybe)$/.test(x))) niyet = { id: niyet.puan > 0.6 ? niyet.id : "belki", puan: 0.7 };
    }
    /* Kendi hayatından söz ediyor: Bolu konusu gibi görünse de sohbet et */
    const bolu = w.some((x) => /^bolu/.test(x.yazi));
    if (niyet.id === "gittim" && !yer && !w.some((x) => /^bolu/.test(x.yazi)) && bek !== "gittinmi") niyet = { id: "", puan: 0 };
    /* "Hangi takımı tutuyorsun?" → "Galatasaray" */
    if (!soruMu && { takimsor: "takim", renksor: "renk", sevdigiyemek: "neyersin", hobisor: "hobi" }[bek] === niyet.id) return soz(sohbet.BEKLE[bek].serbest, 3);
    if (!soruMu && bek === "paylas" && k.length < 3 && (niyet.id === "izle" || niyet.id === "sarki")) return soz(sohbet.BEKLE.paylas.serbest, 3);
    /* "En çok neresini sevdin?" → "Gölü" */
    if (!soruMu && bek === "sevdigiyer" && !yer && k.length < 3 && !ISTEK.test(ham) && k.some((x) => /^(gol|orman|doga|hava|manzara|yemek|yemeg|ev|sokak|sokag|sessiz|her|lake|forest|nature|view|food|house|street|every)/.test(x))) return soz(sohbet.BEKLE.sevdigiyer.serbest, 3);
    if (/sevgili.*ayrild|esim.*ayrild|terk etti|broke up/.test(ham) && /(^| )(yer|oner|nereye|where)( |$)/.test(ham)) return konuCevap(bilgi.KONULAR.find((x) => x.id === "moral"));
    if (KOTU.includes(niyet.id) && (niyet.puan > 0.8 || k.some((x) => DUYGU.some(([r, id]) => KOTU.includes(id) && r.test(x)))) && /(^| )(yer|oner|onerir|nereye)( |$)/.test(ham)) return konuCevap(bilgi.KONULAR.find((x) => x.id === "moral"));
    const kendi = k.some((x) => KENDI.test(x) || /^(kedim|kopegim|kusum|annem|babam|esim|oglum|kizim|cocugum|dizim|dizlerim|basim|belim|vizem|finalim|sinavim|dersim|patronum|memleket\w*)$/.test(x));
    const anlatiyor = !soruMu && (!yer || yer.tur === "yemek") && !ISTEK.test(ham);
    if (niyet.puan < 0.8 && !soruMu) {
      if (/(^| )(hic|daha once).*(gelmed|gitmed|gormed)/.test(ham)) return bekleCevap(bek, "ilkkez") || sohbetCevap("ilkkez");
      if ((bolu || yer) && /(gelmisti|geldi[mk]|gitmisti|gitti[mk]|gezdi[mk]|bayildi[mk])/.test(ham)) return sohbetCevap("gittim");
      if (bolu && !yer && /gelmek ist|gelecegi|geliriz|gelirim|gelsek|gelsem/.test(ham)) return sohbetCevap("gelecegim");
      if (!yer && /(^| )(gelirim|geliriz|gelecegim|gelecegiz|ugrarim|ugrariz)( |$)/.test(ham)) return sohbetCevap("gelecegim");
    }
    if (niyet.puan < 0.92 && (!yer || (yer.tur === "yemek" && !soruMu))) {
      const h = sohbet.HAYAT.find((x) => (x.soruda || (anlatiyor && !bolu && (!konuVar || kendi))) && x.r.test(ham) && (!x.kosul || x.kosul.test(ham)));
      if (h) return soz(sirayla(`hayat${sohbet.HAYAT.indexOf(h)}`, h.c), h.hal, h.aks);
    }
    const ikinci = /(^| )(sen|sence|senin|seni|sana|you|your)( |$)|[a-z][dt][iu]n m[iu]( |$)/.test(sade(soru));
    const sende = /(^| )(sen|senden|sende|sen nasilsin|senden naber|you|yourself|u)$/.test(k.join(" "));
    /* "İyiyim, sen nasılsın?" */
    if (niyet.id === "nasilsin" || niyet.id === "yasen") {
      const iyi = niyetBul(k.filter((x) => !/^(sen|senden|sende|nasilsin|naber|you|how|about|are|and|u)$/.test(x)));
      if (iyi.puan > 0.75 && IYI.concat(KOTU).includes(iyi.id)) {
        const c = bekleCevap(bek, iyi.id) || sohbetCevap(iyi.id);
        return { ...c, metin: onune(IYI.includes(iyi.id) ? s.bendeiyi : s.benIyi, c.metin) };
      }
    }
    const guclu = niyet.puan > (soruMu && !sende && SOZ_NIYET.test(niyet.id) ? 0.86 : 0.8);
    const uygun = guclu || (niyet.puan > 0.56 && !(soruMu && SOZ_NIYET.test(niyet.id)) && !yer && !hava && (!(konuVar || (soruMu && durumu.genelVar)) || (niyet.puan > 0.66 && !soruMu)));

    if (/(^| )(adim|ismim) (ne|neydi)( |$)|(^| )neydi (adim|ismim)|(adimi|ismimi).*(hatirl|biliyor|unut)|what(s| is) my name|my name again/.test(sade(soru))) return soz(ad ? s.adinVar(ad) : s.adinYok);
    const isim = !yer && isimBul(soru, bek, niyet);
    if (isim) { ad = isim; return soz(s.tanistik[0](ad), 3); }

    const sehir = !soruMu && !yer && sehirBul(k, bek);
    if (sehir) return soz(sehir === "Ankara" ? s.sehirYakin(sehir, 2) : sehir === "İstanbul" ? s.sehirYakin(sehir, 3) : s.sehir(sehir), 3);

    if (bek === "kacgun" && !yer) {
      const n = w.some((x) => /^(1|bir|one)$/.test(x.yazi)) ? 1 : w.some((x) => /^(2|iki|two|hafta|weekend)$/.test(x.yazi)) ? 2 : w.some((x) => /^(\d+|uc|dort|bes|three|four|five)$/.test(x.yazi)) ? 3 : 0;
      if (n > 2) return soz(sohbet.BEKLE.kacgun.cok, 3, "kasif");
      if (n) return konuCevap(bilgi.KONULAR.find((x) => x.id === (n === 1 ? "birgun" : "ikigun")));
    }
    if (bek === "sever" && !yer && !soruMu) {
      const x = sohbet.SEVILEN.find((v) => kokler(v.k).some((kok_) => kok_.every((p) => w.some((a) => uyar(a.yazi, p)))));
      if (x) return soz(x.c, 3, "kasif");
    }
    if (bek === "ilce" && yer && !soruMu) return soz(sohbet.BEKLE.ilce.serbest, 3);
    if (bek === "sevdigiyer" && yer && !soruMu) return { metin: ikili((d) => `${s.yerSoz[1][d]} ${yer[d]}`), hal: 3, dugme: yerDugmeleri(yer) };

    if (uygun) {
      const karsi = bekleCevap(bek, niyet.id);
      const sen = sende && k.length > 1 && (IYI.includes(niyet.id) || KOTU.includes(niyet.id));
      const c = karsi || (niyet.id === "neden" && !bek ? soz(bilgi.SOZ.bilmem.neden) : sohbetCevap(niyet.id));
      if (sen) c.metin = onune(IYI.includes(niyet.id) ? s.bendeiyi : s.benIyi, c.metin);
      return c;
    }

    /* "Yok ya, daha plan yapmadım": baştaki söz asıl cevaptır, gerisi ayrıca bakılır */
    if (!yer && !hava && !soruMu && k.length > 1) {
      const bas = niyetBul(k.slice(0, 1));
      if (bas.puan > 0.95 && ["evet", "hayir", "belki", "bilmiyorum", "gulme", "anladim", "iyiyim", "tesekkur", "selam", "hakli"].includes(bas.id)) {
        const son = niyetBul(k.slice(1));
        if (son.puan > 0.6) return bekleCevap(bek, son.id) || sohbetCevap(son.id);
        if (!konuVar || bas.id === "gulme" || bas.id === "tesekkur") return bekleCevap(bek, bas.id) || sohbetCevap(bas.id);
      }
    }

    /* Geyiğin sorusuna serbest bir cevap: "en sevdiğin yemek ne?" → "mantı" */
    const b = sohbet.BEKLE[bek];
    if (b && b.serbest && !yer && !hava && !soruMu && (!konuVar || /^(sevdigiyemek|pisir|takimsor|hobisor|renksor|hayvanadi|mevsim)$/.test(bek) || (!ISTEK.test(ham) && k.some((x) => KENDI.test(x))))) return { ...soz(b.serbest, 3), bilinmez: true };
    if (anlatiyor && !bolu && !hava && k.some((x) => KENDI.test(x))) return { ...soz(sirayla("dinle", s.dinle), 1), bilinmez: true };
    if (soruMu && !yer && !hava && !durumu.genelVar && !bolu && ikinci) return soz(sirayla("banaSoru", s.banaSoru), 1);
    return null;
  }

  /* Hiçbir yere uymayan söz: uydurma bilgi vermeden sohbeti sürdür */
  function acikUc(w, soruMu) {
    const s = sohbet.SOZ;
    if (!soruMu && w.some((x) => KENDI.test(x.yazi))) return { ...soz(sirayla("dinle", s.dinle), 1), bilinmez: true };
    if (!soruMu) return { ...soz(sirayla("anlamadim", s.anlamadim), 4), bilinmez: true, dugme: bilgi.SOZ.bilmemDugme.slice(0, 3) };
    return null;
  }

  /* Yalnızca emoji ya da noktalama yazılmışsa */
  function isaretCevap(soru) {
    const s = sohbet.SOZ;
    if (/[😢😭😔😞😟☹🙁😕💔😣😩😫]/u.test(soru)) return soz(s.emojiKotu, 4);
    if (/\p{Extended_Pictographic}|[:;]-?[)D]/u.test(soru)) return soz(sirayla("emoji", s.emojiIyi), 3);
    if (soru.includes("?")) return sohbetCevap("tekrar");
    return soz(s.bekliyorum, 1);
  }

  /* ---------------- Sayfada götürme ---------------- */
  let isaretli = null, isaretSure = 0, yolculuk = null;

  function isaretle(e) {
    if (isaretli) isaretli.classList.remove("as-isaret");
    clearTimeout(isaretSure);
    isaretli = e;
    e.classList.add("as-isaret");
    isaretSure = setTimeout(() => { e.classList.remove("as-isaret"); isaretli = null; }, 6000);
  }

  /* Kart süzgeçle gizlenmişse önce "Tümü" seçilir */
  function gorunurYap(e) {
    if (e.matches(".festival-card")) { SITE.showFestivals(); return; }
    if (e.getClientRects().length) return;
    const tumu = e.matches(".place-card") ? ".filter-btn[data-filter='all']" : ".outdoor-filter-btn";
    const d = document.querySelector(tumu);
    if (d) d.click();
  }

  function kaydir(e, kart) {
    const satir = e.parentElement;
    if (kart && satir.scrollWidth > satir.clientWidth + 4) {
      satir.scrollTo({ left: e.offsetLeft - satir.offsetLeft - (satir.clientWidth - e.offsetWidth) / 2, behavior: "auto" });
    }
    const hedef = () => {
      const bas = document.querySelector(".site-header, header").getBoundingClientRect();
      const pay = kart ? Math.max(bas.bottom, 0) + 18 : parseFloat(getComputedStyle(e).scrollMarginTop) || 0;
      return Math.max(0, Math.min(e.getBoundingClientRect().top + scrollY - pay, document.documentElement.scrollHeight - innerHeight));
    };
    const git = () => scrollTo({ top: hedef(), behavior: azHareket ? "auto" : "smooth" });
    git();
    /* Yolda yüklenen fotoğraflar yeri kaydırabilir: varınca bir kez düzelt */
    if (yolculuk) yolculuk.abort();
    const y = (yolculuk = new AbortController());
    const signal = y.signal;
    const duzelt = () => {
      if (signal.aborted) return;
      y.abort();
      if (Math.abs(hedef() - scrollY) > 24) git();
    };
    /* Ziyaretçi kendisi kaydırırsa karışma */
    addEventListener("wheel", () => y.abort(), { signal, passive: true });
    addEventListener("touchmove", () => y.abort(), { signal, passive: true });
    if ("onscrollend" in window) addEventListener("scrollend", () => setTimeout(duzelt, 60), { signal });
    setTimeout(duzelt, 3000);
  }

  function gotur(hedef) {
    let v = bul(hedef);
    if (v && v.kart) v = bul(v.kart);
    let e;
    if (!v) e = document.querySelector(hedef);
    else if (v.tur === "yemek") { SITE.openDish(v.id); e = document.querySelector(".gastronomy-wrap"); }
    else if (v.tur === "yer") e = document.querySelector(`.place-card[data-place="${v.id}"]`);
    else if (v.tur === "ilce") e = document.querySelector(`.district-photo-card[data-district="${v.id}"]`);
    else e = document.querySelector(v.git);
    if (!e) return;
    const kart = e.matches("article, .map-info-card");
    if (isaretli) { clearTimeout(isaretSure); isaretli.classList.remove("as-isaret"); isaretli = null; }
    if (kart) { gorunurYap(e); isaretle(e); }
    kaydir(e, kart);
  }

  /* ---------------- Sohbet ---------------- */
  function mesajHtml(m) {
    const e = document.createElement("p");
    e.className = "as-m" + (m.ben ? " ben" : "");
    if (m.bekle) {
      e.classList.add("bekle");
      e.setAttribute("aria-hidden", "true");
      e.innerHTML = "<i></i><i></i><i></i>";
    } else e.textContent = m.ben || oku(m.metin);
    return e;
  }

  function dugmeCiz() {
    const odak = cip.contains(document.activeElement);
    cip.replaceChildren(...dugmeler.filter(Boolean).slice(0, durum === "kisa" && telefon.matches ? 2 : 4).map((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = oku(d.y);
      b.addEventListener("click", () => bas(d));
      return b;
    }));
    if (durum === "kisa") {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = oku(bilgi.SOZ.baska);
      b.addEventListener("click", () => { ayarla("acik"); kutu.focus({ preventScroll: true }); });
      cip.appendChild(b);
    }
    /* Basılan düğme silindi: klavyeyle gezen yerini kaybetmesin */
    if (odak) (cip.querySelector("button") || (telefon.matches ? $(".as-kapat") : kutu)).focus({ preventScroll: true });
  }

  /* Uzun cevap dar alana sığmıyorsa sonunu değil başını göster */
  function sonaKaydir() {
    const son = akis.lastElementChild;
    if (!son) return;
    akis.scrollTop = akis.scrollHeight;
    if (son.offsetHeight > akis.clientHeight) akis.scrollTop += son.getBoundingClientRect().top - akis.getBoundingClientRect().top - 4;
  }

  function ekle(m) {
    mesajlar.push(m);
    akis.appendChild(mesajHtml(m));
    while (mesajlar.length > EN_COK_MESAJ) { mesajlar.shift(); akis.firstElementChild.remove(); }
    sonaKaydir();
  }

  /* Dil değişince konuşma da çevrilir */
  function yenidenYaz() {
    yaziDil();
    if (!bilgi) return;
    akis.setAttribute("aria-live", "off"); /* bütün konuşma yeniden okunmasın */
    akis.replaceChildren(...mesajlar.map(mesajHtml));
    dugmeCiz();
    sonaKaydir();
    setTimeout(() => akis.setAttribute("aria-live", "polite"), 300);
  }

  function cevapla(c) {
    geyik(c.ciddi ? 2 : c.hal || (c.git ? 1 : 3), c.ciddi ? "" : c.aks);
    ekle({ metin: c.metin });
    dugmeler = c.dugme || [];
    if (c.git) {
      ayarla("kisa");
      gotur(c.git.hedef);
    } else dugmeCiz();
  }

  function sorulan(yazi) {
    const soru = yazi.trim();
    if (!soru || bekleyen) return;
    if (durum === "kisa") ayarla("acik");
    ekle({ ben: soru });
    dugmeler = [];
    dugmeCiz();
    const bek = beklenen;
    beklenen = "";
    const c = cevapBul(soru, bek);
    beklenen = c.bek || "";
    sonMetin = c.metin;
    dusun(c);
  }

  /* Kısa bir düşünme payı: cevabın yeni geldiği anlaşılsın */
  function dusun(c) {
    geyik(2, "");
    akis.appendChild(mesajHtml({ bekle: true }));
    sonaKaydir();
    bekleyenCevap = c;
    bekleyen = setTimeout(() => {
      beklemeBitir();
      cevapla(c);
    }, azHareket ? 0 : 420);
  }

  function beklemeBitir() {
    clearTimeout(bekleyen);
    bekleyen = 0;
    bekleyenCevap = null;
    akis.querySelectorAll(".bekle").forEach((e) => e.remove());
  }

  function bas(d) {
    if (bekleyen) return;
    if (!d.sor) beklenen = "";
    if (d.sor) return sorulan(oku(d.sor));
    if (d.nitelik) {
      const v = bul(d.nitelik[1]);
      sonYer = v;
      if (durum === "kisa") ayarla("acik");
      ekle({ ben: oku(d.y) });
      const c = nitelikCevap(d.nitelik[0], v);
      return dusun(c || { metin: v, dugme: yerDugmeleri(v) });
    }
    if (d.git) {
      const v = bul(d.git);
      if (v) {
        if (v.tur !== "yemek") sonYer = v.kart ? bul(v.kart) : v;
        return cevapla(goturCevap(v));
      }
      ayarla(telefon.matches ? "kisa" : durum);
      return gotur(d.git);
    }
    if (d.ac) return bul(d.ac).tur === "ilce" ? SITE.openDistrict(d.ac) : SITE.openPlace(d.ac);
    if (d.sonuc) {
      SITE.openResult(d.sonuc);
      return ayarla("kisa");
    }
    if (d.rota) {
      const kart = SITE.route(d.rota);
      ayarla("kisa");
      if (kart) { isaretle(kart); kaydir(kart, true); }
    }
  }

  /* ---------------- Açma kapama ---------------- */
  function ayarla(yeni) {
    const eski = durum;
    durum = yeni;
    kok.dataset.durum = yeni;
    const acik = yeni !== "kapali";
    panel.hidden = !acik;
    acDugme.hidden = acik;
    acDugme.setAttribute("aria-expanded", String(acik));
    if (acik) { selamBitir(); dugmeCiz(); sonaKaydir(); }
    if (yeni !== "acik") kutu.blur();
    if ((eski === "kapali") !== (yeni === "kapali")) SITE.overlayChanged();
  }

  async function ac() {
    if (durum !== "kapali") return;
    try {
      await yukle();
    } catch {
      selam.dataset.hata = "1";
      selam.setAttribute("role", "alert");
      selam.hidden = false;
      yaziDil();
      return;
    }
    if (durum !== "kapali") return; /* yüklenirken iki kez basıldıysa */
    if (!bilgi) hazirla();
    if (!mesajlar.length) {
      geyik(1, "kasif");
      ekle({ metin: bilgi.SOZ.hosgeldin });
      dugmeler = bilgi.SOZ.ilk;
    }
    ayarla("acik");
    /* Telefonda klavye kendiliğinden açılmasın */
    (telefon.matches ? $(".as-kapat") : kutu).focus({ preventScroll: true });
  }

  function kapat() {
    if (durum === "kapali") return;
    const odak = kok.contains(document.activeElement);
    /* Cevap beklenirken kapatılırsa sohbete yazılır ama sayfa kaydırılmaz */
    if (bekleyenCevap) {
      const c = bekleyenCevap;
      beklemeBitir();
      ekle({ metin: c.metin });
      dugmeler = c.dugme || [];
    }
    ayarla("kapali");
    kok.style.setProperty("--klavye", "0px");
    kok.classList.remove("as-klavye");
    if (odak) acDugme.focus({ preventScroll: true });
  }

  acDugme.addEventListener("click", ac);
  acDugme.addEventListener("pointerenter", () => { yukle().catch(() => {}); }, { once: true });
  $(".as-kapat").addEventListener("click", kapat);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (bekleyen) return;
    const yazi = kutu.value;
    kutu.value = "";
    /* Dokunmatikte klavye kapanır: cevap, öneriler ve sayfa birlikte görünür */
    if (yazi.trim() && matchMedia("(pointer: coarse)").matches) kutu.blur();
    sorulan(yazi);
  });
  kok.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); kapat(); } });

  /* Telefonda geri tuşu önce paneli kapatır */
  SITE.addOverlay({ isOpen: () => durum !== "kapali" && telefon.matches, close: kapat });

  new MutationObserver(yenidenYaz).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* Telefon klavyesi açılınca panel klavyenin üstünde kalır */
  if (window.visualViewport) {
    const vv = window.visualViewport;
    let eskiBoy = vv.height;
    const yerles = () => {
      const k = durum === "kapali" || vv.scale > 1.05 ? 0 : Math.max(0, innerHeight - vv.height - vv.offsetTop);
      kok.style.setProperty("--klavye", `${Math.round(k)}px`);
      kok.style.setProperty("--gorunen", `${Math.round(vv.height)}px`);
      kok.classList.toggle("as-klavye", k > 120);
      kok.classList.toggle("as-dar", durum === "acik" && vv.height < 230);
      if (durum === "acik" && Math.abs(vv.height - eskiBoy) > 60) sonaKaydir();
      eskiBoy = vv.height;
    };
    vv.addEventListener("resize", yerles);
    vv.addEventListener("scroll", yerles);
  }

  /* ---------------- Köşedeki hali ---------------- */
  let selamSure = 0;
  function selamBitir() {
    clearTimeout(selamSure);
    selam.hidden = true;
    selam.removeAttribute("role");
    if (selam.dataset.hata) { delete selam.dataset.hata; yaziDil(); }
    kok.classList.remove("as-selamla");
  }

  function selamla() {
    if (durum !== "kapali" || telefon.matches || scrollY > 200) return;
    try {
      if (sessionStorage.getItem("bolu_geyik_selam")) return;
      sessionStorage.setItem("bolu_geyik_selam", "1");
    } catch { /* depolama kapalı olabilir */ }
    selam.hidden = false;
    kok.classList.add("as-selamla");
    selamSure = setTimeout(selamBitir, 8000);
  }

  if ("IntersectionObserver" in window) {
    /* Sayfanın başındayken yazısı da görünür, aşağıda küçülür */
    const ust = document.getElementById("hero");
    if (ust) new IntersectionObserver((k) => {
      const ustte = k[k.length - 1].isIntersecting;
      kok.classList.toggle("as-kucuk", !ustte);
      if (!ustte) selamBitir();
    }, { rootMargin: "-45% 0px 0px" }).observe(ust);
    /* Quizde zaten bir geyik var, köşedeki çekilir */
    const quiz = document.getElementById("quiz-oyun");
    if (quiz) new IntersectionObserver((k) => {
      kok.classList.toggle("as-quizde", k[k.length - 1].isIntersecting);
    }, { rootMargin: "-25% 0px" }).observe(quiz);
  }

  yaziDil();
  kok.classList.add("as-hazir");
  setTimeout(selamla, 2600);
})();
