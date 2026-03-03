/**
 * Script để upload ảnh equipment lên Cloudinary và cập nhật imageLink trong output_equipments.json
 * - Kiểm tra xem ảnh đã tồn tại trên Cloudinary chưa để tránh upload lại
 * - Upload ảnh nếu chưa có
 * - Cập nhật imageLink trong output_equipments.json với URL Cloudinary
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

const EQUIPMENT_JSON_PATH = path.join(__dirname, '../data/cache/output_equipments.json');
const ASSETS_ROOT = path.join(__dirname, '../public/assets/equipment/ssr');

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
    // Kiểm tra cả error.http_code và error.error.http_code
    const httpCode = error.http_code || (error.error && error.error.http_code);
    if (httpCode === 404) {
      return false;
    }
    // Log lỗi chi tiết để debug (chỉ log nếu không phải 404)
    const errorDetails = {
      message: error.message || (error.error && error.error.message),
      http_code: httpCode,
      name: error.name,
      error: error.error
    };
    console.error(`Lỗi khi kiểm tra ảnh ${publicId}:`, JSON.stringify(errorDetails, null, 2));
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
    // Kiểm tra file có tồn tại không
    if (!fs.existsSync(imagePath)) {
      throw new Error(`File không tồn tại: ${imagePath}`);
    }
    
    const result = await cloudinary.uploader.upload(imagePath, {
      public_id: publicId,
      folder: 'deep-one/equipment', // Tổ chức ảnh trong folder
      overwrite: false, // Không ghi đè nếu đã tồn tại
      resource_type: 'image'
    });
    return result.secure_url;
  } catch (error) {
    const errorMsg = error.message || error.toString() || JSON.stringify(error);
    console.error(`Lỗi khi upload ảnh ${imagePath}:`, errorMsg);
    if (error.http_code) {
      console.error(`  HTTP Code: ${error.http_code}`);
    }
    throw error;
  }
}

/**
 * Tạo public ID từ tên file (loại bỏ extension)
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
 * Xử lý upload và cập nhật cho một equipment
 * @param {Object} equipment - Equipment object từ JSON
 * @param {number} index - Index của equipment trong array
 * @returns {Promise<Object>} - Equipment đã được cập nhật
 */
async function processEquipment(equipment, index) {
  // Bỏ qua nếu imageLink đã là URL Cloudinary
  if (equipment.imageLink && equipment.imageLink.startsWith('http')) {
    console.log(`[${index + 1}] ${equipment.name}: Đã có URL Cloudinary, bỏ qua`);
    return equipment;
  }

  // Bỏ qua nếu không có imageLink
  if (!equipment.imageLink || equipment.imageLink.trim() === '') {
    console.log(`[${index + 1}] ${equipment.name}: Không có imageLink, bỏ qua`);
    return equipment;
  }

  const fileName = equipment.imageLink;
  const localImagePath = path.join(ASSETS_ROOT, fileName);

  // Kiểm tra file local có tồn tại không
  if (!fs.existsSync(localImagePath)) {
    console.log(`[${index + 1}] ${equipment.name}: File local không tồn tại: ${localImagePath}`);
    return equipment;
  }

  // Tạo public ID
  const publicId = `deep-one/equipment/${createPublicId(fileName)}`;

  try {
    // Kiểm tra xem ảnh đã tồn tại trên Cloudinary chưa
    const exists = await checkImageExists(publicId);
    
    let cloudinaryUrl;
    if (exists) {
      // Nếu đã tồn tại, lấy URL từ Cloudinary
      const resource = await cloudinary.api.resource(publicId);
      cloudinaryUrl = resource.secure_url;
      console.log(`[${index + 1}] ${equipment.name}: Ảnh đã tồn tại trên Cloudinary`);
    } else {
      // Nếu chưa tồn tại, upload lên
      cloudinaryUrl = await uploadImage(localImagePath, publicId);
      console.log(`[${index + 1}] ${equipment.name}: Đã upload lên Cloudinary`);
    }

    // Cập nhật imageLink với URL Cloudinary
    return {
      ...equipment,
      imageLink: cloudinaryUrl
    };
  } catch (error) {
    // Log lỗi chi tiết
    const errorDetails = {
      message: error.message,
      http_code: error.http_code,
      name: error.name,
      error: error.error
    };
    console.error(`[${index + 1}] ${equipment.name}: Lỗi khi xử lý:`, JSON.stringify(errorDetails, null, 2));
    return equipment; // Trả về equipment gốc nếu có lỗi
  }
}

/**
 * Hàm chính
 */
