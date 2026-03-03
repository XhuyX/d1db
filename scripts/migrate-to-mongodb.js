const fs = require('fs');
const path = require('path');
const { connectMongoDB, disconnectMongoDB } = require('../config/mongoose');
const Unit = require('../models/mongoose/UnitSchema');
const Equipment = require('../models/mongoose/EquipmentSchema');
// const User = require('../models/mongoose/UserSchema'); // Commented: Users are managed through registration system
const CONSTANTS = require('../config/constants');

/**
 * Script migration: Chuyển dữ liệu từ file JSON sang MongoDB
 * 
 * Cách sử dụng:
 *   npm run migrate
 * 
 * Hoặc:
 *   node scripts/migrate-to-mongodb.js
 */

/**
 * Đọc dữ liệu từ file JSON
 * @param {string} filePath - Đường dẫn đến file JSON
 * @returns {Array} Mảng dữ liệu
 */
function readJSONFile(filePath) {
  try {
    const fullPath = path.join(__dirname, '..', filePath);
    if (!fs.existsSync(fullPath)) {
      console.warn(`File không tồn tại: ${fullPath}`);
      return [];
    }
    const data = fs.readFileSync(fullPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Lỗi khi đọc file ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Migrate Units từ JSON sang MongoDB
 * @returns {Promise<Object>} Kết quả migration
 */
async function migrateUnits() {
  console.log('\n=== Bắt đầu migrate Units ===');
  
  const units = readJSONFile(CONSTANTS.PATHS.UNITS_JSON);
  
  if (units.length === 0) {
    console.log('Không có dữ liệu units để migrate');
    return { success: false, count: 0 };
  }

  try {
    // Xóa dữ liệu cũ
    const deleteResult = await Unit.deleteMany({});
    console.log(`Đã xóa ${deleteResult.deletedCount} units cũ`);

    // Chèn dữ liệu mới
    const result = await Unit.insertMany(units, { ordered: false });
    console.log(`Đã migrate ${result.length} units thành công`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('Lỗi: Có dữ liệu trùng lặp (duplicate key)');
    } else {
      console.error('Lỗi khi migrate units:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}

/**
 * Migrate Equipment từ JSON sang MongoDB
 * @returns {Promise<Object>} Kết quả migration
 */
async function migrateEquipment() {
  console.log('\n=== Bắt đầu migrate Equipment ===');
  
  const equipments = readJSONFile(CONSTANTS.PATHS.EQUIPMENT_JSON);
  
  if (equipments.length === 0) {
    console.log('Không có dữ liệu equipment để migrate');
    return { success: false, count: 0 };
  }

  try {
    // Xóa dữ liệu cũ
    const deleteResult = await Equipment.deleteMany({});
    console.log(`Đã xóa ${deleteResult.deletedCount} equipment cũ`);

    // Chèn dữ liệu mới
    const result = await Equipment.insertMany(equipments, { ordered: false });
    console.log(`Đã migrate ${result.length} equipment thành công`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('Lỗi: Có dữ liệu trùng lặp (duplicate key)');
    } else {
      console.error('Lỗi khi migrate equipment:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}

/**
 * Migrate Users từ JSON sang MongoDB
 * COMMENTED: Users are now managed through registration system with bcrypt password hashing
 * Users should not be migrated from JSON file as passwords need to be hashed properly
 * @returns {Promise<Object>} Kết quả migration
 */
/*
async function migrateUsers() {
  console.log('\n=== Bắt đầu migrate Users ===');
  
  const users = readJSONFile(CONSTANTS.PATHS.USERS_JSON);
  
  if (users.length === 0) {
    console.log('Không có dữ liệu users để migrate');
    return { success: false, count: 0 };
  }

  try {
    // Xóa dữ liệu cũ
    const deleteResult = await User.deleteMany({});
    console.log(`Đã xóa ${deleteResult.deletedCount} users cũ`);

    // Chèn dữ liệu mới
    const result = await User.insertMany(users, { ordered: false });
    console.log(`Đã migrate ${result.length} users thành công`);
    
    return { success: true, count: result.length };
  } catch (error) {
    if (error.code === 11000) {
      console.error('Lỗi: Có dữ liệu trùng lặp (duplicate key)');
    } else {
      console.error('Lỗi khi migrate users:', error.message);
    }
    return { success: false, count: 0, error: error.message };
  }
}
*/

/**
 * Hàm chính để chạy migration
 */
async function runMigration() {
  console.log('========================================');
  console.log('  MIGRATION: JSON -> MongoDB (Mongoose)');
  console.log('========================================\n');

  try {
    // Kết nối MongoDB
    await connectMongoDB();

    // Migrate từng collection
    const unitsResult = await migrateUnits();
    const equipmentResult = await migrateEquipment();
    // const usersResult = await migrateUsers(); // Commented: Users are managed through registration system

    // Tổng kết
    console.log('\n========================================');
    console.log('  KẾT QUẢ MIGRATION');
    console.log('========================================');
    console.log(`Units:      ${unitsResult.success ? 'Thành công' : 'Thất bại'} - ${unitsResult.count} bản ghi`);
    console.log(`Equipment:  ${equipmentResult.success ? 'Thành công' : 'Thất bại'} - ${equipmentResult.count} bản ghi`);
    // console.log(`Users:      ${usersResult.success ? 'Thành công' : 'Thất bại'} - ${usersResult.count} bản ghi`); // Commented: Users are managed through registration system
    console.log('========================================\n');

    // Kiểm tra tổng thể
    const allSuccess = unitsResult.success && equipmentResult.success; // Removed usersResult check
    
    if (allSuccess) {
      console.log('Migration hoàn tất thành công!');
    } else {
      console.log('Migration hoàn tất với một số lỗi. Vui lòng kiểm tra log ở trên.');
    }

  } catch (error) {
    console.error('\nLỗi nghiêm trọng khi chạy migration:', error);
    process.exit(1);
  } finally {
    // Ngắt kết nối
    await disconnectMongoDB();
    process.exit(0);
  }
}

// Chạy migration nếu file được gọi trực tiếp
if (require.main === module) {
  runMigration();
}

module.exports = {
  migrateUnits,
  migrateEquipment,
  // migrateUsers, // Commented: Users are managed through registration system
  runMigration
};













