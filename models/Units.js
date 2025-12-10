/**
 * Units Model
 * Represents a game character/unit
 */
class Units {
  constructor(data = {}) {
    // Basic information
    this.name = data.name || '';
    this.isSsr = data.isSsr || false;
    this.attribute = data.attribute || '';
    this.cv = data.cv || '';
    this.imgLink = data.imgLink || '';

    // Stats
    this.maxHp = data.maxHp || 0;
    this.maxAtk = data.maxAtk || 0;
    this.maxDef = data.maxDef || 0;

    // Abilities
    this.skill = data.skill || '';
    this.abi1 = data.abi1 || '';
    this.abi2 = data.abi2 || '';
    this.spAbi = data.spAbi || '';
    this.awkn1 = data.awkn1 || '';
    this.awkn2 = data.awkn2 || '';
    this.awkn3 = data.awkn3 || '';
  }

  /**
   * Get rarity as string
   * @returns {string} 'SSR' or 'SR'
   */
  getRarity() {
    return this.isSsr ? 'SSR' : 'SR';
  }

  /**
   * Get base name (without bracket suffix)
   * @returns {string}
   */
  getBaseName() {
    return this.name.split('［')[0];
  }

  /**
   * Get image path based on rarity
   * Supports both Cloudinary URLs and local paths
   * @returns {string}
   */
  getImagePath() {
    // Nếu imgLink đã là URL (Cloudinary), dùng trực tiếp
    if (this.imgLink && (this.imgLink.startsWith('http://') || this.imgLink.startsWith('https://'))) {
      return this.imgLink;
    }
    
    // Nếu là tên file local, tạo đường dẫn local
    const rarity = this.isSsr ? 'ssr' : 'sr';
    return `/assets/${rarity}/${this.imgLink}`;
  }
}

module.exports = Units;

