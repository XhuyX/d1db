/**
 * Unit Collector - Scrape characters from game wiki
 * Node.js version of UnitCollector.java
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://tonofura.wikiru.jp';
const UNIT_LIST_URL = BASE_URL + '/?%E3%82%AD%E3%83%A3%E3%83%A9%E3%82%AF%E3%82%BF%E3%83%BC%E4%B8%80%E8%A6%A7';

const ASSETS_ROOT = path.join(__dirname, '../public/assets');
const CACHE_ROOT = path.join(__dirname, '../data/cache');

/**
 * Download HTML content from wiki
 */
async function downloadHtml(filePath) {
  console.log('Đang tải nội dung HTML từ:', UNIT_LIST_URL);
  
  try {
    // Delete old HTML file if exists to ensure fresh download
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('-> Đã xóa file HTML cũ');
    }
    
    // Enhanced headers to bypass bot protection
    const response = await axios.get(UNIT_LIST_URL, {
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
      const errorMsg = ' Bị chặn bởi bot protection hoặc trang waiting. Vui lòng:\n' +
        '1. Thử lại sau vài phút\n' +
        '2. Hoặc whitelist IP của server trong Imunify360\n' +
        '3. Hoặc sử dụng proxy/VPN khác';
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
 * Create safe filename from unit name
 * Same as Java: replaceAll("[\\\\/:*?\"<>|]", "_") + ".png"
 */
function createSafeFileName(unitName) {
  return unitName
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_') + '.png';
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
 * Parse units from HTML
 * Using the same selectors as Java version
 */
async function parseUnits(htmlContent) {
  const $ = cheerio.load(htmlContent);
  const units = [];
  
  console.log('Đang phân tích HTML...');
  
  // Process SSR table - same selector as Java: h3#content_1_2 + div.ie5 > table > tbody > tr
  console.log('Bắt đầu trích xuất danh sách SSR...');
  const ssrRows = $('h3#content_1_2 + div.ie5 > table > tbody > tr');
  console.log(`Tìm thấy ${ssrRows.length} hàng SSR`);
  await processBaseTableRows($, ssrRows, true, units);
  
  // Process SR table - same selector as Java: h3#content_1_3 + div.ie5 > table > tbody > tr
  console.log('Bắt đầu trích xuất danh sách SR...');
  const srRows = $('h3#content_1_3 + div.ie5 > table > tbody > tr');
  console.log(`Tìm thấy ${srRows.length} hàng SR`);
  await processBaseTableRows($, srRows, false, units);
  
  // Debug: Try alternative selectors if no rows found
  if (units.length === 0) {
    console.log(' Không tìm thấy nhân vật với selector mặc định, thử selector khác...');
    
    // Try without tbody
    const ssrRowsAlt = $('h3#content_1_2 + div.ie5 > table > tr');
    const srRowsAlt = $('h3#content_1_3 + div.ie5 > table > tr');
    console.log(`SSR (alt): ${ssrRowsAlt.length} hàng, SR (alt): ${srRowsAlt.length} hàng`);
    
    if (ssrRowsAlt.length > 0 || srRowsAlt.length > 0) {
      await processBaseTableRows($, ssrRowsAlt, true, units);
      await processBaseTableRows($, srRowsAlt, false, units);
    }
    
    // Try even simpler selector
    if (units.length === 0) {
      const allTables = $('h3#content_1_2, h3#content_1_3').next('div').find('table');
      console.log(`Tìm thấy ${allTables.length} bảng gần h3#content_1_2/1_3`);
      
      allTables.each((index, table) => {
        const rows = $(table).find('tbody tr, tr');
        console.log(`Bảng ${index}: ${rows.length} hàng`);
      });
    }
  }
  
  console.log(`Tổng cộng: ${units.length} nhân vật`);
  return units;
}

/**
 * Process table rows - same logic as Java processBaseTableRows
 */
async function processBaseTableRows($, rows, isSSR, units) {
  for (let i = 0; i < rows.length; i++) {
    const row = $(rows[i]);
    const cells = row.find('td');
    
    if (cells.length < 6) continue;
    
    try {
      // Structure: cols[0] = image, cols[1] = name (link), cols[2] = attribute
      const nameLink = $(cells[1]).find('a').first();
      if (nameLink.length === 0 || !nameLink.text().trim()) continue;
      
      const name = nameLink.text().trim();
      const attribute = mapAttribute($(cells[2]).text().trim());
      
      // Get image
      const imgElement = $(cells[0]).find('img').first();
      let imgSrc = '';
      let imgLink = '';
      
      if (imgElement.length > 0) {
        imgSrc = imgElement.attr('src') || imgElement.attr('abs:src') || '';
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
          const fileName = createSafeFileName(name);
          imgLink = fileName;
          
          const folder = isSSR ? 'ssr' : 'sr';
          const savePath = path.join(ASSETS_ROOT, folder, fileName);
          
          // Create directory if not exists
          const dir = path.dirname(savePath);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
          
          await downloadImage(imgSrc, savePath);
        }
      }
      
      // Create base unit (detailed info will be scraped later if needed)
      const unit = {
        name: name,
        isSsr: isSSR,
        attribute: attribute,
        imgLink: imgLink,
        cv: '',
        maxHp: 0,
        maxAtk: 0,
        maxDef: 0,
        skill: '',
        abi1: '',
        abi2: '',
        spAbi: '',
        awkn1: '',
        awkn2: '',
        awkn3: ''
      };
      
      units.push(unit);
      
      if (units.length % 10 === 0) {
        console.log(`Đã xử lý ${units.length} nhân vật...`);
      }
    } catch (error) {
      console.error('Lỗi xử lý dòng:', error.message);
    }
  }
}

/**
 * Load existing units from JSON
 */
function loadExistingUnits(fileName = 'output.json') {
  const filePath = path.join(CACHE_ROOT, fileName);
  
  if (!fs.existsSync(filePath)) {
    // Try units.json as fallback
    const unitsPath = path.join(CACHE_ROOT, 'units.json');
    if (fs.existsSync(unitsPath)) {
      try {
        const content = fs.readFileSync(unitsPath, 'utf8');
        return JSON.parse(content);
      } catch (error) {
        console.warn(' Không thể đọc units.json:', error.message);
        return [];
      }
    }
    return [];
  }
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.warn(' Không thể đọc output.json:', error.message);
    return [];
  }
}

/**
 * Scrape detail page for a unit
 */
async function scrapeDetailPage(baseUnit) {
  const detailUrl = BASE_URL + '/?' + encodeURIComponent(baseUnit.name);
  
  console.log(`   [DEEP SCRAPE] Đang truy cập: ${baseUnit.name}`);
  
  try {
    const response = await axios.get(detailUrl, {
      timeout: 20000,
      responseType: 'text',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Referer': BASE_URL + '/',
        'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8'
      }
    });
    
    const $ = cheerio.load(response.data);
    const detailedUnit = { ...baseUnit };
    
    // Extract CV and stats from 基本情報 table
    const statsTable = $('h2:contains(基本情報) + div table.style_table').first();
    if (statsTable.length > 0) {
      const rows = statsTable.find('tbody tr');
      
      // Get CV from row 1, column 3
      if (rows.length > 1) {
        const cvCell = $(rows[1]).find('td').eq(3);
        if (cvCell.length > 0) {
          detailedUnit.cv = cvCell.text().trim();
        }
      }
      
      // Extract stats
      rows.each((i, row) => {
        const th = $(row).find('th').text().trim();
        const td = $(row).find('td').last().text().trim();
        const value = parseInt(td.replace(/[^0-9]/g, '')) || 0;
        
        if (th === 'HP') {
          detailedUnit.maxHp = value + 300;
        } else if (th === 'ATK') {
          detailedUnit.maxAtk = value + 200;
        } else if (th === 'DEF') {
          detailedUnit.maxDef = value +80;
        }
      });
    }
    
    // Extract skill and abilities
    detailedUnit.skill = getDescBySelector($, 'h3:contains(スキル) + div table tr:nth-child(2) td');
    detailedUnit.abi1 = getDescBySelector($, 'h3:contains(アビリティ1) + div table tr:nth-child(2) td');
    detailedUnit.abi2 = getDescBySelector($, 'h3:contains(アビリティ2) + div table tr:nth-child(2) td');
    detailedUnit.spAbi = getDescBySelector($, 'h3:contains(サポートアビリティ) + div table tr:nth-child(2) td');
    detailedUnit.awkn1 = getDescBySelector($, 'h3:contains(覚醒アビリティ) + div table tr:nth-child(2) td');
    detailedUnit.awkn2 = getDescBySelector($, 'h3:contains(覚醒アビリティ2) + div table tr:nth-child(2) td');
    detailedUnit.awkn3 = getDescBySelector($, 'h3:contains(覚醒アビリティ3) + div table tr:nth-child(2) td');
    
    return detailedUnit;
  } catch (error) {
    console.error(`   [LỖI] ${baseUnit.name}: ${error.message}`);
    return baseUnit; // Return base unit if scrape fails
  }
}

/**
 * Get description by selector
 */
function getDescBySelector($, selector) {
  try {
    const element = $(selector).first();
    if (element.length > 0) {
      return element.text().trim();
    }
  } catch (error) {
    // Ignore
  }
  return '';
}

/**
 * Save units to JSON
 */
function saveUnitsToJson(units, fileName = 'units.json') {
  const filePath = path.join(CACHE_ROOT, fileName);
  
  // Create directory if not exists
  if (!fs.existsSync(CACHE_ROOT)) {
    fs.mkdirSync(CACHE_ROOT, { recursive: true });
  }
  
  fs.writeFileSync(filePath, JSON.stringify(units, null, 2), 'utf8');
  console.log(`Đã lưu ${units.length} nhân vật vào:`, filePath);
}

/**
 * Main function
 */
async function collectUnits() {
  console.log('=== BẮT ĐẦU THU THẬP NHÂN VẬT ===\n');
  
  try {
    // Step 1: Download HTML
    const htmlPath = path.join(CACHE_ROOT, 'unit_list.html');
    const htmlContent = await downloadHtml(htmlPath);
    
    // Step 2: Parse base units from HTML (only name, isSsr, attribute, imgLink)
    console.log('\n--- Bước 1: Trích xuất danh sách nhân vật từ HTML ---');
    const baseUnits = await parseUnits(htmlContent);
    console.log(` Đã trích xuất ${baseUnits.length} nhân vật từ danh sách`);
    
    // Step 3: Load existing units
    const existingUnits = loadExistingUnits('output.json');
    const existingNames = new Set(existingUnits.map(u => u.name));
    console.log(`\n--- Bước 2: Kiểm tra nhân vật đã tồn tại ---`);
    console.log(` Đã có ${existingUnits.length} nhân vật trong file output.json`);
    
    // Step 4: Separate new and existing units
    const newUnits = [];
    const skippedUnits = [];
    
    for (const baseUnit of baseUnits) {
      if (existingNames.has(baseUnit.name)) {
        skippedUnits.push(baseUnit.name);
        console.log(`  Nhân vật đã tồn tại: ${baseUnit.name} - Bỏ qua scrape chi tiết`);
      } else {
        newUnits.push(baseUnit);
        console.log(` Phát hiện nhân vật mới: ${baseUnit.name} - Sẽ scrape chi tiết`);
      }
    }
    
    console.log(`\n--- Bước 3: Scrape chi tiết cho nhân vật mới ---`);
    console.log(` Tổng kết: ${newUnits.length} nhân vật mới, ${skippedUnits.length} nhân vật đã tồn tại`);
    
    // Step 5: Scrape detail pages for new units only
    const allUnits = [...existingUnits];
    let scrapedCount = 0;
    
    for (let i = 0; i < newUnits.length; i++) {
      const baseUnit = newUnits[i];
      console.log(`\n[${i + 1}/${newUnits.length}] Đang scrape chi tiết: ${baseUnit.name}`);
      const detailedUnit = await scrapeDetailPage(baseUnit);
      allUnits.push(detailedUnit);
      scrapedCount++;
      
      // Save periodically (every 5 units)
      if (scrapedCount % 5 === 0) {
        saveUnitsToJson(allUnits, 'units.json');
        console.log(`    Đã lưu tiến trình (${allUnits.length} nhân vật)`);
      }
    }
    
    // Step 6: Final save
    saveUnitsToJson(allUnits, 'units.json');
    
    console.log('\n=== HOÀN THÀNH! ===');
    console.log(` Tổng cộng: ${allUnits.length} nhân vật`);
    console.log(` Nhân vật mới: ${newUnits.length}`);
    console.log(`  Nhân vật đã tồn tại (bỏ qua): ${skippedUnits.length}`);
    console.log(` File JSON: ${path.join(CACHE_ROOT, 'units.json')}`);
    console.log(`  Hình ảnh: ${ASSETS_ROOT}/sr/ và ${ASSETS_ROOT}/ssr/`);
    
    // Copy units.json to output.json để translator và upload script sử dụng
    var unitsJsonPath = path.join(CACHE_ROOT, 'units.json');
    const outputJsonPath = path.join(CACHE_ROOT, 'output.json');
    if (fs.existsSync(unitsJsonPath)) {
      fs.copyFileSync(unitsJsonPath, outputJsonPath);
      console.log(`\n Đã copy units.json sang output.json để sử dụng cho các bước tiếp theo`);
    }
    
    // Tự động chạy các bước tiếp theo
    console.log('\n=== BẮT ĐẦU CÁC BƯỚC TỰ ĐỘNG ===');
    
    // Kiểm tra file units.json trước khi dịch
    unitsJsonPath = path.join(CACHE_ROOT, 'units.json');
    if (!fs.existsSync(unitsJsonPath)) {
      console.error(`✗ Không tìm thấy file ${unitsJsonPath}`);
      console.error('  Không thể chạy các bước tự động vì thiếu dữ liệu');
      return {
        total: allUnits.length,
        new: newUnits.length,
        existing: skippedUnits.length,
        newUnitNames: newUnits.map(u => u.name),
        existingUnitNames: skippedUnits
      };
    }
    
    try {
      // Bước 1: Translator
      console.log('\n--- Bước 1: Dịch dữ liệu ---');
      console.log(`  Kiểm tra file input: ${unitsJsonPath}`);
      console.log(`  File tồn tại: ${fs.existsSync(unitsJsonPath)}`);
      try {
        const translator = require('./translator');
        console.log('  Đã load translator module');
        const result = await translator.translateUnits();
        console.log('✓ Hoàn thành dịch dữ liệu');
        if (result) {
          console.log(`  Kết quả: ${result.total} nhân vật, ${result.new} mới, ${result.existing} đã có`);
        }
      } catch (error) {
        console.error('✗ Lỗi khi dịch dữ liệu:', error.message);
        console.error('  Chi tiết:', error.stack);
        // Tiếp tục với các bước tiếp theo dù có lỗi
      }
      
      // Bước 2: Upload to Cloudinary
      console.log('\n--- Bước 2: Upload ảnh lên Cloudinary ---');
      try {
        const uploadScript = require('../scripts/upload-to-cloudinary');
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
      total: allUnits.length,
      new: newUnits.length,
      existing: skippedUnits.length,
      newUnitNames: newUnits.map(u => u.name),
      existingUnitNames: skippedUnits
    };
  } catch (error) {
    console.error(' Lỗi:', error.message);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  collectUnits()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = {
  collectUnits,
  downloadHtml,
  parseUnits,
  saveUnitsToJson
};

