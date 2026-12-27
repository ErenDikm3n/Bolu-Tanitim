# Doğanın Kalbi, Yeşilin Başkenti: Bolu

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Dil Desteği](https://img.shields.io/badge/Dil-TR%20%2F%20EN-10B981?style=for-the-badge)
![Bağımlılık](https://img.shields.io/badge/Bağımlılık-Zero%20Dependency-065F46?style=for-the-badge)

Bolu'nun köklü tarihini, eşsiz doğasını, gezilecek yerlerini, 9 ilçesini, yöresel mutfağını, Bolu Abant İzzet Baysal Üniversitesi (BAİBÜ) öncülüğündeki eğitim gücünü, festivallerini ve sanayisini modern ve etkileşimli bir arayüzle tanıtan şehir rehberi web projesi.

---

## 🌐 Canlı Önizleme

> 🔗 **Canlı Site:** [https://erendikm3n.github.io/Bolu-Tanitim/](https://erendikm3n.github.io/Bolu-Tanitim/)

---

## ✨ Öne Çıkan Özellikler

- **🎨 Özel Tasarım SVG Logo:** Bolu'nun "B" harfi içinde dağ, köknar ağacı ve göl silüetini birleştiren özel vektörel logo (favicon, açılış ekranı, üst menü ve alt bilgide).
- **🍂 Mevsim Karşılaştırma Slider'ı:** Abant, Gölcük ve Yedigöller için yaz ve sonbahar/kış manzaralarını sürükleyerek karşılaştırma imkânı.
- **🗺️ İnteraktif Harita & Gezilecek Yerler:** Kategori filtreleri, etkileşimli rota/harita alanı ve her nokta için görselli detay modalları.
- **🏘️ 9 İlçesiyle Bolu Vitrini:** Bolu Merkez başta olmak üzere Gerede, Mengen, Mudurnu, Göynük, Seben, Dörtdivan, Yeniçağa ve Kıbrıscık ilçeleri için kartvizit düzeni ve ileri/geri gezilebilen ilçe detay pencereleri.
- **🍽️ Yöresel Lezzetler Şeridi:** Kaydırılabilir yemek vitrini ve her lezzet için detaylı sunum/köken çekmecesi.
- **⚽ Spor:** Boluspor’un kısa tanıtımı ve başarıları; kayaklı koşu, voleybol, salon hokeyi ve hentboldan öne çıkanlar.
- **🎁 Ne Alınır & Sık Sorulanlar:** Bolu’dan götürülebilecek altı yöresel ürün ve yola çıkmadan önce merak edilenlerin kısa cevapları.
- **💬 Ayvaz (Geyik Asistan):** Köşede bekleyen geyik, adını Köroğlu’nun yoldaşından alır; yazılan soruyu sitedeki bilgilerle cevaplar, "Mengen" gibi bir ad yazınca o karta götürür. Türkçe ve İngilizce, yapay zekâ ya da sunucu kullanmaz.
- **🦌 Bolu Quizi:** Ayvaz’ın sunduğu 60 soruluk mini oyun; her turda 10 soru, dört oyun türü ve sonunda bir unvan. Bağlantı gönderilen arkadaş aynı soruları çözer, puanlar yan yana gelir.
- **🧭 Konumdan Yol Tarifi:** Ziyaretçinin izniyle bulunduğu yerden seçilen durağa Google Haritalar rotası.
- **🎪 Festivaller, Doğa & Eğitim Rehberi:** Yıl boyu şenlik takvimi, filtrelenebilir açık hava aktiviteleri, BAİBÜ eğitim bölümü ve doğaya saygılı sanayi alanları.
- **🌍 TR / EN Anlık Dil Desteği & Arama:** Sayfayı yenilemeden Türkçe / İngilizce geçişi (`i18n-en.js`), anlık site içi arama ve Bolu hava durumu göstergesi.
- **📱 Mobil Uyumlu (Responsive) Deneyim:** Sol çekmece (drawer) navigasyon menüsü, okuma ilerleme çubuğu ve akıcı kaydırma optimizasyonları.

---

## 🛠️ Kullanılan Teknolojiler

- **HTML5** (Semantik sayfa yapısı & gömülü SVG)
- **CSS3** (Özel değişkenler, responsive grid/flex düzenler, animasyonlar)
- **Vanilla JavaScript** (Modüler etkileşim yönetimi ve çift dil altyapısı)

Herhangi bir framework, paket yöneticisi veya derleme (build) adımı gerektirmez.

---

## 📁 Klasör Yapısı

```text
Bolu/
├── index.html      # Ana sayfa iskeleti, SVG logo ve içerik bölümleri
├── styles.css      # Tema stilleri, responsive kurallar ve animasyonlar
├── app.js          # Harita, slider, arama, modal ve arayüz etkileşimleri
├── i18n-en.js      # İngilizce çeviri sözlüğü
├── asistan.js      # Geyik asistan: soruyu anlar, cevaplar, sayfada götürür
├── asistan.css     # Geyik asistan stilleri
├── asistan-cevaplar.js # Asistanın bildikleri (Türkçe ve İngilizce)
├── asistan-sohbet.js   # Asistanın günlük sohbeti (örnek sözler ve cevaplar)
├── asistan-hafiza.js   # Asistanın hafızası ve gezi planı
├── quiz.js         # Bolu Quizi oyun motoru
├── kapisma.html   # Quizden gönderilen bağlantının önizlemesi (İngilizcesi challenge.html)
├── quiz.css        # Bolu Quizi stilleri
├── quiz-sorular.js # 60 soru (Türkçe ve İngilizce)
├── assets/
│   └── images/     # Doğa, ilçe ve yöresel lezzet görselleri
└── README.md       # Proje tanıtım dosyası
```

---

## 📷 Fotoğraf Kaynakları

Wikimedia Commons görsellerinin yazar ve lisans bilgileri sitenin alt bilgisindeki **Fotoğraf Kaynakları** bölümünde yer alır. Abant Kebabı, Bolu Köftesi, Mengen Pilavı, Ovmaç Çorbası ve Saray Helvası fotoğrafları temsilidir.

---

## 🚀 Yerelde Çalıştırma

Projeyi bilgisayarında çalıştırmak için:

1. Repoyu indir veya klonla.
2. Doğrudan `index.html` dosyasını tarayıcıda aç **veya** proje klasöründe yerel bir sunucu başlat:

```bash
python -m http.server 8000
```

Ardından tarayıcıdan `http://localhost:8000` adresine git.
