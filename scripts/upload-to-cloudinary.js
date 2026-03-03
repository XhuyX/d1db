/**
 * Script để upload ảnh lên Cloudinary và cập nhật imgLink trong units.json
 * - Kiểm tra xem ảnh đã tồn tại trên Cloudinary chưa để tránh upload lại
 * - Upload ảnh nếu chưa có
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
 * Kiểm tra xem ảnh đã tồn tại trên Cloudinary chưa
 * @param {string} publicId - Public ID của ảnh trên Cloudinary
 * @returns {Promise<boolean>} - true nếu ảnh đã tồn tại
 */
async function checkImageExists(publicId) {
  try {
    const result = await cloudinary.api.resource(publicId);
    return result !== null;
  } catch (error) {
    // Nếu lỗi là "not found", ảnh chưa tồn tại
    if (error.http_code === 404) {
      return false;
    }
    // Các lỗi khác thì throw lại
    throw error;
  }
}

/**
 * Upload ảnh lên Cloudinary
 * @param {string} imagePath - Đường dẫn file ảnh local
 * @param {string} publicId - Public ID để lưu trên Cloudinary
 * @returns {Promise<string>} - URL của ảnh trên Cloudinary
 */
async function uploadImage(imagePath, publicId) {
  try {
    const result = await cloudinary.uploader.upload(imagePath, {
      public_id: publicId,
      folder: 'deep-one/units', // Tổ chức ảnh trong folder
      overwrite: false, // Không ghi đè nếu đã tồn tại
      resource_type: 'image'
    });
    return result.secure_url;
  } catch (error) {
    console.error(`Lỗi khi upload ảnh ${imagePath}:`, error.message);
    throw error;
  }
}

/**
 * Tạo public ID từ tên file (loại bỏ extension và làm sạch ký tự đặc biệt)
 * @param {string} fileName - Tên file
 * @returns {string} - Public ID
 */
function createPublicId(fileName) {
  // Loại bỏ extension .png
  let publicId = fileName.replace(/\.png$/i, '');
  // Cloudinary public_id chỉ chấp nhận: a-z, A-Z, 0-9, _, -, /
  // Giữ nguyên tên file vì có thể chứa ký tự đặc biệt, Cloudinary sẽ tự xử lý
  return publicId;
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

  // Tạo public ID
  const publicId = `deep-one/units/${createPublicId(fileName)}`;

  try {
    // Kiểm tra xem ảnh đã tồn tại trên Cloudinary chưa
    const exists = await checkImageExists(publicId);
    
    let cloudinaryUrl;
    if (exists) {
      // Nếu đã tồn tại, lấy URL từ Cloudinary
      const resource = await cloudinary.api.resource(publicId);
      cloudinaryUrl = resource.secure_url;
      console.log(`[${index + 1}] ${unit.name}: Ảnh đã tồn tại trên Cloudinary`);
    } else {
      // Nếu chưa tồn tại, upload lên
      cloudinaryUrl = await uploadImage(localImagePath, publicId);
      console.log(`[${index + 1}] ${unit.name}: Đã upload lên Cloudinary`);
    }

    // Cập nhật imgLink với URL Cloudinary
    return {
      ...unit,
      imgLink: cloudinaryUrl
    };
  } catch (error) {
    console.error(`[${index + 1}] ${unit.name}: Lỗi khi xử lý:`, error.message);
    return unit; // Trả về unit gốc nếu có lỗi
  }
}

/**
 * Hàm chính
 */
async function main() {
  console.log('=== Bắt đầu upload ảnh lên Cloudinary ===\n');

  // Kiểm tra cấu hình Cloudinary
  if (!process.env.CLOUDINARY_CLOUD_NAME || 
      !process.env.CLOUDINARY_API_KEY || 
      !process.env.CLOUDINARY_API_SECRET) {
    console.error('Lỗi: Chưa cấu hình Cloudinary!');
    console.error('Vui lòng thêm vào file .env:');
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

    // Delay nhỏ để tránh rate limit
    if (i < unitsData.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 100));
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

