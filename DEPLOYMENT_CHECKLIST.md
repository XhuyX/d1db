# Deployment Checklist

## Đã hoàn thành

### 1. Cloudinary Integration
- Upload script cho units (`scripts/upload-to-cloudinary.js`)
- Upload script cho equipment (`scripts/upload-equipment-to-cloudinary.js`)
- Tất cả ảnh đã được upload lên Cloudinary
- Models hỗ trợ cả Cloudinary URL và local path
- Views hỗ trợ cả Cloudinary URL và local path
- JavaScript trong views hỗ trợ cả Cloudinary URL và local path

### 2. Authentication & Security
- Đăng ký user với bcrypt password hashing
- Đăng nhập với bcrypt password verification
- Admin accounts quản lý trong `data/admin.json` (không hard code)
- File `.env` được ignore (chứa API keys)

### 3. Git Configuration
- `.gitignore` đã được cấu hình đầy đủ
- Ảnh local được ignore (đã có trên Cloudinary)
- Data files được ignore (đã có trên MongoDB)
- Scripts local được ignore (scrapers, upload scripts)
- Admin file được ignore (chứa password hash)

### 4. Code Updates
- Models (`Units.js`, `Equipment.js`) hỗ trợ Cloudinary URL
- Views sử dụng helper functions để xử lý image URLs
- JavaScript trong views hỗ trợ Cloudinary URL
- Helper functions trong `config/app.js` cho image URLs

## Checklist trước khi Deploy

### Pre-Deployment

- [ ] **Cài đặt dependencies**
  ```bash
  npm install
  ```

- [ ] **Kiểm tra file `.env`**
  - [ ] `CLOUDINARY_CLOUD_NAME`
  - [ ] `CLOUDINARY_API_KEY`
  - [ ] `CLOUDINARY_API_SECRET`
  - [ ] `MONGODB_URI`
  - [ ] `SESSION_SECRET`
  - [ ] `PORT` (optional)

- [ ] **Kiểm tra MongoDB**
  - [ ] MongoDB đã được migrate data
  - [ ] Units data đã có trong MongoDB
  - [ ] Equipment data đã có trong MongoDB
  - [ ] Users data đã có trong MongoDB (nếu có)

- [ ] **Kiểm tra Cloudinary**
  - [ ] Tất cả ảnh units đã upload (kiểm tra `imgLink` là URL)
  - [ ] Tất cả ảnh equipment đã upload (kiểm tra `imageLink` là URL)
  - [ ] Test load ảnh từ Cloudinary

- [ ] **Kiểm tra Admin Account**
  - [ ] File `data/admin.json` đã được tạo
  - [ ] Đổi mật khẩu admin mặc định (`admin123`)
  - [ ] Test đăng nhập admin

### Files cần Deploy

- [x] `server.js` - Entry point
- [x] `package.json` - Dependencies
- [x] `package-lock.json` - Lock file
- [x] `config/` - Configuration files
- [x] `routes/` - Route handlers
- [x] `views/` - EJS templates
- [x] `models/` - Data models
- [x] `repositories/` - Data repositories
- [x] `services/` - Business logic
- [x] `middleware/` - Middleware functions
- [x] `utils/` - Utility functions
- [x] `public/css/` - CSS files
- [x] `public/js/` - JavaScript files
- [x] `public/assets/elements/` - Element icons

### Files KHÔNG cần Deploy

- [x] `public/assets/ssr/` - Ảnh units SSR (đã có trên Cloudinary)
- [x] `public/assets/sr/` - Ảnh units SR (đã có trên Cloudinary)
- [x] `public/assets/equipment/` - Ảnh equipment (đã có trên Cloudinary)
- [x] `data/cache/*.json` - Cache files (đã có trên MongoDB)
- [x] `data/users.json` - User data (đã có trên MongoDB)
- [x] `data/admin.json` - Admin data (sẽ được tạo tự động)
- [x] `scrapers/` - Scrapers (chỉ chạy local)
- [x] `scripts/upload-*.js` - Upload scripts (chỉ chạy local)
- [x] `.env` - Environment variables (KHÔNG BAO GIỜ commit)

### Post-Deployment

- [ ] **Test các chức năng chính**
  - [ ] Đăng ký user mới
  - [ ] Đăng nhập user
  - [ ] Đăng nhập admin
  - [ ] Xem danh sách units (ảnh load từ Cloudinary)
  - [ ] Xem danh sách equipment (ảnh load từ Cloudinary)
  - [ ] Thêm/xóa units
  - [ ] Tạo/sửa deck
  - [ ] Tính toán stats

- [ ] **Kiểm tra performance**
  - [ ] Ảnh load nhanh từ Cloudinary
  - [ ] Không có lỗi 404 cho ảnh
  - [ ] Database queries hoạt động tốt

- [ ] **Security Check**
  - [ ] File `.env` không được commit
  - [ ] Admin password đã được đổi
  - [ ] Session secret đủ mạnh
  - [ ] HTTPS được bật (nếu có)

## Troubleshooting

### Ảnh không hiển thị
- Kiểm tra `imgLink`/`imageLink` trong database có phải URL Cloudinary không
- Kiểm tra Cloudinary URL có accessible không
- Kiểm tra CORS settings trên Cloudinary (nếu cần)

### Lỗi kết nối MongoDB
- Kiểm tra `MONGODB_URI` trong `.env`
- Kiểm tra MongoDB đã được migrate data chưa
- Kiểm tra network/firewall settings

### Lỗi đăng nhập
- Kiểm tra `data/admin.json` đã được tạo chưa
- Kiểm tra password hash có đúng không
- Kiểm tra session secret trong `.env`

## Notes

- File `data/admin.json` sẽ được tạo tự động khi chạy ứng dụng lần đầu
- Admin mặc định: `admin` / `admin123` - **NHỚ ĐỔI NGAY**
- Tất cả ảnh đã được upload lên Cloudinary, không cần thư mục `public/assets/ssr/`, `sr/`, `equipment/`
- Data đã được migrate lên MongoDB, không cần file JSON trong `data/cache/`

