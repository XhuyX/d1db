/**
 * Script để upload ảnh lên Cloudinary và cập nhật imgLink trong units.json
 * - Đã tối ưu: Bỏ qua kiểm tra Admin API để tránh Rate Limit
 * - Upload ảnh nếu chưa có (dùng overwrite: false)
 * - Cập nhật imgLink trong units.json với URL Cloudinary
 */

const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Cấu hình Cloudinary từ biến môi trường
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const UNITS_JSON_PATH = path.join(__dirname, '../data/cache/output.json');
const ASSETS_ROOT = path.join(__dirname, '../public/assets');

/**
 * Upload ảnh lên Cloudinary
 * Ghi chú: Đã gộp bước check tồn tại vào đây. Nếu ảnh đã có, Cloudinary 
 * sẽ trả về URL cũ (nhờ overwrite: false) mà không tốn quota upload.
 * * @param {string} imagePath - Đường dẫn file ảnh local
 * @param {string} publicId - Public ID để lưu trên Cloudinary
 * @returns {Promise<string>} - URL của ảnh trên Cloudinary
 */
/**
 * Upload ảnh lên Cloudinary (Chế độ Debug)
 * - Sử dụng Base64 để chống lỗi đường dẫn
 * - Bật overwrite: true để ép upload lại các file nghi ngờ bị lỗi rỗng
 */
async function uploadImage(imagePath, publicId) {
  try {
    // 1. Đọc file thành Base64
    const fileBase64 = fs.readFileSync(imagePath, 'base64');
    const dataUri = `data:image/png;base64,${fileBase64}`;

    // 2. ÉP UPLOAD: overwrite: true
    const result = await cloudinary.uploader.upload(dataUri, {
      public_id: publicId,
      folder: 'deep-one/units',
      overwrite: true, // <-- Quan trọng: Bắt buộc tải đè lên file cũ nếu có
      resource_type: 'image'
    });

    // 3. IN URL RA ĐỂ KIỂM CHỨNG
    console.log(`   -> Link Cloudinary trả về: ${result.secure_url}`);
    
    return result.secure_url;
  } catch (error) {
    const errorMsg = error.message || (error.error && error.error.message) || JSON.stringify(error);
    console.error(`   -> LỖI THỰC SỰ KHI UPLOAD:`, errorMsg);
    throw new Error(errorMsg); 
  }
}

/**
 * Tạo public ID từ tên file (loại bỏ extension và làm sạch ký tự đặc biệt)
 * @param {string} fileName - Tên file
 * @returns {string} - Public ID
 */
function createPublicId(fileName) {
  // Loại bỏ extension .png
  return fileName.replace(/\.png$/i, '');
}

/**
 * Xử lý upload và cập nhật cho một unit
 * @param {Object} unit - Unit object từ JSON
 * @param {number} index - Index của unit trong array
 * @returns {Promise<Object>} - Unit đã được cập nhật
 */
async function processUnit(unit, index) {
  // Bỏ qua nếu imgLink đã là URL Cloudinary
  if (unit.imgLink && unit.imgLink.startsWith('http')) {
    console.log(`[${index + 1}] ${unit.name}: Đã có URL Cloudinary, bỏ qua`);
    return unit;
  }

  // Bỏ qua nếu không có imgLink
  if (!unit.imgLink || unit.imgLink.trim() === '') {
    console.log(`[${index + 1}] ${unit.name}: Không có imgLink, bỏ qua`);
    return unit;
  }

  const fileName = unit.imgLink;
  const folder = unit.isSsr ? 'ssr' : 'sr';
  const localImagePath = path.join(ASSETS_ROOT, folder, fileName);

  // Kiểm tra file local có tồn tại không
  if (!fs.existsSync(localImagePath)) {
    console.log(`[${index + 1}] ${unit.name}: File local không tồn tại: ${localImagePath}`);
    return unit;
  }

  // Tạo public ID (Không cần ghép thêm 'deep-one/units/' vì hàm upload đã có config folder)
  const publicId = createPublicId(fileName);

  try {
    // Gọi thẳng hàm upload. Cloudinary sẽ tự lo việc check trùng lặp
    const cloudinaryUrl = await uploadImage(localImagePath, publicId);
    console.log(`[${index + 1}] ${unit.name}: Đã xử lý (Upload thành công hoặc ảnh đã tồn tại)`);

    // Cập nhật imgLink với URL Cloudinary
    return {
      ...unit,
      imgLink: cloudinaryUrl
    };
  } catch (error) {
    // Bắt lỗi chuẩn mực, không bị undefined
    console.error(`[${index + 1}] ${unit.name}: Lỗi khi xử lý:`, error.message);
    return unit; // Trả về unit gốc nếu có lỗi để không làm hỏng data
  }
}

/**
 * Hàm chính (Giữ nguyên hoàn toàn logic lặp và lưu file)
 */
async function main() {
  console.log('=== Bắt đầu upload ảnh lên Cloudinary ===\n');

  // Kiểm tra cấu hình Cloudinary
  if (!process.env.CLOUDINARY_CLOUD_NAME || 
      !process.env.CLOUDINARY_API_KEY || 
      !process.env.CLOUDINARY_API_SECRET) {
    console.error('Lỗi: Chưa cấu hình Cloudinary!');
    console.error('Vui lòng thêm vào file .env');
    process.exit(1);
  }

  // Đọc units.json
  if (!fs.existsSync(UNITS_JSON_PATH)) {
    console.error(`Lỗi: Không tìm thấy file ${UNITS_JSON_PATH}`);
    process.exit(1);
  }

  const unitsData = JSON.parse(fs.readFileSync(UNITS_JSON_PATH, 'utf8'));
  console.log(`Tìm thấy ${unitsData.length} units\n`);

  // Xử lý từng unit
  const updatedUnits = [];
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (let i = 0; i < unitsData.length; i++) {
    const unit = unitsData[i];
    const originalImgLink = unit.imgLink;
    
    const updatedUnit = await processUnit(unit, i);
    updatedUnits.push(updatedUnit);

    // Đếm kết quả
    if (updatedUnit.imgLink !== originalImgLink) {
      successCount++;
    } else if (originalImgLink && originalImgLink.startsWith('http')) {
      skipCount++;
    } else {
      errorCount++;
    }

    // Delay nhỏ để tránh rate limit của Upload API
    if (i < unitsData.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }

  // Lưu lại units.json
  fs.writeFileSync(UNITS_JSON_PATH, JSON.stringify(updatedUnits, null, 2), 'utf8');
  console.log('\n=== Hoàn thành ===');
  console.log(`Tổng số units: ${unitsData.length}`);
  console.log(`Upload thành công: ${successCount}`);
  console.log(`Đã có sẵn (bỏ qua): ${skipCount}`);
  console.log(`Lỗi/Bỏ qua: ${errorCount}`);
  console.log(`\nĐã cập nhật file: ${UNITS_JSON_PATH}`);
}

// Chạy script
if (require.main === module) {
  main().catch(error => {
    console.error('Lỗi không mong muốn:', error);
    process.exit(1);
  });
}

module.exports = { main };