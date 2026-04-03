/**
 * Translator - Translate Japanese text to English
 * Using DeepL API for high-quality translation
 */

require('dotenv').config();
const deepl = require('deepl-node');
const fs = require('fs');
const path = require('path');

const UNITS_INPUT = path.join(__dirname, '../data/cache/units.json');
const UNITS_OUTPUT = path.join(__dirname, '../data/cache/output.json');
const EQUIPMENT_INPUT = path.join(__dirname, '../data/cache/equipments.json');
const EQUIPMENT_OUTPUT = path.join(__dirname, '../data/cache/output_equipments.json');

// Initialize DeepL translator
let translator = null;

/**
 * Initialize DeepL translator with API key from .env
 */
function initTranslator() {
  if (translator) {
    return translator;
  }

  const apiKey = process.env.DEEPL_API_KEY;
  
  if (!apiKey) {
    throw new Error(
      'DEEPL_API_KEY không được tìm thấy trong file .env!\n' 
    );
  }

  // Trim whitespace from API key
  const trimmedKey = apiKey.trim();
  
  if (!trimmedKey) {
    throw new Error(
      'DEEPL_API_KEY trong file .env trống!\n' 
    );
  }

  // Check API key format (Free keys end with :fx, Pro keys don't)
  const isFreeAccount = trimmedKey.endsWith(':fx');
  if (isFreeAccount) {
    console.log('ℹ Phát hiện DeepL Free Account API key');
  } else {
    console.log('ℹ Phát hiện DeepL Pro Account API key');
  }

  try {
    // Use DeepLClient (recommended) - extends Translator with additional features
    // DeepLClient automatically selects the correct server URL based on API key type
    translator = new deepl.DeepLClient(trimmedKey);
    console.log(' Đã khởi tạo DeepL Translator');
    return translator;
  } catch (error) {
    throw new Error(`Lỗi khởi tạo DeepL Translator: ${error.message}`);
  }
}

/**
 * Translate text using DeepL API
 * @param {string} text - Text to translate
 * @param {string} srcLang - Source language code (default: 'ja' for Japanese)
 * @param {string} destLang - Target language code (default: 'en-US' for English)
 * @returns {Promise<string>} Translated text
 */
/**
 * Translate text using DeepL API with Auto-Retry and Rate-Limit Protection
 */
async function translateText(text, srcLang = 'ja', destLang = 'en-US', retryCount = 0) {
  if (!text || text.trim() === '') {
    return text;
  }

  const MAX_RETRIES = 3; // Thử lại tối đa 3 lần nếu bị chặn

  try {
    const deeplTranslator = initTranslator();
    const sourceLang = srcLang === 'ja' ? 'ja' : srcLang;
    
    let targetLang = destLang;
    if (destLang === 'en' || destLang === 'en-US') {
      targetLang = 'en-US';
    } else if (destLang === 'en-GB') {
      targetLang = 'en-GB';
    }

    const result = await deeplTranslator.translateText(
      text,
      sourceLang,
      targetLang
    );

    // Tăng delay lên 1200ms (1.2 giây) để an toàn tuyệt đối với DeepL Free
    await new Promise(resolve => setTimeout(resolve, 1200));

    return result.text || text;

  } catch (error) {
    // Xử lý lỗi Rate Limit (429) hoặc Quota
    if (error.message.includes('429') || error.message.includes('Too many requests')) {
      if (retryCount < MAX_RETRIES) {
        console.warn(`  [CẢNH BÁO] DeepL chặn do spam. Đang ngủ 5 giây rồi thử lại (Lần ${retryCount + 1}/${MAX_RETRIES})...`);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Ngủ 5 giây
        return translateText(text, srcLang, destLang, retryCount + 1); // Gọi đệ quy thử lại
      } else {
        console.error(`  [LỖI NẶNG] Đã thử lại ${MAX_RETRIES} lần nhưng vẫn bị chặn.`);
        // Ném lỗi ra ngoài luôn để script dừng lại, KHÔNG lưu tiếng Nhật vào file
        throw error; 
      }
    }

    console.error(`  [Lỗi dịch]: ${error.message}.`);
    
    if (error.message && (error.message.includes('auth') || error.message.includes('Forbidden') || error.message.includes('Authorization'))) {
      console.error('\n LỖI XÁC THỰC API KEY (Kiểm tra lại .env)');
      throw error; // Dừng script ngay lập tức nếu sai API Key
    }
    
    // Nếu là các lỗi vặt khác (mất mạng chớp nhoáng), trả về text gốc
    return text;
  }
}

