/**
 * Script để fix các imgLink/imageLink có prefix /assets/sr/ hoặc /assets/ssr/ trước URL Cloudinary
 * Chạy script này để xóa prefix /assets/sr/ hoặc /assets/ssr/ khỏi các URL Cloudinary trong MongoDB
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Unit = require('../models/mongoose/UnitSchema');
const Equipment = require('../models/mongoose/EquipmentSchema');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/deep-one-db';

/**
 * Fix imgLink trong Units collection
 */
async function fixUnitsImgLink() {
  console.log('Đang kiểm tra và sửa imgLink trong Units collection...');
  
  const units = await Unit.find({});
  let fixedCount = 0;
  
  for (const unit of units) {
    if (unit.imgLink) {
      let newImgLink = unit.imgLink;
      let changed = false;
      
      // Xóa prefix /assets/sr/ hoặc /assets/ssr/ nếu có trước URL Cloudinary
      if (newImgLink.includes('/assets/sr/https://') || newImgLink.includes('/assets/sr/http://')) {
        newImgLink = newImgLink.replace('/assets/sr/', '');
        changed = true;
      }
      if (newImgLink.includes('/assets/ssr/https://') || newImgLink.includes('/assets/ssr/http://')) {
        newImgLink = newImgLink.replace('/assets/ssr/', '');
        changed = true;
      }
      
      if (changed) {
        unit.imgLink = newImgLink;
        await unit.save();
        fixedCount++;
        console.log(`  Đã sửa unit: ${unit.name}`);
        console.log(`    Từ: ${unit.imgLink}`);
        console.log(`    Thành: ${newImgLink}`);
      }
    }
  }
  
  console.log(`\nĐã sửa ${fixedCount} units trong Units collection.`);
  return fixedCount;
}

/**
 * Fix imageLink trong Equipments collection
 */
async function fixEquipmentsImageLink() {
  console.log('\nĐang kiểm tra và sửa imageLink trong Equipments collection...');
  
  const equipments = await Equipment.find({});
  let fixedCount = 0;
  
  for (const equipment of equipments) {
    if (equipment.imageLink) {
      let newImageLink = equipment.imageLink;
      let changed = false;
      
      // Xóa prefix /assets/equipment/ssr/ nếu có trước URL Cloudinary
      if (newImageLink.includes('/assets/equipment/ssr/https://') || newImageLink.includes('/assets/equipment/ssr/http://')) {
        newImageLink = newImageLink.replace('/assets/equipment/ssr/', '');
        changed = true;
      }
      if (newImageLink.includes('/assets/equipment/sr/https://') || newImageLink.includes('/assets/equipment/sr/http://')) {
        newImageLink = newImageLink.replace('/assets/equipment/sr/', '');
        changed = true;
      }
      
      if (changed) {
        equipment.imageLink = newImageLink;
        await equipment.save();
        fixedCount++;
        console.log(`  Đã sửa equipment: ${equipment.name}`);
        console.log(`    Từ: ${equipment.imageLink}`);
        console.log(`    Thành: ${newImageLink}`);
      }
    }
  }
  
  console.log(`\nĐã sửa ${fixedCount} equipments trong Equipments collection.`);
  return fixedCount;
}

/**
 * Main function
 */
async function main() {
  try {
    console.log('Kết nối MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Đã kết nối MongoDB thành công.\n');
    
    const unitsFixed = await fixUnitsImgLink();
    const equipmentsFixed = await fixEquipmentsImageLink();
    
    console.log(`\n=== TỔNG KẾT ===`);
    console.log(`Đã sửa ${unitsFixed} units`);
    console.log(`Đã sửa ${equipmentsFixed} equipments`);
    console.log(`Tổng cộng: ${unitsFixed + equipmentsFixed} records đã được sửa.`);
    
  } catch (error) {
    console.error('Lỗi:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nĐã ngắt kết nối MongoDB.');
  }
}

// Chạy script
if (require.main === module) {
  main();
}

module.exports = { fixUnitsImgLink, fixEquipmentsImageLink };









