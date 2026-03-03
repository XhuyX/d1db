/**
 * Equipment Collector - Scrape equipment from game wiki
 * Node.js version of EquipmentCollector.java
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://tonofura.wikiru.jp';
const EQUIPMENT_LIST_URL = BASE_URL + '/?%E8%A3%85%E5%82%99%E4%B8%80%E8%A6%A7';

const ASSETS_ROOT = path.join(__dirname, '../public/assets/equipment');
const CACHE_ROOT = path.join(__dirname, '../data/cache');

/**
 * Download HTML content from wiki
 */
async function downloadHtml(filePath) {
  console.log('Đang tải nội dung HTML từ:', EQUIPMENT_LIST_URL);
  
  try {
    // Delete old HTML file if exists to ensure fresh download
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('-> Đã xóa file HTML cũ');
    }
    
    // Enhanced headers to bypass bot protection
    const response = await axios.get(EQUIPMENT_LIST_URL, {
      timeout: 30000,
      responseType: 'text',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://tonofura.wikiru.jp/',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        'Cache-Control': 'max-age=0'
      },
      maxRedirects: 5,
      validateStatus: function (status) {
        return status >= 200 && status < 400; // Accept redirects
      }
    });
    
    // Ensure response.data is a string
    const htmlContent = typeof response.data === 'string' ? response.data : String(response.data);
    
    // Check if response is blocked by bot protection or waiting page
    const isBotProtection = htmlContent.includes('Imunify360') || 
                           htmlContent.includes('bot-protection') || 
                           htmlContent.includes('Access denied');
    
    const isWaitingPage = htmlContent.includes('リクエストが確認されるまでお待ちください') ||
                         htmlContent.includes('少々お待ちください') ||
                         htmlContent.includes('window.location.reload()') ||
                         (htmlContent.includes('spinner') && htmlContent.length < 5000);
    
    if (isBotProtection || isWaitingPage) {
      const errorMsg = ' Bị chặn bởi bot protection hoặc trang waiting. Thử lại trong vài phút\n' 
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    // Check if response is too small (likely an error page)
    if (htmlContent.length < 10000) {
      const errorMsg = ' Response quá nhỏ (' + htmlContent.length + ' ký tự), có thể không phải là trang web thực sự.\n' +
        'Nội dung nhận được: ' + htmlContent.substring(0, 200) + '...';
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    // Create directory if not exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(filePath, htmlContent, 'utf8');
    const stats = fs.statSync(filePath);
    console.log(`-> Đã lưu nội dung HTML vào: ${filePath}`);
    console.log(`-> Kích thước: ${(stats.size / 1024).toFixed(2)} KB, Thời gian: ${stats.mtime.toLocaleString('vi-VN')}`);
    
    // Warn if file is suspiciously small
    if (stats.size < 10000) {
      const errorMsg = ' File HTML quá nhỏ (' + stats.size + ' bytes), có thể không phải là trang web thực sự';
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    return htmlContent;
  } catch (error) {
    console.error('Lỗi khi tải HTML:', error.message);
    throw error;
  }
}

/**
 * Map attribute from Japanese to English
 */
function mapAttribute(jpAttribute) {
  const mainAttr = jpAttribute.split('（')[0];
  
  const attrMap = {
    '火': 'Fire',
    '水': 'Water',
    '風': 'Wind',
    '雷': 'Thunder',
    '光': 'Light',
    '闇': 'Dark'
  };
  
  return attrMap[mainAttr] || jpAttribute;
}

/**
 * Create safe filename
 */
function createSafeFileName(equipmentName) {
  return equipmentName
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_');
}

/**
 * Download image from URL
 */
async function downloadImage(imageUrl, savePath) {
  try {
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });
    
    fs.writeFileSync(savePath, response.data);
    return true;
  } catch (error) {
    console.error(`Lỗi tải ảnh ${imageUrl}:`, error.message);
    return false;
  }
}

/**
 * Parse equipment from HTML
 */