/**
 * Translate units data
 */
async function translateUnits() {
  console.log('=== BẮT ĐẦU DỊCH NHÂN VẬT ===\n');
  
  try {
    // Check if input file exists
    if (!fs.existsSync(UNITS_INPUT)) {
      console.error(` Không tìm thấy file: ${UNITS_INPUT}`);
      console.log('Hãy chạy unitCollector.js trước!');
      return;
    }

    // Read input units
    const inputUnits = JSON.parse(fs.readFileSync(UNITS_INPUT, 'utf8'));
    console.log(`Đã đọc ${inputUnits.length} nhân vật từ ${path.basename(UNITS_INPUT)}`);

    // Check if output exists
    let translatedUnits = [];
    if (fs.existsSync(UNITS_OUTPUT)) {
      translatedUnits = JSON.parse(fs.readFileSync(UNITS_OUTPUT, 'utf8'));
      console.log(`File output đã tồn tại với ${translatedUnits.length} nhân vật`);
    }

    // Create set of existing names
    const existingNames = new Set(translatedUnits.map(u => u.name));
    console.log(`\n--- Kiểm tra nhân vật đã dịch ---`);
    console.log(` Đã có ${translatedUnits.length} nhân vật đã dịch trong file output.json`);

    // Fields to translate
    const fieldsToTranslate = ['skill', 'abi1', 'abi2', 'spAbi', 'awkn1', 'awkn2', 'awkn3'];

    // Separate new and existing units
    const newUnits = [];
    const skippedUnits = [];
    
    for (const unit of inputUnits) {
      if (existingNames.has(unit.name)) {
        skippedUnits.push(unit.name);
        console.log(`  Nhân vật đã dịch: ${unit.name} - Bỏ qua`);
      } else {
        newUnits.push(unit);
        console.log(` Phát hiện nhân vật chưa dịch: ${unit.name} - Sẽ dịch`);
      }
    }
    
    console.log(`\n--- Bắt đầu dịch nhân vật mới ---`);
    console.log(` Tổng kết: ${newUnits.length} nhân vật mới, ${skippedUnits.length} nhân vật đã dịch (bỏ qua)`);

    // Translate new units only
    let count = 0;
    for (let i = 0; i < newUnits.length; i++) {
      const unit = newUnits[i];
      console.log(`\n[${i + 1}/${newUnits.length}] Đang dịch: ${unit.name}`);
      
      const translatedUnit = { ...unit };
      
      for (const field of fieldsToTranslate) {
        if (unit[field] && unit[field].trim() !== '') {
          console.log(`  Dịch field: ${field}...`);
          translatedUnit[field] = await translateText(unit[field]);
        }
      }
      
      translatedUnits.push(translatedUnit);
      count++;
      
      // Save periodically (every 5 units to match collector pattern)
      if (count % 5 === 0) {
        fs.writeFileSync(UNITS_OUTPUT, JSON.stringify(translatedUnits, null, 2), 'utf8');
        console.log(`   Đã lưu tiến trình (${translatedUnits.length} nhân vật)`);
      }
    }

    // Final save
    fs.writeFileSync(UNITS_OUTPUT, JSON.stringify(translatedUnits, null, 2), 'utf8');
    
    console.log('\n=== HOÀN THÀNH! ===');
    console.log(` Tổng cộng: ${translatedUnits.length} nhân vật`);
    console.log(` Nhân vật mới đã dịch: ${count}`);
    console.log(`  Nhân vật đã dịch (bỏ qua): ${skippedUnits.length}`);
    console.log(` File JSON: ${UNITS_OUTPUT}`);
    
    return {
      total: translatedUnits.length,
      new: count,
      existing: skippedUnits.length,
      newUnitNames: newUnits.map(u => u.name),
      existingUnitNames: skippedUnits
    };
  } catch (error) {
    console.error(' Lỗi:', error.message);
    throw error;
  }
}

/**
 * Translate equipment data
 */