async function main() {
  console.log('=== Bắt đầu upload ảnh equipment lên Cloudinary ===\n');

  // Kiểm tra cấu hình Cloudinary
  if (!process.env.CLOUDINARY_CLOUD_NAME || 
      !process.env.CLOUDINARY_API_KEY || 
      !process.env.CLOUDINARY_API_SECRET) {
    console.error('Lỗi: Chưa cấu hình Cloudinary!');
    console.error('Vui lòng thêm vào file .env:');
    console.error('CLOUDINARY_CLOUD_NAME=your_cloud_name');
    console.error('CLOUDINARY_API_KEY=your_api_key');
    console.error('CLOUDINARY_API_SECRET=your_api_secret');
    process.exit(1);
  }

  // Kiểm tra thư mục assets
  if (!fs.existsSync(ASSETS_ROOT)) {
    console.error(`Lỗi: Không tìm thấy thư mục ${ASSETS_ROOT}`);
    process.exit(1);
  }
  console.log(`Thư mục ảnh: ${ASSETS_ROOT}\n`);

  // Test kết nối Cloudinary
  try {
    console.log('Đang kiểm tra kết nối Cloudinary...');
    const pingResult = await cloudinary.api.ping();
    if (pingResult && pingResult.status === 'ok') {
      console.log('✓ Kết nối Cloudinary thành công\n');
    } else {
      throw new Error('Kết nối Cloudinary không thành công');
    }
  } catch (error) {
    // Log lỗi chi tiết
    const httpCode = error.http_code || (error.error && error.error.http_code);
    const errorMessage = error.message || (error.error && error.error.message) || 'Unknown error';
    
    // Kiểm tra nếu là rate limit
    if (httpCode === 420 || errorMessage.includes('Rate Limit')) {
      console.error('✗ Lỗi: Đã đạt giới hạn API của Cloudinary (Rate Limit Exceeded)');
      console.error(`  ${errorMessage}`);
      console.error('\nGiải pháp:');
      console.error('  - Đợi một lúc rồi thử lại (thường là 1 giờ)');
      console.error('  - Hoặc nâng cấp gói Cloudinary để có giới hạn cao hơn');
      console.error('  - Hoặc giảm số lượng request bằng cách tăng delay giữa các upload');
    } else {
      const errorDetails = {
        message: errorMessage,
        http_code: httpCode,
        name: error.name,
        error: error.error
      };
      console.error('✗ Lỗi kết nối Cloudinary:');
      console.error(JSON.stringify(errorDetails, null, 2));
      console.error('\nVui lòng kiểm tra lại cấu hình trong file .env:');
      console.error('  - CLOUDINARY_CLOUD_NAME');
      console.error('  - CLOUDINARY_API_KEY');
      console.error('  - CLOUDINARY_API_SECRET');
      console.error('\nLưu ý: Đảm bảo các giá trị trong .env không có dấu ngoặc kép hoặc khoảng trắng thừa');
    }
    process.exit(1);
  }

  // Đọc output_equipments.json
  if (!fs.existsSync(EQUIPMENT_JSON_PATH)) {
    console.error(`Lỗi: Không tìm thấy file ${EQUIPMENT_JSON_PATH}`);
    process.exit(1);
  }

  const equipmentData = JSON.parse(fs.readFileSync(EQUIPMENT_JSON_PATH, 'utf8'));
  console.log(`Tìm thấy ${equipmentData.length} equipment\n`);

  // Xử lý từng equipment
  const updatedEquipment = [];
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;
  const SAVE_INTERVAL = 50; // Lưu JSON mỗi 50 equipment để tránh mất dữ liệu khi bị gián đoạn

  for (let i = 0; i < equipmentData.length; i++) {
    const equipment = equipmentData[i];
    const originalImageLink = equipment.imageLink;
    
    const updated = await processEquipment(equipment, i);
    updatedEquipment.push(updated);

    // Đếm kết quả
    if (updated.imageLink !== originalImageLink) {
      successCount++;
    } else if (originalImageLink && originalImageLink.startsWith('http')) {
      skipCount++;
    } else {
      errorCount++;
    }

    // Lưu JSON theo batch để tránh mất dữ liệu khi bị gián đoạn
    if ((i + 1) % SAVE_INTERVAL === 0 || i === equipmentData.length - 1) {
      fs.writeFileSync(EQUIPMENT_JSON_PATH, JSON.stringify(updatedEquipment, null, 2), 'utf8');
      console.log(`[Lưu tiến độ] Đã lưu ${i + 1}/${equipmentData.length} equipment vào file JSON\n`);
    }

    // Delay nhỏ để tránh rate limit
    if (i < equipmentData.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  console.log('\n=== Hoàn thành ===');
  console.log(`Tổng số equipment: ${equipmentData.length}`);
  console.log(`Upload thành công: ${successCount}`);
  console.log(`Đã có sẵn (bỏ qua): ${skipCount}`);
  console.log(`Lỗi/Bỏ qua: ${errorCount}`);
  console.log(`\nĐã cập nhật file: ${EQUIPMENT_JSON_PATH}`);
}

// Chạy script
if (require.main === module) {
  main().catch(error => {
    console.error('Lỗi không mong muốn:', error);
    process.exit(1);
  });
}

module.exports = { main };

