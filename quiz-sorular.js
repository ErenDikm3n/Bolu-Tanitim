/* ==========================================================================
   BOLU QUIZI — SORU HAVUZU (60 soru, TR + EN)
   Her oyunda bunlardan 10 tanesi seçilir (quiz.js).

   Alanlar:
     id     tekrarları takip etmek için kısa ad (değiştirme)
     konu   gol | ilce | yemek | tarih | festival | spor | doga
     aks    geyiğin aksesuarı: kasif | kasket | asci | gozluk | parti | spor | bere | tac
     tur    yakin (yakın plan foto) | sec (4 şık) | tahmin (sürgü) | dy (doğru-yanlış) | ikili (iki foto)
     zor    1 kolay, 2 orta, 3 zor
     grup   aynı bilgiyi soran sorular; bir oyunda en fazla biri çıkar
     foto   assets/images içindeki dosya; temsili: 1 ise fotoğrafa "Temsili" yazılır
     odak   fotoğrafta ortada kalacak nokta ("50% 20%"); ikili türünde iki fotoğraf için liste
     zoom   yakin türünde [büyütme, yatay %, dikey %]; fotoğraf bulanıklaşmasın diye en fazla 1.8
     tr/en  soru (s), şıklar (c, İLKİ DOĞRU, ekranda karışır), açıklama (a), geyiğin sözü (g),
            e: iki fotoda cevaptan sonra görünen adlar
     dogru  dy türünde cevap
     min, max, adim, cevap, pay   tahmin türünde sürgü ve kabul payı
   ========================================================================== */