async function translateEquipment() {
  console.log('=== BẮT ĐẦU DỊCH TRANG BỊ ===\n');
  
  try {
    // Check if input file exists
    if (!fs.existsSync(EQUIPMENT_INPUT)) {
      console.error(` Không tìm thấy file: ${EQUIPMENT_INPUT}`);
      console.log('Hãy chạy equipmentCollector.js trước!');
      return;
    }

    // Read input equipment
    const inputEquipment = JSON.parse(fs.readFileSync(EQUIPMENT_INPUT, 'utf8'));
    console.log(`Đã đọc ${inputEquipment.length} trang bị từ ${path.basename(EQUIPMENT_INPUT)}`);

    // Check if output exists
    let translatedEquipment = [];
    if (fs.existsSync(EQUIPMENT_OUTPUT)) {
      translatedEquipment = JSON.parse(fs.readFileSync(EQUIPMENT_OUTPUT, 'utf8'));
      console.log(`File output đã tồn tại với ${translatedEquipment.length} trang bị`);
    }

    // Create set of existing names
    const existingNames = new Set(translatedEquipment.map(e => e.name));
    console.log(`\n--- Kiểm tra trang bị đã dịch ---`);
    console.log(` Đã có ${translatedEquipment.length} trang bị đã dịch trong file output_equipments.json`);

    // Separate new and existing equipment
    const newEquipment = [];
    const skippedEquipment = [];
    
    for (const equip of inputEquipment) {
      if (existingNames.has(equip.name)) {
        skippedEquipment.push(equip.name);
        console.log(`  Trang bị đã dịch: ${equip.name} - Bỏ qua`);
      } else {
        newEquipment.push(equip);
        console.log(` Phát hiện trang bị chưa dịch: ${equip.name} - Sẽ dịch`);
      }
    }
    
    console.log(`\n--- Bắt đầu dịch trang bị mới ---`);
    console.log(` Tổng kết: ${newEquipment.length} trang bị mới, ${skippedEquipment.length} trang bị đã dịch (bỏ qua)`);

    // Translate new equipment only
    let count = 0;
    for (let i = 0; i < newEquipment.length; i++) {
      const equip = newEquipment[i];
      console.log(`\n[${i + 1}/${newEquipment.length}] Đang dịch: ${equip.name}`);
      
      const translatedEquip = { ...equip };
      
      // Translate English name
      if (!translatedEquip.englishName || translatedEquip.englishName.trim() === '') {
        console.log(`  Dịch tên...`);
        translatedEquip.englishName = await translateText(equip.name);
      }
      
      // Translate abilities
      if (equip.abilityNotSameType && equip.abilityNotSameType.trim() !== '') {
        console.log(`  Dịch ability (not same type)...`);
        translatedEquip.abilityNotSameType = await translateText(equip.abilityNotSameType);
      }
      
      if (equip.abilitySameType && equip.abilitySameType.trim() !== '') {
        console.log(`  Dịch ability (same type)...`);
        translatedEquip.abilitySameType = await translateText(equip.abilitySameType);
      }
      
      translatedEquipment.push(translatedEquip);
      count++;
      
      // Save periodically (every 5 equipment to match collector pattern)
      if (count % 5 === 0) {
        fs.writeFileSync(EQUIPMENT_OUTPUT, JSON.stringify(translatedEquipment, null, 2), 'utf8');
        console.log(`   Đã lưu tiến trình (${translatedEquipment.length} trang bị)`);
      }
    }

    // Final save
    fs.writeFileSync(EQUIPMENT_OUTPUT, JSON.stringify(translatedEquipment, null, 2), 'utf8');
    
    console.log('\n=== HOÀN THÀNH! ===');
    console.log(` Tổng cộng: ${translatedEquipment.length} trang bị`);
    console.log(` Trang bị mới đã dịch: ${count}`);
    console.log(`  Trang bị đã dịch (bỏ qua): ${skippedEquipment.length}`);
    console.log(` File JSON: ${EQUIPMENT_OUTPUT}`);
    
    return {
      total: translatedEquipment.length,
      new: count,
      existing: skippedEquipment.length,
      newEquipmentNames: newEquipment.map(e => e.name),
      existingEquipmentNames: skippedEquipment
    };
  } catch (error) {
    console.error(' Lỗi:', error.message);
    throw error;
  }
}

/**
 * Translate both units and equipment
 */
async function translateAll() {
  console.log('=== DỊCH TẤT CẢ DỮ LIỆU ===\n');
  
  try {
    await translateUnits();
    console.log('\n' + '='.repeat(50) + '\n');
    await translateEquipment();
    
    console.log('\n=== HOÀN THÀNH TẤT CẢ! ===');
  } catch (error) {
    console.error(' Lỗi:', error.message);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--units')) {
    translateUnits().then(() => process.exit(0)).catch(() => process.exit(1));
  } else if (args.includes('--equipment')) {
    translateEquipment().then(() => process.exit(0)).catch(() => process.exit(1));
  } else {
    translateAll().then(() => process.exit(0)).catch(() => process.exit(1));
  }
}

module.exports = {
  translateText,
  translateUnits,
  translateEquipment,
  translateAll
};