async function parseEquipment(htmlContent) {
  const $ = cheerio.load(htmlContent);
  const equipmentList = [];
  
  console.log('Đang phân tích HTML...');
  
  // Find SSR table (usually the first table with equipment data)
  const tables = $('table');
  console.log(`Tìm thấy ${tables.length} bảng trong HTML`);
  
  for (let tableIndex = 0; tableIndex < tables.length; tableIndex++) {
    const table = $(tables[tableIndex]);
    const rows = table.find('tr');
    
    // Check if this is equipment table
    const headerText = $(rows[0]).text();
    if (!headerText.includes('装備') && !headerText.includes('名前')) continue;
    
    console.log(`Đang xử lý bảng ${tableIndex + 1}: ${rows.length - 1} dòng dữ liệu`);
    
    for (let i = 1; i < rows.length; i++) { // Skip header
      const row = $(rows[i]);
      const cells = row.find('td');
      
      if (cells.length < 6) continue;
      
      try {
        // Extract name from first cell (may contain image + text)
        const nameText = $(cells[0]).text().trim();
        if (!nameText) continue;
        
        const equipment = {
          name: nameText,
          englishName: '', // Will be filled by translator
          imageLink: '',
          attribute: mapAttribute($(cells[1]).text().trim()),
          hp: parseInt($(cells[2]).text().trim().replace(/[^0-9]/g, '')) || 0,
          atk: parseInt($(cells[3]).text().trim().replace(/[^0-9]/g, '')) || 0,
          def: parseInt($(cells[4]).text().trim().replace(/[^0-9]/g, '')) || 0,
          abilityNotSameType: $(cells[5]).text().trim(),
          abilitySameType: $(cells[6])?.text().trim() || ''
        };
        
        // Get image link
        const imgElement = $(cells[0]).find('img').first();
        if (imgElement.length > 0) {
          let imgSrc = imgElement.attr('src') || imgElement.attr('abs:src') || '';
          if (imgSrc) {
            // Convert relative to absolute URL
            if (imgSrc.startsWith('//')) {
              imgSrc = 'https:' + imgSrc;
            } else if (imgSrc.startsWith('/')) {
              imgSrc = BASE_URL + imgSrc;
            } else if (!imgSrc.startsWith('http')) {
              imgSrc = BASE_URL + '/' + imgSrc;
            }
            
            // Download image
            const fileName = createSafeFileName(equipment.name) + '.png';
            equipment.imageLink = fileName;
            
            const savePath = path.join(ASSETS_ROOT, fileName);
            
            // Create directory if not exists
            const dir = path.dirname(savePath);
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true });
            }
            
            await downloadImage(imgSrc, savePath);
          }
        }
        
        equipmentList.push(equipment);
        
        if (equipmentList.length % 10 === 0) {
          console.log(`Đã xử lý ${equipmentList.length} trang bị...`);
        }
      } catch (error) {
        console.error('Lỗi xử lý dòng:', error.message);
      }
    }
  }
  
  console.log(`Tổng cộng: ${equipmentList.length} trang bị`);
  return equipmentList;
}

/**
 * Load existing equipment from JSON
 */
function loadExistingEquipment(fileName = 'equipments.json') {
  const filePath = path.join(CACHE_ROOT, fileName);
  
  if (!fs.existsSync(filePath)) {
    console.log(' Chưa có file equipments.json, sẽ tạo mới');
    return [];
  }
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(content);
    console.log(` Đã tải ${data.length} trang bị từ file hiện có`);
    return data;
  } catch (error) {
    console.warn(' Không thể đọc equipments.json:', error.message);
    return [];
  }
}

/**
 * Save equipment to JSON
 */
function saveEquipmentToJson(equipmentList, fileName = 'equipments.json') {
  const filePath = path.join(CACHE_ROOT, fileName);
  
  // Create directory if not exists
  if (!fs.existsSync(CACHE_ROOT)) {
    fs.mkdirSync(CACHE_ROOT, { recursive: true });
  }
  
  fs.writeFileSync(filePath, JSON.stringify(equipmentList, null, 2), 'utf8');
  console.log(`Đã lưu ${equipmentList.length} trang bị vào:`, filePath);
}

/**
 * Main function
 */
