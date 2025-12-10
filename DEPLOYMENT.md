# Hướng dẫn Deploy lên Hosting

## Tổng quan

Project này được thiết kế để deploy lên hosting với các dịch vụ bên ngoài:
- **Cloudinary**: Lưu trữ ảnh (units và equipment)
- **MongoDB**: Lưu trữ dữ liệu (units, equipment, users)

## Files/Folders KHÔNG được deploy

Các files/folders sau đã được ignore trong `.gitignore` và **KHÔNG** cần upload lên hosting:

### 1. Ảnh (đã có trên Cloudinary)
- `public/assets/ssr/` - Ảnh units SSR
- `public/assets/sr/` - Ảnh units SR  
- `public/assets/equipment/` - Ảnh equipment

**Lưu ý**: `public/assets/elements/` vẫn được giữ lại vì cần thiết cho UI.

### 2. Data files (đã có trên MongoDB)
- `data/cache/*.json` - Cache files từ scrapers
- `data/cache/*.html` - HTML cache files
- `data/users.json` - User data (sẽ được migrate lên MongoDB)

### 3. Scripts chỉ chạy ở local
- `scrapers/` - Tất cả scrapers (unitCollector, equipmentCollector, translator)
- `scripts/upload-to-cloudinary.js` - Script upload ảnh units
- `scripts/upload-equipment-to-cloudinary.js` - Script upload ảnh equipment
- `scripts/migrate-to-mongodb.js` - Script migrate data
- `scripts/import-data-to-mongodb.js` - Script import data
- `setup-assets.js` - Setup script

### 4. Documentation
- Tất cả file `.md` (trừ `README.md`)

### 5. Environment files
- `.env` - Chứa API keys (KHÔNG BAO GIỜ commit)

## Files CẦN deploy

### Core Application
- `server.js` - Entry point
- `package.json` - Dependencies
- `package-lock.json` - Lock file

### Source Code
- `config/` - Configuration files
- `routes/` - Route handlers
- `views/` - EJS templates
- `models/` - Data models
- `repositories/` - Data repositories
- `services/` - Business logic
- `middleware/` - Middleware functions
- `utils/` - Utility functions
- `public/css/` - CSS files
- `public/js/` - JavaScript files
- `public/assets/elements/` - Element icons

## Cấu hình Environment Variables

Tạo file `.env` trên hosting với các biến sau:

```env
# Cloudinary (bắt buộc)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# MongoDB (bắt buộc)
MONGODB_URI=mongodb://localhost:27017/deep-one-database
# Hoặc MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/deep-one-database

# Session Secret (bắt buộc)
SESSION_SECRET=your-secret-key-here

# Server Port (tùy chọn, mặc định 8083)
PORT=8083
```

## Quy trình Deploy

### 1. Chuẩn bị dữ liệu

**Trước khi deploy:**

1. **Upload ảnh lên Cloudinary** (chạy ở local):
   ```bash
   npm run upload:cloudinary
   npm run upload:equipment:cloudinary
   ```

2. **Migrate data lên MongoDB** (chạy ở local):
   ```bash
   npm run migrate
   # Hoặc import trực tiếp:
   npm run import-data
   ```

### 2. Deploy code

1. **Clone repository** (hoặc upload code):
   ```bash
   git clone <repository-url>
   cd deep-one-database
   ```

2. **Cài đặt dependencies**:
   ```bash
   npm install --production
   ```

3. **Tạo file `.env`** với các biến môi trường cần thiết

4. **Chạy ứng dụng**:
   ```bash
   npm start
   # Hoặc với PM2:
   pm2 start server.js --name deep-one-database
   ```

### 3. Kiểm tra

- Truy cập ứng dụng tại `http://your-domain:PORT`
- Kiểm tra kết nối MongoDB
- Kiểm tra ảnh load từ Cloudinary
- Test các chức năng chính

## Lưu ý quan trọng

1. **KHÔNG commit file `.env`** - Chứa API keys nhạy cảm
2. **Ảnh đã có trên Cloudinary** - Không cần upload thư mục `public/assets/`
3. **Data đã có trên MongoDB** - Không cần upload file JSON
4. **Scripts chỉ chạy ở local** - Scrapers và upload scripts không cần trên hosting

## Troubleshooting

### Lỗi kết nối MongoDB
- Kiểm tra `MONGODB_URI` trong `.env`
- Đảm bảo MongoDB đã được migrate data

### Ảnh không hiển thị
- Kiểm tra `imgLink` trong database có phải URL Cloudinary không
- Kiểm tra cấu hình Cloudinary trong `.env`

### Session không hoạt động
- Kiểm tra `SESSION_SECRET` trong `.env`
- Đảm bảo secret key đủ mạnh và không bị lộ