window.BOLU_QUIZ = [
  /* ---------------- Göller ve gezilecek yerler (14) ---------------- */
  {
    id: "akkaya-ne", konu: "gol", aks: "kasif", tur: "yakin", zor: 1, grup: "akkaya",
    foto: "akkaya-traverten.jpg", zoom: [1.6, 27, 66],
    tr: { s: "Ormanın ortasındaki bu bembeyaz yamaç ne?", c: ["Traverten", "Kar", "Peynir", "Pamuk şeker"], a: "Akkaya Travertenleri burası. Bolu’nun Pamukkale’si olarak bilinir. Beyaz basamakları mineralli termal su oluşturmuş.", g: "İpucu: yenmiyor." },
    en: { s: "What is this bright white slope in the middle of the forest?", c: ["Travertine", "Snow", "Cheese", "Cotton candy"], a: "This is Akkaya, known as Bolu’s Pamukkale. Mineral-rich thermal water built up these white terraces.", g: "Hint: you can’t eat it." }
  },
  {
    id: "akkaya-ad", konu: "gol", aks: "kasif", tur: "sec", zor: 1, grup: "akkaya",
    foto: "akkaya-traverten.jpg",
    tr: { s: "Hangisine “Bolu’nun Pamukkale’si” denir?", c: ["Akkaya", "Aladağ", "Karacasu", "Sarıalan"], a: "Akkaya Travertenleri, Mudurnu yolu üzerinde ormanın ortasında bembeyaz duruyor." },
    en: { s: "Which place is called “Bolu’s Pamukkale”?", c: ["Akkaya", "Aladağ", "Karacasu", "Sarıalan"], a: "The Akkaya Travertines stand bright white in the middle of the forest, on the road to Mudurnu." }
  },
  {
    id: "golcuk-ev", konu: "gol", aks: "kasif", tur: "yakin", zor: 1, grup: "golcuk",
    foto: "hero-golcuk.jpg", odak: "8% 50%", zoom: [1.6, 14, 52],
    tr: { s: "Bu ahşap ev hangi gölün kıyısında?", c: ["Gölcük", "Abant", "Yedigöller", "Sünnet Gölü"], a: "Gölcük’teki Devlet Konukevi. Bolu kartpostallarının en ünlü yüzü." },
    en: { s: "Which lake does this wooden house stand beside?", c: ["Gölcük", "Abant", "Yedigöller", "Lake Sünnet"], a: "It is the State Guesthouse at Gölcük, the most famous face on Bolu postcards." }
  },
  {
    id: "golcuk-yapay", konu: "gol", aks: "kasif", tur: "dy", zor: 3, grup: "golcuk", dogru: true,
    foto: "hero-golcuk.jpg", odak: "8% 50%",
    tr: { s: "Gölcük doğal bir göl değil, sonradan yapılmış.", a: "Gölcük, insan eliyle yapılmış bir set gölü. Etrafındaki orman o kadar yakışmış ki kimse fark etmiyor.", g: "Bu soruda çok kişi yanılıyor." },
    en: { s: "Gölcük is not a natural lake. It was made by people.", a: "Gölcük is a man-made reservoir. The forest suits it so well that nobody notices.", g: "This one fools a lot of people." }
  },
  {
    id: "abant-tur", konu: "gol", aks: "kasif", tur: "tahmin", zor: 2, grup: "abant-tur",
    foto: "abant-lake.jpg", min: 1, max: 16, adim: 1, cevap: 7, pay: 1, birim: "km",
    tr: { s: "Abant’ın etrafında bir tur atsan kaç kilometre yürürsün?", a: "Tam tur yaklaşık 7 kilometre. Yürüyerek de bisikletle de gezebilirsin.", az: "{n} kilometre daha yürüyoruz!", cok: "{n} kilometre fazla yürüttün bizi!" },
    en: { s: "How many kilometers is one full lap around Lake Abant?", a: "A full lap is about 7 kilometers. You can walk it or cycle it.", az: "We still have {n} km to walk!", cok: "You made us walk {n} km too far!" }
  },
  {
    id: "abant-bisiklet", konu: "gol", aks: "kasif", tur: "dy", zor: 1, grup: "abant-tur", dogru: true,
    foto: "abant-lake.jpg",
    tr: { s: "Abant Gölü’nün çevresini bisikletle dolaşabilirsin.", a: "Göl çevresi düz bir parkur. Bisikletin yoksa orada kiralayabilirsin." },
    en: { s: "You can cycle all the way around Lake Abant.", a: "The lakeside route is flat, and you can rent a bike there if you don’t have one." }
  },
  {
    id: "abant-golcuk", konu: "gol", aks: "kasif", tur: "ikili", zor: 1, grup: "golcuk-km",
    ciftFoto: ["hero-golcuk.jpg", "abant-lake.jpg"], odak: ["8% 50%", ""],
    tr: { s: "Hangisi Bolu merkeze daha yakın?", c: ["Gölcük", "Abant"], a: "Gölcük 13, Abant yaklaşık 34 kilometre. Bir günde ikisine de yetişirsin.", g: "Yolu biliyorum ama söylemem!" },
    en: { s: "Which one is closer to central Bolu?", c: ["Gölcük", "Abant"], a: "Gölcük is 13 km away, Abant about 34 km. You can see both in one day.", g: "I know the way, but I won’t tell!" }
  },
  {
    id: "golcuk-km", konu: "gol", aks: "kasif", tur: "tahmin", zor: 2, grup: "golcuk-km",
    foto: "compare-golcuk-winter.jpg", odak: "10% 50%", min: 1, max: 40, adim: 1, cevap: 13, pay: 3, birim: "km",
    tr: { s: "Gölcük, Bolu merkezinden kaç kilometre uzakta?", a: "Sadece 13 kilometre. Öğleden sonra karar verip akşamüstü göl kenarında olabilirsin.", az: "{n} kilometre daha var, yola devam!", cok: "Geçtik gölü, {n} kilometre geri!" },
    en: { s: "How many kilometers is Gölcük from central Bolu?", a: "Only 13 kilometers. Decide after lunch and you’ll be at the lake by late afternoon.", az: "{n} km to go, keep going!", cok: "We passed the lake, {n} km back!" }
  },
  {
    id: "abant-rakim", konu: "gol", aks: "kasif", tur: "tahmin", zor: 3,
    foto: "abant-lake.jpg", min: 0, max: 2500, adim: 50, cevap: 1328, pay: 200, birim: "m",
    tr: { s: "Abant Gölü denizden kaç metre yüksekte?", a: "1.328 metre. Yazın bile akşamları serin olur, yanına bir hırka al.", az: "Biraz daha tırmanıyoruz!", cok: "O kadar çıkarsak üşürüz!" },
    en: { s: "How many meters above sea level is Lake Abant?", a: "1,328 meters. Even summer evenings get cool, so bring a cardigan.", az: "Keep climbing!", cok: "We’d freeze that high up!" }
  },
  {
    id: "yedigoller-nasil", konu: "gol", aks: "kasif", tur: "sec", zor: 2, grup: "yedigoller",
    foto: "yedigoller.jpg",
    tr: { s: "Yedigöller’in gölleri nasıl oluştu?", c: ["Heyelanla", "Volkanla", "Buzullarla", "Göktaşıyla"], a: "Kayan toprak vadinin önünü kapatmış, sular birikip yedi göl olmuş." },
    en: { s: "How did the lakes of Yedigöller form?", c: ["By landslides", "By a volcano", "By glaciers", "By a meteorite"], a: "Sliding earth blocked the valley, and the water that gathered became seven lakes." }
  },
  {
    id: "yedigoller-biri", konu: "gol", aks: "kasif", tur: "sec", zor: 3, grup: "yedigoller",
    foto: "compare-yedigoller-summer.jpg",
    tr: { s: "Hangisi Yedigöller’in göllerinden biri değil?", c: ["Çubuk Gölü", "Nazlıgöl", "Deringöl", "Seringöl"], a: "Çubuk Gölü Göynük’te. Yedigöller’dekiler: Büyükgöl, Seringöl, Deringöl, Nazlıgöl, Küçükgöl, İncegöl ve Sazlıgöl.", g: "Aralarında bir misafir var." },
    en: { s: "Which one is not one of the seven lakes of Yedigöller?", c: ["Çubuk", "Nazlıgöl", "Deringöl", "Seringöl"], a: "Lake Çubuk is in Göynük. The seven are Büyükgöl, Seringöl, Deringöl, Nazlıgöl, Küçükgöl, İncegöl and Sazlıgöl.", g: "One of them is just visiting." }
  },
  {
    id: "sunnet-golcuk", konu: "gol", aks: "kasif", tur: "ikili", zor: 2,
    ciftFoto: ["sunnet-golu.jpg", "hero-golcuk.jpg"], odak: ["", "8% 50%"],
    tr: { s: "Hangisi Göynük ilçesinde?", c: ["Sünnet Gölü", "Gölcük"], a: "Sünnet Gölü Göynük’te. Çam ormanının ortasında, sakinliği sevenlere göre." },
    en: { s: "Which one is in the Göynük district?", c: ["Lake Sünnet", "Gölcük"], a: "Lake Sünnet is in Göynük, tucked into a pine forest for people who like it quiet." }
  },
  {
    id: "karacasu", konu: "gol", aks: "kasif", tur: "sec", zor: 1,
    foto: "quiz/foto/karacasu-havuz.webp",
    tr: { s: "Yürümekten yoruldun. Karacasu’ya neden gidersin?", c: ["Kaplıca için", "Kayak için", "Deniz için", "Kuş gözlemi için"], a: "Karacasu, sıcak termal sularıyla ünlü. Bolu merkeze de çok yakın.", g: "Ayaklarım da biraz yoruldu." },
    en: { s: "You’re tired from walking. Why go to Karacasu?", c: ["For the hot springs", "For skiing", "For the sea", "For birdwatching"], a: "Karacasu is known for its hot thermal water, and it is very close to central Bolu.", g: "My hooves are tired too." }
  },
  {
    id: "abant-nilufer", konu: "gol", aks: "kasif", tur: "sec", zor: 1,
    foto: "quiz/foto/abant-nilufer.webp",
    tr: { s: "Abant’ta yazın suyun üstünde hangi çiçek açar?", c: ["Nilüfer", "Lale", "Lavanta", "Ayçiçeği"], a: "Nilüferler yazın göl kıyısını süsler. Fotoğrafını çek, koparma." },
    en: { s: "Which flower blooms on the water at Abant in summer?", c: ["Water lily", "Tulip", "Lavender", "Sunflower"], a: "Water lilies decorate the shore in summer. Take a photo, leave the flower." }
  },

  /* ---------------- İlçeler (12) ---------------- */
  {
    id: "ilce-sayisi", konu: "ilce", aks: "kasket", tur: "tahmin", zor: 1,
    foto: "izzet-baysal-caddesi.jpg", min: 3, max: 20, adim: 1, cevap: 9, pay: 0, birim: "",
    tr: { s: "Merkez dahil Bolu’nun kaç ilçesi var?", a: "9 ilçe: Merkez, Gerede, Mengen, Mudurnu, Göynük, Seben, Dörtdivan, Yeniçağa ve Kıbrıscık.", az: "{n} ilçeyi unuttun, alınacaklar!", cok: "{n} tane de sen kurdun galiba!" },
    en: { s: "How many districts does Bolu have, including the center?", a: "Nine: Merkez, Gerede, Mengen, Mudurnu, Göynük, Seben, Dörtdivan, Yeniçağa and Kıbrıscık.", az: "You forgot {n}, they’ll be offended!", cok: "You founded {n} new ones yourself!" }
  },
  {
    id: "goynuk-km", konu: "ilce", aks: "kasket", tur: "tahmin", zor: 3, grup: "goynuk-km",
    foto: "quiz/foto/goynuk-merkez.webp", min: 20, max: 150, adim: 1, cevap: 98, pay: 12, birim: "km",
    tr: { s: "Bolu merkezden Göynük’e kaç kilometre?", a: "Yaklaşık 98 kilometre. Bolu’nun merkeze en uzak ilçesi, ama yolu çok güzel.", az: "Daha {n} kilometre yolumuz var!", cok: "Göynük’ü {n} kilometre geçtik!" },
    en: { s: "How many kilometers is it from central Bolu to Göynük?", a: "About 98 kilometers. It is the farthest district from the center, but the drive is lovely.", az: "Still {n} km to go!", cok: "We passed Göynük {n} km ago!" }
  },
  {
    id: "yenicaga-goynuk", konu: "ilce", aks: "kasket", tur: "ikili", zor: 2, grup: "goynuk-km",
    ciftFoto: ["quiz/foto/yenicaga-gol.webp", "quiz/foto/zafer-kulesi.webp"],
    tr: { s: "Hangi ilçe Bolu merkeze daha yakın?", c: ["Yeniçağa", "Göynük"], a: "Yeniçağa 40 kilometreden yakın, Göynük ise 100 kilometreye yakın." },
    en: { s: "Which district is closer to central Bolu?", c: ["Yeniçağa", "Göynük"], a: "Yeniçağa is less than 40 km away, while Göynük is almost 100." }
  },
  {
    id: "asciligin-baskenti", konu: "ilce", aks: "kasket", tur: "sec", zor: 1, grup: "mengen",
    foto: "history-mengen-asci.jpg", odak: "50% 7%",
    tr: { s: "“Aşçılığın Başkenti” diye bilinen ilçe hangisi?", c: ["Mengen", "Gerede", "Seben", "Yeniçağa"], a: "Mengen. Türkiye’nin birçok ünlü mutfağında Mengenli bir usta vardır." },
    en: { s: "Which district is known as the “Capital of Cooks”?", c: ["Mengen", "Gerede", "Seben", "Yeniçağa"], a: "Mengen. Many famous kitchens in Turkey have a chef from here." }
  },
  {
    id: "yenicaga-kus", konu: "ilce", aks: "kasket", tur: "sec", zor: 2,
    foto: "quiz/foto/yenicaga-kuslar.webp",
    tr: { s: "Göçmen kuşları izlemek için hangi ilçeye gidersin?", c: ["Yeniçağa", "Mudurnu", "Kıbrıscık", "Mengen"], a: "Yeniçağa Gölü, göç yolundaki kuşların mola yeri. Kıyısında gözlem kulesi de var.", g: "Sessiz ol, kuşlar ürkmesin." },
    en: { s: "Which district do you visit to watch migratory birds?", c: ["Yeniçağa", "Mudurnu", "Kıbrıscık", "Mengen"], a: "Lake Yeniçağa is a rest stop for birds on migration, with an observation tower on the shore.", g: "Quiet, don’t scare the birds." }
  },
  {
    id: "kaya-evleri", konu: "ilce", aks: "kasket", tur: "sec", zor: 2, grup: "seben",
    foto: "quiz/foto/seben-kaya-evleri.webp",
    tr: { s: "Kayalara oyulmuş Solaklar Kaya Evleri hangi ilçede?", c: ["Seben", "Gerede", "Dörtdivan", "Mengen"], a: "Seben’de. Katlar kayanın içine oyulmuş, eskinin apartmanı gibi." },
    en: { s: "In which district are the rock-cut Solaklar Cave Houses?", c: ["Seben", "Gerede", "Dörtdivan", "Mengen"], a: "In Seben. The floors are carved into the rock, like an ancient apartment block." }
  },
  {
    id: "fosil-orman", konu: "ilce", aks: "kasket", tur: "sec", zor: 3, grup: "seben",
    foto: "quiz/foto/hocas-fosil.webp",
    tr: { s: "Seben’in Hoçaş köyünde milyonlarca yıllık ne var?", c: ["Fosil orman", "Dinozor izi", "Mamut kemiği", "Göktaşı çukuru"], a: "Taşlaşmış ağaçlardan oluşan Hoçaş Fosil Ormanı. Yaklaşık 20 milyon yaşında.", g: "Benim dedemden bile yaşlı." },
    en: { s: "What is millions of years old near Hoçaş village in Seben?", c: ["A fossil forest", "Dinosaur tracks", "Mammoth bones", "A meteor crater"], a: "The Hoçaş Fossil Forest, made of trees turned to stone. It is about 20 million years old.", g: "Even older than my grandpa." }
  },
  {
    id: "gerede-deri", konu: "ilce", aks: "kasket", tur: "sec", zor: 2,
    foto: "quiz/foto/gerede-arasta.webp",
    tr: { s: "Dericiliğiyle tanınan ilçe hangisi?", c: ["Gerede", "Göynük", "Kıbrıscık", "Yeniçağa"], a: "Gerede. Deri işlemek burada eski bir zanaat, bugün de büyük bir sanayi." },
    en: { s: "Which district is known for its leather craft?", c: ["Gerede", "Göynük", "Kıbrıscık", "Yeniçağa"], a: "Gerede. Leatherwork is an old craft here and a major industry today." }
  },
  {
    id: "mudurnu-unesco", konu: "ilce", aks: "kasket", tur: "dy", zor: 2, dogru: true,
    foto: "mudurnu-konaklar.jpg",
    tr: { s: "Mudurnu, UNESCO Dünya Mirası Geçici Listesi’nde.", a: "Doğru, 2015’ten beri “Tarihi Ahi Kenti Mudurnu” adıyla listede." },
    en: { s: "Mudurnu is on UNESCO’s World Heritage Tentative List.", a: "True. It has been listed since 2015 as the “Historic Guild Town of Mudurnu”." }
  },
  {
    id: "esnaf-duasi", konu: "ilce", aks: "kasket", tur: "sec", zor: 2,
    foto: "mudurnu-konaklar.jpg",
    tr: { s: "Mudurnu esnafı yüzyıllardır hangi gün birlikte dua eder?", c: ["Cuma", "Pazartesi", "Çarşamba", "Pazar"], a: "Her cuma. Esnaf Duası, Ahilikten kalan ve yaklaşık 700 yıldır süren bir gelenek." },
    en: { s: "On which day have Mudurnu’s shopkeepers prayed together for centuries?", c: ["Friday", "Monday", "Wednesday", "Sunday"], a: "Every Friday. The Tradesmen’s Prayer comes from the Ahi guilds and is about 700 years old." }
  },
  {
    id: "karagol", konu: "ilce", aks: "kasket", tur: "sec", zor: 3,
    foto: "quiz/foto/kibriscik-karagol.webp",
    tr: { s: "Karagöl Tabiat Parkı hangi ilçemizde?", c: ["Kıbrıscık", "Mudurnu", "Gerede", "Göynük"], a: "Kıbrıscık’ta. Bolu’nun en sakin ilçelerinden birinde, ormanın içinde." },
    en: { s: "Which district is home to Karagöl Nature Park?", c: ["Kıbrıscık", "Mudurnu", "Gerede", "Göynük"], a: "Kıbrıscık, one of the quietest districts in Bolu, deep in the forest." }
  },
  {
    id: "koroglu-memleket", konu: "ilce", aks: "kasket", tur: "sec", zor: 3, grup: "koroglu",
    foto: "history-koroglu.webp", odak: "50% 15%",
    tr: { s: "Köroğlu’nun memleketi olarak bilinen ilçe hangisi?", c: ["Dörtdivan", "Seben", "Yeniçağa", "Göynük"], a: "Dörtdivan. Köroğlu Dağları’nın eteğinde, geniş yaylalarıyla bilinir." },
    en: { s: "Which district is known as the home of the folk hero Köroğlu?", c: ["Dörtdivan", "Seben", "Yeniçağa", "Göynük"], a: "Dörtdivan, at the foot of the Köroğlu Mountains, known for its wide highland meadows." }
  },

  /* ---------------- Yemekler (10) ---------------- */
  {
    id: "ugut-tat", konu: "yemek", aks: "asci", tur: "sec", zor: 2, grup: "ugut",
    foto: "goynuk-ugut-tatlisi.jpg",
    tr: { s: "Göynük’ün uğut tatlısı tadını nereden alıyor?", c: ["Çimlenmiş buğday", "Toz şeker", "Bal", "Pekmez"], a: "Uğut tatlısına hiç şeker eklenmiyor. Çimlenmiş buğdayın suyu ve un, bakır kazanda saatlerce karıştırılıyor.", g: "Mutfak sorusu! Şapkamı taktım." },
    en: { s: "Where does Göynük’s uğut dessert get its sweetness?", c: ["Sprouted wheat", "White sugar", "Honey", "Grape syrup"], a: "No sugar is added. Juice from sprouted wheat is stirred with flour in a copper cauldron for hours.", g: "Kitchen question! My hat is on." }
  },
  {
    id: "ugut-seker", konu: "yemek", aks: "asci", tur: "dy", zor: 2, grup: "ugut", dogru: false,
    foto: "goynuk-ugut-tatlisi.jpg",
    tr: { s: "Uğut tatlısına bol bol şeker konur.", a: "Tam tersi, hiç şeker konmaz. Tadı çimlenmiş buğdaydan gelir." },
    en: { s: "Uğut dessert is made with plenty of sugar.", a: "Quite the opposite, none is added. The sweetness comes from sprouted wheat." }
  },
  {
    id: "mengen-pilavi", konu: "yemek", aks: "asci", tur: "sec", zor: 2,
    foto: "dish-mengen-pilavi.jpg", temsili: 1,
    tr: { s: "Mengen pilavının içinde hangisi var?", c: ["Ceviz", "Nohut", "Bezelye", "Kuru üzüm"], a: "Ceviz! Yanında kuzu eti, mantar, domates ve dereotu da var." },
    en: { s: "Which of these goes into Mengen pilaf?", c: ["Walnuts", "Chickpeas", "Peas", "Raisins"], a: "Walnuts, along with lamb, mushrooms, tomatoes and dill." }
  },
  {
    id: "abant-kebabi", konu: "yemek", aks: "asci", tur: "sec", zor: 2,
    foto: "dish-abant-kebabi.jpg", temsili: 1,
    tr: { s: "Abant kebabında et neyin içine doldurulur?", c: ["Közlenmiş patlıcan", "Ekmek", "Kabak", "Lahana"], a: "Közlenmiş patlıcanın içine kuzu kuşbaşı ve mantar konur, üstünde kaşar eritilir." },
    en: { s: "In Abant kebab, what is the meat stuffed into?", c: ["Roasted eggplant", "Bread", "Zucchini", "Cabbage"], a: "Diced lamb and mushrooms fill a roasted eggplant, with cheese melted on top." }
  },
  {
    id: "patatesli-ekmek", konu: "yemek", aks: "asci", tur: "sec", zor: 1,
    foto: "bolu-patatesli-ekmek.jpg",
    tr: { s: "Bolu’nun köy ekmeğini günlerce yumuşak tutan ne?", c: ["Patates", "Çikolata", "Limon", "Mercimek"], a: "Hamura haşlanmış Bolu patatesi katılıyor. İçi pamuk gibi, kabuğu çıtır.", g: "Tarladan geldi desem?" },
    en: { s: "What keeps Bolu’s village bread soft for days?", c: ["Potato", "Chocolate", "Lemon", "Lentils"], a: "Boiled Bolu potatoes go into the dough. Soft as cotton inside, crisp outside.", g: "What if I said it grows in a field?" }
  },
  {
    id: "ovmac", konu: "yemek", aks: "asci", tur: "sec", zor: 3,
    foto: "quiz/foto/ovmac-corbasi.webp",
    tr: { s: "Ovmaç çorbasının adı nereden geliyor?", c: ["Hamuru ovalamaktan", "Bir köyün adından", "Bir ot isminden", "İlk aşçısından"], a: "Un ve yumurta elde ovalanıp minik hamur tanelerine dönüşüyor, adı da oradan." },
    en: { s: "Where does ovmaç soup get its name?", c: ["From rubbing dough", "From a village", "From an herb", "From its first cook"], a: "“Ovmak” means to rub. Flour and egg are rubbed by hand into tiny dough crumbs." }
  },
  {
    id: "saray-helvasi", konu: "yemek", aks: "asci", tur: "sec", zor: 2, grup: "helva",
    foto: "dish-saray-helvasi.jpg", temsili: 1,
    tr: { s: "Saray helvası hangi ilçenin ünlü tatlısı?", c: ["Mudurnu", "Gerede", "Yeniçağa", "Seben"], a: "Mudurnu. Ağızda pamuk gibi dağılır, hediye olarak da çok alınır." },
    en: { s: "Which district is famous for saray helva?", c: ["Mudurnu", "Gerede", "Yeniçağa", "Seben"], a: "Mudurnu. It melts in your mouth and makes a popular gift." }
  },
  {
    id: "kasik-tatlisi", konu: "yemek", aks: "asci", tur: "sec", zor: 3,
    foto: "bolu-kasik-tatlisi.jpg",
    tr: { s: "Bol cevizli bu Bolu tatlısının adı ne?", c: ["Kaşık tatlısı", "Künefe", "Güllaç", "Revani"], a: "Kaşık tatlısı. Minik hamurlar haşlanıp kızgın tereyağı ve bol cevizle buluşuyor." },
    en: { s: "What is this walnut-topped Bolu dessert called?", c: ["Spoon dessert", "Künefe", "Güllaç", "Revani"], a: "Kaşık tatlısı, the “spoon dessert”. Tiny boiled dough pieces meet hot butter and plenty of walnuts." }
  },
  {
    id: "saray-mutfagi", konu: "yemek", aks: "asci", tur: "dy", zor: 1, grup: "mengen", dogru: true,
    foto: "quiz/foto/mengen-ascilar.webp",
    tr: { s: "Osmanlı sarayının mutfağında Mengenli aşçılar çalıştı.", a: "Evet. Saraya aşçı yetiştiren Mengen’de ustalık bugün de ustadan çırağa geçiyor." },
    en: { s: "Cooks from Mengen worked in the Ottoman palace kitchens.", a: "Yes. Mengen trained cooks for the palace, and the craft still passes from master to apprentice." }
  },
  {
    id: "bolu-koftesi", konu: "yemek", aks: "asci", tur: "sec", zor: 1,
    foto: "dish-bolu-koftesi.jpg", temsili: 1,
    tr: { s: "Bolu köftesi nasıl pişirilir?", c: ["Izgarada", "Buharda", "Derin yağda", "Mikrodalgada"], a: "Izgarada, az baharatla. Etin tadı öne çıksın diye.", g: "Mikrodalgayı ustalar duymasın." },
    en: { s: "How is Bolu köfte cooked?", c: ["On the grill", "Steamed", "Deep-fried", "In a microwave"], a: "On the grill with only a little spice, so the flavor of the meat stands out.", g: "Don’t let the chefs hear about the microwave." }
  },

  /* ---------------- Tarih ve önemli isimler (7) ---------------- */
  {
    id: "zafer-kulesi", konu: "tarih", aks: "gozluk", tur: "sec", zor: 2,
    foto: "quiz/foto/zafer-kulesi.webp",
    tr: { s: "Göynük’teki Zafer Kulesi hangi zaferin anısına yapıldı?", c: ["Sakarya", "Çanakkale", "Malazgirt", "Preveze"], a: "Sakarya Zaferi’nin. Üç katlı ahşap kule tepeden bütün Göynük’ü izliyor." },
    en: { s: "Which victory does the Victory Tower in Göynük honor?", c: ["Sakarya", "Gallipoli", "Manzikert", "Preveza"], a: "The Battle of Sakarya. The three-story wooden tower watches over all of Göynük." }
  },
  {
    id: "claudiopolis", konu: "tarih", aks: "gozluk", tur: "sec", zor: 2,
    foto: "quiz/foto/bolu-muzesi.webp",
    tr: { s: "Roma döneminde Bolu’nun adı neydi?", c: ["Claudiopolis", "Ancyra", "Nikomedia", "Trapezus"], a: "Claudiopolis. Ancyra Ankara’nın, Nikomedia İzmit’in, Trapezus Trabzon’un eski adı." },
    en: { s: "What was Bolu called in Roman times?", c: ["Claudiopolis", "Ancyra", "Nicomedia", "Trapezus"], a: "Claudiopolis. Ancyra is Ankara, Nicomedia is İzmit and Trapezus is Trabzon." }
  },
  {
    id: "koroglu", konu: "tarih", aks: "gozluk", tur: "sec", zor: 1, grup: "koroglu",
    foto: "history-koroglu.webp", odak: "50% 15%",
    tr: { s: "“Benden selam olsun Bolu Beyi’ne” diyen halk kahramanı kim?", c: ["Köroğlu", "Karacaoğlan", "Keloğlan", "Battal Gazi"], a: "Köroğlu. Bolu Dağları’nda haksızlığa karşı durmasıyla tanınır." },
    en: { s: "Which folk hero sent his famous greeting to the Lord of Bolu?", c: ["Köroğlu", "Karacaoğlan", "Keloğlan", "Battal Gazi"], a: "Köroğlu, remembered in legend for standing up to injustice in the mountains of Bolu." }
  },
  {
    id: "aksemseddin", konu: "tarih", aks: "gozluk", tur: "sec", zor: 2,
    foto: "quiz/foto/aksemseddin-turbesi.webp",
    tr: { s: "Türbesi Göynük’te bulunan Akşemseddin kimin hocasıydı?", c: ["Fatih Sultan Mehmet", "Kanuni Sultan Süleyman", "Yavuz Sultan Selim", "Osman Gazi"], a: "İstanbul’u fetheden Fatih Sultan Mehmet’in. Türbesi Göynük’ün merkezinde." },
    en: { s: "Akşemseddin, buried in Göynük, was the teacher of which sultan?", c: ["Mehmed the Conqueror", "Suleiman the Magnificent", "Selim I", "Osman I"], a: "Mehmed the Conqueror, who took Istanbul. The tomb is in the center of Göynük." }
  },
  {
    id: "baibu-yil", konu: "tarih", aks: "gozluk", tur: "tahmin", zor: 3,
    foto: "baibu-golkoy-havadan.jpg", min: 1960, max: 2020, adim: 1, cevap: 1992, pay: 3, birim: "yil",
    tr: { s: "Bolu’daki üniversite BAİBÜ hangi yıl kuruldu?", a: "1992’de, hayırsever İzzet Baysal’ın vakfının desteğiyle.", az: "{n} yıl erken geldin, kapı kapalı!", cok: "{n} yıl geç kaldın, mezun oldular!" },
    en: { s: "In which year was Bolu’s university, BAİBÜ, founded?", a: "In 1992, with the support of the foundation of philanthropist İzzet Baysal.", az: "{n} years early, the doors are closed!", cok: "{n} years late, they’ve graduated!" }
  },
  {
    id: "ascilik-lisesi", konu: "tarih", aks: "gozluk", tur: "tahmin", zor: 3, grup: "mengen",
    foto: "quiz/foto/mengen-ascilar.webp", min: 1950, max: 2020, adim: 1, cevap: 1985, pay: 3, birim: "yil",
    tr: { s: "Türkiye’nin ilk aşçılık lisesi Mengen’de hangi yıl açıldı?", a: "1985’te. O günden beri mutfaklara usta yetiştiriyor.", az: "{n} yıl erken, ocak daha yanmadı!", cok: "{n} yıl geç, yemek soğudu!" },
    en: { s: "When did Turkey’s first culinary high school open in Mengen?", a: "In 1985. It has been training chefs ever since.", az: "{n} years early, the stove isn’t lit!", cok: "{n} years late, the food is cold!" }
  },
  {
    id: "izzet-baysal", konu: "tarih", aks: "gozluk", tur: "sec", zor: 1,
    foto: "history-izzet-baysal.jpg", odak: "50% 11%",
    tr: { s: "Bolu’ya okullar, hastaneler ve bir üniversite kazandıran hayırsever kim?", c: ["İzzet Baysal", "Vehbi Koç", "Sakıp Sabancı", "Nuri Demirağ"], a: "İzzet Baysal. Bolulular onu “Bolu’nun Babası” diye anar.", g: "Bu ismi şehirde her yerde görürsün." },
    en: { s: "Which philanthropist gave Bolu schools, hospitals and a university?", c: ["İzzet Baysal", "Vehbi Koç", "Sakıp Sabancı", "Nuri Demirağ"], a: "İzzet Baysal, remembered by locals as the “Father of Bolu”.", g: "You see this name all over town." }
  },

  /* ---------------- Festivaller ve hediyelikler (7) ---------------- */
  {
    id: "findik-sekeri", konu: "festival", aks: "parti", tur: "dy", zor: 2, dogru: true,
    foto: "hediye-findik.jpg", temsili: 1,
    tr: { s: "Bolu fındık şekeri, coğrafi işaretli bir ürün.", a: "Doğru. 1920’lerden beri yapılıyor ve adı resmen Bolu’ya ait." },
    en: { s: "Bolu hazelnut candy is a registered regional product.", a: "True. It has been made since the 1920s, and the name officially belongs to Bolu." }
  },
  {
    id: "kizilcik-tarhana", konu: "festival", aks: "parti", tur: "sec", zor: 2,
    foto: "hediye-tarhana.jpg", temsili: 1,
    tr: { s: "Bolu’nun pembe-kırmızı tarhanası bu meyveyle yapılır. Adı ne?", c: ["Kızılcık", "Vişne", "Kuşburnu", "Hünnap"], a: "Kızılcık. Un ve tuzla yoğrulup gölgede kurutulur, sonra mis gibi çorba olur." },
    en: { s: "This fruit gives Bolu’s pink-red tarhana its color. What is it?", c: ["Cornelian cherry", "Sour cherry", "Rosehip", "Jujube"], a: "Cornelian cherry. It is kneaded with flour and salt, dried in the shade and turned into soup." }
  },
  {
    id: "koroglu-festivali", konu: "festival", aks: "parti", tur: "sec", zor: 2, grup: "koroglu",
    foto: "festival-koroglu.jpg", odak: "50% 0%",
    tr: { s: "Köroğlu Festivali’nde hangi gösteriyi izlersin?", c: ["Atlı cirit", "Boğa güreşi", "Deve yarışı", "Buz pateni"], a: "Atlı cirit. Yanında halk oyunları ve konserler de olur." },
    en: { s: "Which show can you watch at the Köroğlu Festival?", c: ["Mounted javelin", "Bullfighting", "Camel racing", "Ice skating"], a: "Cirit, the traditional javelin game on horseback, along with folk dances and concerts." }
  },
  {
    id: "gerede-panayiri", konu: "festival", aks: "parti", tur: "sec", zor: 2,
    foto: "festival-gerede.jpg",
    tr: { s: "Yüzyıllardır kurulan ünlü panayır hangi ilçede?", c: ["Gerede", "Seben", "Mengen", "Kıbrıscık"], a: "Gerede. Panayır her sonbahar çevre illerden de ziyaretçi çeker." },
    en: { s: "Which district hosts the famous centuries-old fair?", c: ["Gerede", "Seben", "Mengen", "Kıbrıscık"], a: "Gerede. The fair draws visitors from nearby provinces every autumn." }
  },
  {
    id: "tokali-ortme", konu: "festival", aks: "parti", tur: "sec", zor: 3,
    foto: "hediye-ortme.jpg", odak: "0% 50%", temsili: 1,
    tr: { s: "Göynük tokalı örtmesindeki “toka” aslında ne?", c: ["Kırmızı püskül", "Saç tokası", "Kemer", "Gümüş düğme"], a: "Kenarındaki kırmızı püsküller. Göynük’te onlara “toka” denir.", g: "İsme aldanma, tuzak var!" },
    en: { s: "What is the “toka” in Göynük’s tokalı örtme cloth?", c: ["A red tassel", "A hair clip", "A belt", "A silver button"], a: "The red tassels on its edges. In Göynük they are called “toka”.", g: "Careful, the name is a trap!" }
  },
  {
    id: "igne-oyasi", konu: "festival", aks: "parti", tur: "sec", zor: 2,
    foto: "quiz/foto/oya.webp", temsili: 1,
    tr: { s: "Mudurnulu kadınların bu renkli el işi ne?", c: ["İğne oyası", "Halı", "Hasır", "Ebru"], a: "İğne oyası. Bugün kolye, küpe ve yüzük olarak da yapılıyor." },
    en: { s: "What is this colorful handcraft by the women of Mudurnu?", c: ["Needle lace", "Carpet", "Wicker", "Marbling"], a: "Needle lace. Today it is also made into necklaces, earrings and rings." }
  },
  {
    id: "mengen-peyniri", konu: "festival", aks: "parti", tur: "dy", zor: 1, dogru: true,
    foto: "hediye-peynir.jpg", temsili: 1,
    tr: { s: "Mengen peyniri tavada kızartılarak da yenir.", a: "Evet, tavada da ızgarada da kızarır. Kaşara benzeyen sert bir peynirdir." },
    en: { s: "Mengen cheese can also be eaten fried in a pan.", a: "Yes, it fries well in a pan or on the grill. It is a firm cheese similar to kashkaval." }
  },

  /* ---------------- Spor (6) ---------------- */
  {
    id: "boluspor-yil", konu: "spor", aks: "spor", tur: "tahmin", zor: 2,
    foto: "boluspor-stadyum.jpg", min: 1950, max: 1980, adim: 1, cevap: 1965, pay: 2, birim: "yil",
    tr: { s: "Boluspor hangi yıl kuruldu?", a: "28 Aralık 1965’te kuruldu. 1970’te de ilk kez en üst lige çıktı.", az: "{n} yıl erken geldin, stat boş!", cok: "{n} yıl geç geldin, maç başladı!" },
    en: { s: "In which year was Boluspor founded?", a: "On 28 December 1965. In 1970 it reached the top league for the first time.", az: "{n} years early, the stadium is empty!", cok: "{n} years late, the match has started!" }
  },
  {
    id: "boluspor-ucuncu", konu: "spor", aks: "spor", tur: "sec", zor: 3,
    foto: "quiz/foto/boluspor-otobus.webp",
    tr: { s: "Boluspor 1974’te en üst ligi kaçıncı bitirdi?", c: ["Üçüncü", "Beşinci", "Onuncu", "Sonuncu"], a: "Üçüncü! Kulübün en iyi derecesi. Ertesi sezon Avrupa’da oynadı." },
    en: { s: "Where did Boluspor finish in the top league in 1974?", c: ["Third", "Fifth", "Tenth", "Last"], a: "Third, the club’s best result ever. The next season it played in Europe." }
  },
  {
    id: "arkut", konu: "spor", aks: "bere", tur: "sec", zor: 2, grup: "kayakli-kosu",
    foto: "quiz/foto/arkut-kayak.webp",
    tr: { s: "Milli kayaklı koşucuların antrenman yaptığı bu tesis hangi dağda?", c: ["Arkut Dağı", "Uludağ", "Erciyes", "Palandöken"], a: "Gerede’deki Arkut Dağı. Kayaklı koşu yarışlarına da ev sahipliği yapıyor.", g: "Beremi taktım, hazırım!" },
    en: { s: "National cross-country skiers train at this center. Which mountain is it on?", c: ["Mount Arkut", "Uludağ", "Mount Erciyes", "Palandöken"], a: "Mount Arkut in Gerede. It also hosts cross-country ski races.", g: "Beanie on, I’m ready!" }
  },
  {
    id: "olimpiyat", konu: "spor", aks: "bere", tur: "dy", zor: 2, grup: "kayakli-kosu", dogru: true,
    foto: "quiz/foto/arkut-kayak.webp",
    tr: { s: "Gerede’de yetişen iki sporcu 2026 Kış Olimpiyatları’na katıldı.", a: "Doğru. İrem Dursun ve Abdullah Yılmaz, kayaklı koşuda Türkiye’yi temsil etti." },
    en: { s: "Two athletes raised in Gerede took part in the 2026 Winter Olympics.", a: "True. İrem Dursun and Abdullah Yılmaz represented Turkey in cross-country skiing." }
  },
  {
    id: "hokey", konu: "spor", aks: "spor", tur: "sec", zor: 3,
    foto: "quiz/foto/hokey-sampiyon.webp",
    tr: { s: "Bolu Belediyespor kadın takımı bu kupayı 2018’de Avrupa’da hangi sporda kazandı?", c: ["Salon hokeyi", "Su topu", "Curling", "Ragbi"], a: "Salon hokeyi. Challenge 1 turnuvasını kazanıp kupayı Bolu’ya getirdiler." },
    en: { s: "In which sport did Bolu Belediyespor’s women win this European cup in 2018?", c: ["Indoor hockey", "Water polo", "Curling", "Rugby"], a: "Indoor hockey. They won the Challenge 1 tournament and brought the cup home to Bolu." }
  },
  {
    id: "sultanlar", konu: "spor", aks: "spor", tur: "sec", zor: 1,
    foto: "quiz/foto/bolu-voleybol.webp",
    tr: { s: "Bolu Belediyespor kadın voleybol takımı 2021’de hangi lige yükseldi?", c: ["Sultanlar Ligi", "Efeler Ligi", "Süper Lig", "Şampiyonlar Ligi"], a: "Sultanlar Ligi, kadın voleybolunun en üst ligi. Takım orada iki sezon oynadı." },
    en: { s: "Which league did Bolu Belediyespor’s women’s volleyball team reach in 2021?", c: ["Sultans League", "Efeler League", "Süper Lig", "Champions League"], a: "The Sultans League, the top women’s volleyball league in Turkey. The team played there for two seasons." }
  },

  /* ---------------- Doğa ve mevsimler (4) ---------------- */
  {
    id: "orman-orani", konu: "doga", aks: "tac", tur: "tahmin", zor: 2,
    foto: "yedigoller.jpg", min: 0, max: 100, adim: 1, cevap: 65, pay: 7, birim: "%",
    tr: { s: "Bolu’nun yüzde kaçı ormanlarla kaplı?", a: "Yüzde 65. Türkiye’nin en yeşil dördüncü ili.", az: "Benim evim daha büyük!", cok: "İnsanlara da yer bırakalım!" },
    en: { s: "What percentage of Bolu is covered by forest?", a: "65 percent. It is the fourth greenest province in Turkey.", az: "My home is bigger than that!", cok: "Let’s leave some room for people!" }
  },
  {
    id: "sonbahar", konu: "doga", aks: "tac", tur: "ikili", zor: 1,
    ciftFoto: ["compare-yedigoller-autumn.jpg", "compare-yedigoller-summer.jpg"],
    tr: { s: "Hangi Yedigöller fotoğrafı sonbaharda çekilmiş?", c: ["Bu", "Bu"], e: ["Sonbahar", "Yaz"], a: "Sarı, turuncu ve kızıl aynı anda görünüyorsa mevsim sonbahardır. Yedigöller’in en güzel zamanı.", g: "Yapraklara dikkat et." },
    en: { s: "Which photo of Yedigöller was taken in autumn?", c: ["This one", "This one"], e: ["Autumn", "Summer"], a: "When yellow, orange and red appear together, it’s autumn, the best time at Yedigöller.", g: "Look closely at the leaves." }
  },
  {
    id: "geyik-tur", konu: "doga", aks: "tac", tur: "sec", zor: 1, grup: "geyik",
    foto: "yedigoller.jpg",
    tr: { s: "Bolu ormanlarında hangisiyle karşılaşabilirsin?", c: ["Kızıl geyik", "Zürafa", "Kutup ayısı", "Kanguru"], a: "Kızıl geyik. Görürsen sessizce izle, ürkütme.", g: "Ayna getireyim mi?" },
    en: { s: "Which of these might you meet in the forests of Bolu?", c: ["Red deer", "Giraffe", "Polar bear", "Kangaroo"], a: "Red deer. If you see one, watch quietly and don’t scare it.", g: "Shall I bring a mirror?" }
  },
  {
    id: "geyik-istasyon", konu: "doga", aks: "tac", tur: "dy", zor: 3, grup: "geyik", dogru: true,
    foto: "compare-yedigoller-autumn.jpg",
    tr: { s: "Yedigöller’de bir geyik üretme istasyonu var.", a: "Doğru, milli parkın içinde. Geyiklerin korunması için kurulmuş.", g: "Bu soruda tarafsız kalamam." },
    en: { s: "There is a deer breeding station in Yedigöller.", a: "True, it is inside the national park and helps protect the deer.", g: "I can’t stay neutral on this one." }
  }
];
