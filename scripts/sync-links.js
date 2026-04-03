/**
 * Script Đồng bộ hóa URL từ Cloudinary
 * Dành riêng cho trường hợp ảnh đã được up tay (manual) lên Cloudinary
 * nhưng file JSON ở local vẫn chưa được cập nhật link.
 */

const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Cấu hình Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Đường dẫn tới file JSON cần cập nhật (bạn có thể đổi thành units.json nếu cần)
const JSON_PATH = path.join(__dirname, '../data/cache/output.json');

async function main() {
  console.log('=== BẮT ĐẦU ĐỒNG BỘ LINK TỪ CLOUDINARY ===\n');

  if (!fs.existsSync(JSON_PATH)) {
    console.error(` Lỗi: Không tìm thấy file ${JSON_PATH}`);
    process.exit(1);
  }

  const unitsData = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  console.log(`Đang kiểm tra ${unitsData.length} nhân vật...\n`);

  let syncedCount = 0;
  let skipCount = 0;
  let errorCount = 0;
  let updatedUnits = [];

  for (let i = 0; i < unitsData.length; i++) {
    const unit = unitsData[i];

    // Bỏ qua nếu đã có link HTTP hoặc không có data
    if (!unit.imgLink || unit.imgLink.startsWith('http')) {
      skipCount++;
      updatedUnits.push(unit);
      continue;
    }

    // Tái tạo public_id chuẩn xác như trên Cloudinary
    const fileName = unit.imgLink;
    const publicId = fileName.replace(/\.png$/i, '');
    const fullPublicId = `deep-one/units/${publicId}`;

    try {
      // Dùng Admin API gõ cửa Cloudinary hỏi xem có file này không
      const resource = await cloudinary.api.resource(fullPublicId);
      
      // Lấy được link thì gắn đè lại vào unit
      const updatedUnit = {
        ...unit,
        imgLink: resource.secure_url
      };
      
      updatedUnits.push(updatedUnit);
      syncedCount++;
      console.log(`[${i + 1}] ${unit.name}:  Đã phục hồi link thành công`);

    } catch (error) {
      errorCount++;
      updatedUnits.push(unit); // Giữ nguyên data cũ để không bị mất
      
      if (error.http_code === 404) {
        console.log(`[${i + 1}] ${unit.name}:  Không tìm thấy trên Cloudinary (Chắc chắn đã up chưa?)`);
      } else {
        console.error(`[${i + 1}] ${unit.name}:  Lỗi API:`, error.message);
      }
    }

    // Delay 200ms để không bị Cloudinary khóa mõm vì spam request (Rate Limit)
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  // Ghi đè file JSON bằng mảng mới đã có link
  fs.writeFileSync(JSON_PATH, JSON.stringify(updatedUnits, null, 2), 'utf8');

  console.log('\n=== TỔNG KẾT ===');
  console.log(`Đã đồng bộ (lấy lại link): ${syncedCount}`);
  console.log(`Đã có sẵn / Bỏ qua: ${skipCount}`);
  console.log(`Lỗi / Không tìm thấy: ${errorCount}`);
  console.log(`Đã lưu file: ${JSON_PATH}`);
}

if (require.main === module) {
  main().catch(err => {
    console.error('Lỗi không mong muốn:', err);
    process.exit(1);
  });
}

module.exports = { main };