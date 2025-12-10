# Deep One Database

Game Character Management System với Deck Builder

## Tính năng

- Quản lý nhân vật và trang bị
- Deck Builder với tính toán chỉ số tự động
- Đăng ký/Đăng nhập với bcrypt password hashing
- Quản lý nhân vật sở hữu
- Phân tích buff/debuff chi tiết
- Ảnh được lưu trên Cloudinary
- Dữ liệu được lưu trên MongoDB

## Cài đặt

```bash
npm install
```

## Cấu hình

Tạo file `.env`:

```env
# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# MongoDB
MONGODB_URI=mongodb://localhost:27017/deep-one-database

# Session
SESSION_SECRET=your-secret-key-here

# Server Port (optional)
PORT=8083
```

## Chạy ứng dụng

```bash
npm start
```

## Tài khoản Admin mặc định

- Username: `admin`
- Password: `admin123`

**QUAN TRỌNG**: Đổi mật khẩu admin ngay sau khi deploy!

## Cấu trúc Project

- `routes/` - Route handlers
- `views/` - EJS templates
- `models/` - Data models
- `repositories/` - Data access layer
- `services/` - Business logic
- `middleware/` - Middleware functions
- `config/` - Configuration files
- `utils/` - Utility functions

## Deployment

Xem `DEPLOYMENT.md` và `DEPLOYMENT_CHECKLIST.md` để biết chi tiết về deployment.

## Lưu ý

- Ảnh được lưu trên Cloudinary (không cần thư mục `public/assets/ssr/`, `sr/`, `equipment/`)
- Dữ liệu được lưu trên MongoDB (không cần file JSON trong `data/cache/`)
- Users được quản lý qua hệ thống đăng ký (không import từ JSON)

