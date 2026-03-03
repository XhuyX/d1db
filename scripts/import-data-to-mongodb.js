/**
 * Script import dữ liệu từ thư mục data vào MongoDB
 * Script này sẽ THAY THẾ toàn bộ dữ liệu hiện có trên MongoDB bằng dữ liệu từ thư mục data
 * 
 * Cách sử dụng:
 *   node scripts/import-data-to-mongodb.js
 * 
 * Hoặc:
 *   npm run import-data
 */

const fs = require('fs');
const path = require('path');
const { connectMongoDB, disconnectMongoDB } = require('../config/mongoose');
const Unit = require('../models/mongoose/UnitSchema');
const Equipment = require('../models/mongoose/EquipmentSchema');
// const User = require('../models/mongoose/UserSchema'); // Commented: Users are now managed through registration system

// Đường dẫn đến thư mục data
const DATA_DIR = path.join(__dirname, '..', 'data');
const UNITS_FILE = path.join(DATA_DIR, 'cache', 'output.json');
const EQUIPMENT_FILE = path.join(DATA_DIR, 'cache', 'output_equipments.json');
// const USERS_FILE = path.join(DATA_DIR, 'users.json'); // Commented: Users are now managed through registration system, not imported from JSON

/**
 * Đọc dữ liệu từ file JSON
 * @param {string} filePath - Đường dẫn đến file JSON
 * @returns {Array} Mảng dữ liệu
 */
function readJSONFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.warn(`[CẢNH BÁO] File không tồn tại: ${filePath}`);
      return [];
    }
    console.log(`[ĐỌC FILE] Đang đọc file: ${path.basename(filePath)}`);
    const data = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(data);
    console.log(`   [THÀNH CÔNG] Đã đọc ${Array.isArray(parsed) ? parsed.length : 'N/A'} bản ghi`);
    return parsed;
  } catch (error) {
    console.error(`[LỖI] Lỗi khi đọc file ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Import Units từ JSON vào MongoDB
 * @returns {Promise<Object>} Kết quả import
 */
async function importUnits() {
  console.log('\n=== BẮT ĐẦU IMPORT UNITS (NHÂN VẬT) ===');
  
  const units = readJSONFile(UNITS_FILE);
  
  if (!Array.isArray(units) || units.length === 0) {
    console.log('[CẢNH BÁO] Không có dữ liệu units để import');
    return { success: false, count: 0, message: 'Không có dữ liệu' };
  }

  try {
    console.log(`\n[XÓA DỮ LIỆU] Đang xóa dữ liệu units cũ trong MongoDB...`);
    const deleteResult = await Unit.deleteMany({});
    console.log(`   [THÀNH CÔNG] Đã xóa ${deleteResult.deletedCount} units cũ`);

    console.log(`\n[IMPORT] Đang import ${units.length} units mới vào MongoDB...`);
    const result = await Unit.insertMany(units, { ordered: false });
    console.log(`   [THÀNH CÔNG] Đã import thành công ${result.length} units`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('[LỖI] Lỗi: Có dữ liệu trùng lặp (duplicate key)');
      console.error('   Chi tiết:', error.message);
    } else {
      console.error('[LỖI] Lỗi khi import units:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}

/**
 * Import Equipment từ JSON vào MongoDB
 * @returns {Promise<Object>} Kết quả import
 */
async function importEquipment() {
  console.log('\n=== BẮT ĐẦU IMPORT EQUIPMENT (TRANG BỊ) ===');
  
  const equipments = readJSONFile(EQUIPMENT_FILE);
  
  if (!Array.isArray(equipments) || equipments.length === 0) {
    console.log('[CẢNH BÁO] Không có dữ liệu equipment để import');
    return { success: false, count: 0, message: 'Không có dữ liệu' };
  }

  try {
    console.log(`\n[XÓA DỮ LIỆU] Đang xóa dữ liệu equipment cũ trong MongoDB...`);
    const deleteResult = await Equipment.deleteMany({});
    console.log(`   [THÀNH CÔNG] Đã xóa ${deleteResult.deletedCount} equipment cũ`);

    console.log(`\n[IMPORT] Đang import ${equipments.length} equipment mới vào MongoDB...`);
    const result = await Equipment.insertMany(equipments, { ordered: false });
    console.log(`   [THÀNH CÔNG] Đã import thành công ${result.length} equipment`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('[LỖI] Lỗi: Có dữ liệu trùng lặp (duplicate key)');
      console.error('   Chi tiết:', error.message);
    } else {
      console.error('[LỖI] Lỗi khi import equipment:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}

/**
 * Import Users từ JSON vào MongoDB
 * COMMENTED: Users are now managed through registration system with bcrypt password hashing
 * Users should not be imported from JSON file as passwords need to be hashed properly
 * @returns {Promise<Object>} Kết quả import
 */
/*
async function importUsers() {
  console.log('\n=== BẮT ĐẦU IMPORT USERS (NGƯỜI DÙNG) ===');
  
  const users = readJSONFile(USERS_FILE);
  
  if (!Array.isArray(users) || users.length === 0) {
    console.log('[CẢNH BÁO] Không có dữ liệu users để import');
    return { success: false, count: 0, message: 'Không có dữ liệu' };
  }

  try {
    console.log(`\n[XÓA DỮ LIỆU] Đang xóa dữ liệu users cũ trong MongoDB...`);
    const deleteResult = await User.deleteMany({});
    console.log(`   [THÀNH CÔNG] Đã xóa ${deleteResult.deletedCount} users cũ`);

    console.log(`\n[IMPORT] Đang import ${users.length} users mới vào MongoDB...`);
    const result = await User.insertMany(users, { ordered: false });
    console.log(`   [THÀNH CÔNG] Đã import thành công ${result.length} users`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('[LỖI] Lỗi: Có dữ liệu trùng lặp (duplicate key)');
      console.error('   Chi tiết:', error.message);
    } else {
      console.error('[LỖI] Lỗi khi import users:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}
*/

/**
 * Hàm chính để chạy import
 */
async function runImport() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  IMPORT DỮ LIỆU TỪ THƯ MỤC DATA VÀO MONGODB');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`\n[THƯ MỤC] Thư mục data: ${DATA_DIR}`);
  console.log(`   - Units: ${path.relative(process.cwd(), UNITS_FILE)}`);
  console.log(`   - Equipment: ${path.relative(process.cwd(), EQUIPMENT_FILE)}`);
  // console.log(`   - Users: ${path.relative(process.cwd(), USERS_FILE)}`); // Commented: Users are managed through registration system
  console.log('\n[CẢNH BÁO] CẢNH BÁO: Script này sẽ THAY THẾ toàn bộ dữ liệu hiện có trên MongoDB!');
  console.log('   Dữ liệu cũ sẽ bị XÓA và thay thế bằng dữ liệu từ thư mục data.');
  console.log('   LƯU Ý: Users không được import từ JSON (quản lý qua hệ thống đăng ký).\n');

  try {
    // Kết nối MongoDB
    console.log('[KẾT NỐI] Đang kết nối MongoDB...');
    await connectMongoDB();
    console.log('   [THÀNH CÔNG] Đã kết nối MongoDB thành công\n');

    // Import từng collection
    const unitsResult = await importUnits();
    const equipmentResult = await importEquipment();
    // const usersResult = await importUsers(); // Commented: Users are managed through registration system

    // Tổng kết
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('  KẾT QUẢ IMPORT');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`Units:      ${unitsResult.success ? '[THÀNH CÔNG]' : '[THẤT BẠI]'} - ${unitsResult.count} bản ghi`);
    console.log(`Equipment:  ${equipmentResult.success ? '[THÀNH CÔNG]' : '[THẤT BẠI]'} - ${equipmentResult.count} bản ghi`);
    // console.log(`Users:      ${usersResult.success ? '[THÀNH CÔNG]' : '[THẤT BẠI]'} - ${usersResult.count} bản ghi`); // Commented: Users are managed through registration system
    console.log('═══════════════════════════════════════════════════════\n');

    // Kiểm tra tổng thể
    const allSuccess = unitsResult.success && equipmentResult.success; // Removed usersResult check
    
    if (allSuccess) {
      console.log('[HOÀN TẤT] Import hoàn tất thành công!');
      console.log('   Dữ liệu từ thư mục data đã được thay thế vào MongoDB.');
    } else {
      console.log('[CẢNH BÁO] Import hoàn tất với một số lỗi. Vui lòng kiểm tra log ở trên.');
    }

  } catch (error) {
    console.error('\n[LỖI NGHIÊM TRỌNG] Lỗi nghiêm trọng khi chạy import:', error);
    if (require.main === module) {
      process.exit(1);
    } else {
      throw error;
    }
  } finally {
    // Ngắt kết nối
    console.log('\n[NGẮT KẾT NỐI] Đang ngắt kết nối MongoDB...');
    await disconnectMongoDB();
    console.log('   [THÀNH CÔNG] Đã ngắt kết nối\n');
    if (require.main === module) {
      process.exit(0);
    }
  }
}

// Chạy import nếu file được gọi trực tiếp
if (require.main === module) {
  runImport();
}

module.exports = {
  importUnits,
  importEquipment,
  // importUsers, // Commented: Users are managed through registration system
  runImport
};