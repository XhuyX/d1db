/**
 * Equipment Model
 * Represents game equipment/gear
 */
class Equipment {
  constructor(data = {}) {
    this.name = data.name || '';
    this.englishName = data.englishName || '';
    this.imageLink = data.imageLink || '';
    this.attribute = data.attribute || '';
    
    // Stats
    this.hp = data.hp || 0;
    this.atk = data.atk || 0;
    this.def = data.def || 0;
    
    // Abilities
    this.abilityNotSameType = data.abilityNotSameType || '';
    this.abilitySameType = data.abilitySameType || '';
  }

  /**
   * Get total stat value
   * @returns {number}
   */
  getTotalStats() {
    return this.hp + this.atk + this.def;
  }

  /**
   * Get display name (prefer English name if available)
   * @returns {string}
   */
  getDisplayName() {
    return this.englishName || this.name;
  }

  /**
   * Get image path
   * Supports both Cloudinary URLs and local paths
   * @returns {string}
   */
  getImagePath() {
    // Nếu imageLink đã là URL (Cloudinary), dùng trực tiếp
    if (this.imageLink && (this.imageLink.startsWith('http://') || this.imageLink.startsWith('https://'))) {
      return this.imageLink;
    }
    
    // Nếu là tên file local, tạo đường dẫn local
    return `/assets/equipment/ssr/${this.imageLink}`;
  }
}

module.exports = Equipment;

