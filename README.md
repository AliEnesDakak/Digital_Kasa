# Ally Cafe - Dijital Kasa & POS Sistemi

Modern, dokunmatik ekran uyumlu, USB termal yazıcı (ESC/POS) destekli ve Excel dosya veritabanı entegrasyonuna sahip kafe/restoran dijital kasa sistemi.

## 🚀 Özellikler

- **Hızlı Satış & Dokunmatik POS:**
  - Kategori ve ürün bazlı hızlı sipariş oluşturma
  - Dokunmatik ekranlar için optimize edilmiş buton ve arayüz kontrolleri
  - Nakit, Kredi Kartı ve Cariye satış seçenekleri
  - Anlık sepet yönetimi ve indirim / ikram özellikleri

- **Özelleştirilmiş Stok & Envanter Takibi:**
  - Kullanıcı tanımlı bağımsız stok kalemleri (örn. Su, Meşrubat, Kahve vb.)
  - Menü ürünleriyle birebir eşleşme ve kasada satıldıkça stoktan otomatik düşme
  - Hızlı stok giriş/çıkış modalı (+10, +25, +50, +100 vb.)
  - Kritik stok uyarı eşikleri ve tükenme bildirimleri

- **7 Sekmeli Kapsamlı Excel & Dosya Veritabanı:**
  - `database.json` ile kalıcı yerel veritabanı
  - Otomatik güncellenen çok sekmeli Microsoft Excel (`kasa_veritabani.xlsx`) çıktısı:
    1. Kasa Mali Raporu (Günlük Ciro, Nakit, Kart, Giderler, Net Kâr)
    2. Satış Geçmişi (90 Gün)
    3. Satılan Ürün Detay (Pivot Tablo uyumlu)
    4. Gider ve Harcamalar
    5. Stok ve Envanter
    6. Menü ve Fiyatlar
    7. Ürün Satış Analizi (En Çok Satanlar)

- **ESC/POS Termal Fiş Yazıcı Desteği:**
  - USB bağlantılı 80mm ve 58mm termal yazıcılarla doğrudan (RAW Print / Windows Spooler) iletişim
  - Otomatik kağıt kesme ve Türkçe karakter kodlama desteği

- **Kasa Kapanış & Gün Özeti:**
  - Gün açılış ve kapanış oturumları
  - Günlük gider/harcama takibi
  - 90 günlük geçmiş sipariş kaydı

## 🛠️ Teknolojiler

- **Frontend:** React 19, Vite, Tailwind CSS v4, Zustand, Lucide React, Recharts
- **Backend / Print & DB Server:** Node.js, Express, XLSX (SheetJS), PowerShell WinSpool API

## ⚡ Hızlı Başlangıç

1. Bağımlılıkları yükleyin:
```bash
npm install
cd server && npm install && cd ..
```

2. Tek tıkla başlatmak için:
`Digital_Kasa_Başlat.bat` dosyasını çalıştırın.

Veya manuel olarak:
```bash
# Terminal 1 - Backend Server (Port 3001)
cd server
node index.js

# Terminal 2 - Frontend Web UI (Port 5173)
npm run dev
```
Tarayıcınızda `http://localhost:5173` adresine gidin.