async function collectEquipment() {
  console.log('=== BẮT ĐẦU THU THẬP TRANG BỊ ===\n');
  
  try {
    // Step 1: Download HTML
    console.log('--- Bước 1: Tải HTML từ wiki ---');
    const htmlPath = path.join(CACHE_ROOT, 'equipment_list.html');
    const htmlContent = await downloadHtml(htmlPath);
    
    // Step 2: Parse equipment from HTML
    console.log('\n--- Bước 2: Trích xuất danh sách trang bị từ HTML ---');
    const scrapedEquipment = await parseEquipment(htmlContent);
    console.log(` Đã trích xuất ${scrapedEquipment.length} trang bị từ danh sách`);
    
    // Step 3: Load existing equipment
    console.log('\n--- Bước 3: Kiểm tra trang bị đã tồn tại ---');
    const existingEquipment = loadExistingEquipment('equipments.json');
    const existingNames = new Set(existingEquipment.map(e => e.name));
    
    // Step 4: Separate new and existing equipment
    const newEquipment = [];
    const skippedEquipment = [];
    
    for (const equipment of scrapedEquipment) {
      if (existingNames.has(equipment.name)) {
        skippedEquipment.push(equipment.name);
        console.log(`  Trang bị đã tồn tại: ${equipment.name} - Bỏ qua`);
      } else {
        newEquipment.push(equipment);
        console.log(` Phát hiện trang bị mới: ${equipment.name}`);
      }
    }
    
    console.log(`\n--- Bước 4: Tổng hợp dữ liệu ---`);
    console.log(` Tổng kết: ${newEquipment.length} trang bị mới, ${skippedEquipment.length} trang bị đã tồn tại`);
    
    // Step 5: Merge and save
    const allEquipment = [...existingEquipment];
    let savedCount = 0;
    
    for (let i = 0; i < newEquipment.length; i++) {
      const equipment = newEquipment[i];
      allEquipment.push(equipment);
      savedCount++;
      
      // Save periodically (every 5 equipment)
      if (savedCount % 5 === 0) {
        saveEquipmentToJson(allEquipment, 'equipments.json');
        console.log(`    Đã lưu tiến trình (${allEquipment.length} trang bị)`);
      }
    }
    
    // Step 6: Final save
    saveEquipmentToJson(allEquipment, 'equipments.json');
    
    console.log('\n=== HOÀN THÀNH! ===');
    console.log(` Tổng cộng: ${allEquipment.length} trang bị`);
    console.log(` Trang bị mới: ${newEquipment.length}`);
    console.log(`  Trang bị đã tồn tại (bỏ qua): ${skippedEquipment.length}`);
    console.log(` File JSON: ${path.join(CACHE_ROOT, 'equipments.json')}`);
    console.log(`  Hình ảnh: ${ASSETS_ROOT}/`);
    
    // Copy equipments.json to output_equipments.json để translator và upload script sử dụng
    const equipmentsJsonPath = path.join(CACHE_ROOT, 'equipments.json');
    const outputEquipmentsJsonPath = path.join(CACHE_ROOT, 'output_equipments.json');
    if (fs.existsSync(equipmentsJsonPath)) {
      fs.copyFileSync(equipmentsJsonPath, outputEquipmentsJsonPath);
      console.log(`\n Đã copy equipments.json sang output_equipments.json để sử dụng cho các bước tiếp theo`);
    }
    
    // Tự động chạy các bước tiếp theo
    console.log('\n=== BẮT ĐẦU CÁC BƯỚC TỰ ĐỘNG ===');
    
    // Kiểm tra file equipments.json trước khi dịch
    var equipmentsJsonPath = path.join(CACHE_ROOT, 'equipments.json');
    if (!fs.existsSync(equipmentsJsonPath)) {
      console.error(`✗ Không tìm thấy file ${equipmentsJsonPath}`);
      console.error('  Không thể chạy các bước tự động vì thiếu dữ liệu');
      return {
        total: allEquipment.length,
        new: newEquipment.length,
        existing: skippedEquipment.length,
        newEquipmentNames: newEquipment.map(e => e.name),
        existingEquipmentNames: skippedEquipment
      };
    }
    
    try {
      // Bước 1: Translator
      console.log('\n--- Bước 1: Dịch dữ liệu ---');
      console.log(`  Kiểm tra file input: ${equipmentsJsonPath}`);
      console.log(`  File tồn tại: ${fs.existsSync(equipmentsJsonPath)}`);
      try {
        const translator = require('./translator');
        console.log('  Đã load translator module');
        const result = await translator.translateEquipment();
        console.log('✓ Hoàn thành dịch dữ liệu');
        if (result) {
          console.log(`  Kết quả: ${result.total} trang bị, ${result.new} mới, ${result.existing} đã có`);
        }
      } catch (error) {
        console.error('✗ Lỗi khi dịch dữ liệu:', error.message);
        console.error('  Chi tiết:', error.stack);
        // Tiếp tục với các bước tiếp theo dù có lỗi
      }
      
      // Bước 2: Upload to Cloudinary
      console.log('\n--- Bước 2: Upload ảnh lên Cloudinary ---');
      try {
        const uploadScript = require('../scripts/upload-equipment-to-cloudinary');
        await uploadScript.main();
        console.log('✓ Hoàn thành upload ảnh lên Cloudinary');
      } catch (error) {
        console.error('✗ Lỗi khi upload ảnh lên Cloudinary:', error.message);
        console.error('  Chi tiết:', error.stack);
        // Tiếp tục với các bước tiếp theo dù có lỗi
      }
      
      // Bước 3: Import to MongoDB
      console.log('\n--- Bước 3: Import dữ liệu vào MongoDB ---');
      try {
        const importScript = require('../scripts/import-data-to-mongodb');
        await importScript.runImport();
        console.log('✓ Hoàn thành import dữ liệu vào MongoDB');
      } catch (error) {
        console.error('✗ Lỗi khi import dữ liệu vào MongoDB:', error.message);
        console.error('  Chi tiết:', error.stack);
        // Không throw error để không làm dừng toàn bộ process
      }
      
      console.log('\n=== HOÀN TẤT TẤT CẢ CÁC BƯỚC ===');
    } catch (error) {
      console.error('\n✗ Lỗi không mong muốn trong các bước tự động:', error.message);
      console.error('  Chi tiết:', error.stack);
      // Không throw error để không làm dừng toàn bộ process
    }
    
    return {
      total: allEquipment.length,
      new: newEquipment.length,
      existing: skippedEquipment.length,
      newEquipmentNames: newEquipment.map(e => e.name),
      existingEquipmentNames: skippedEquipment
    };
  } catch (error) {
    console.error(' Lỗi:', error.message);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  collectEquipment()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = {
  collectEquipment,
  downloadHtml,
  parseEquipment,
  loadExistingEquipment,
  saveEquipmentToJson
};

