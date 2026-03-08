# FSAL Sanat Galerisi - Kurulum Rehberi

## 🚀 Hızlı Başlangıç

### 1️⃣ Bağımlılıkları Kur
```bash
npm install
```

### 2️⃣ Çevre Dosyası Oluştur
Proje kök dizinine `.env.local` dosyası oluştur:

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
DATABASE_URL=postgresql://user:password@host:5432/dbname
SENDGRID_API_KEY=your_sendgrid_api_key
```

**Firebase bilgilerini nereden alacaksın?**
- Firebase Console → Proje Ayarları → Genel → Web uygulaması bilgilerinden kopyala

**SendGrid API Key?**
- SendGrid hesabından "API Keys" bölümünden al

### 3️⃣ Geliştirme Sunucusunu Başlat
```bash
npm run dev
```

Uygulama **http://localhost:5000** adresinde açılacak

---

## 📁 Proje Yapısı
```
fsall/
├── client/              # React frontend (Vite)
├── server/              # Express API backend
├── shared/              # Shared TypeScript schemas
├── package.json         # npm dependencies
├── tailwind.config.ts   # Styling configuration
├── vite.config.ts       # Vite configuration
└── .env.local          # (Sende oluşturacaksın)
```

---

## 🛠️ Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Geliştirme sunucusunu başlat |
| `npm run build` | Production build yap |
| `npm run preview` | Build'i ön-izleme olarak aç |

---

## ⚙️ Windows Kullanıyorsan
```bash
npm install -g cross-env
```

---

## 📋 Kontrol Listesi

- [ ] `npm install` çalıştırdın
- [ ] `.env.local` dosyasını oluşturdun
- [ ] Firebase bilgilerini `.env.local`'e yazdın
- [ ] `npm run dev` çalıştırdın
- [ ] http://localhost:5000 'de açtın

---

## 🆘 Sorun Giderme

**Port 5000 zaten kullanılıyorsa:**
```bash
# Windows
netstat -ano | findstr :5000

# Mac/Linux
lsof -i :5000
```

**Firebase bağlantısı başarısız:**
- `.env.local` dosyasında hata var mı kontrol et
- Tüm Firebase bilgilerini doğru kopyaladın mı?

**npm install hatası:**
```bash
npm cache clean --force
npm install
```

---

## 📱 Özellikler

✅ Firebase Authentication (Email doğrulama)  
✅ Sanat eserleri galerisi  
✅ Mesaj sistemi (Alıcı ↔ Satıcı)  
✅ Destek (Support) sistemi  
✅ Admin paneli  
✅ Sanatçı paneli  
✅ Responsive tasarım (Mobil-uyumlu)  
✅ Dark/Light tema  

---

**Başarılar! 🎨**
