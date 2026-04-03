/**
 * Image Utilities
 * Utility functions for handling image URLs (Cloudinary or local)
 */
class ImageUtils {
  /**
   * Get image URL for unit
   * @param {Object} unit - Unit object with imgLink and isSsr
   * @returns {string} Image URL (Cloudinary URL or local path)
   */
  static getUnitImageUrl(unit) {
    if (!unit || !unit.imgLink) {
      return '';
    }

    // Nếu imgLink đã là URL (Cloudinary), dùng trực tiếp
    if (unit.imgLink.startsWith('http://') || unit.imgLink.startsWith('https://')) {
      return unit.imgLink;
    }

    // Nếu là tên file local, tạo đường dẫn local
    const rarity = unit.isSsr ? 'ssr' : 'sr';
    return `/assets/${rarity}/${unit.imgLink}`;
  }

  /**
   * Get image URL for equipment
   * @param {Object} equipment - Equipment object with imageLink
   * @returns {string} Image URL (Cloudinary URL or local path)
   */
  static getEquipmentImageUrl(equipment) {
    if (!equipment || !equipment.imageLink) {
      return '';
    }

    // Nếu imageLink đã là URL (Cloudinary), dùng trực tiếp
    if (equipment.imageLink.startsWith('http://') || equipment.imageLink.startsWith('https://')) {
      return equipment.imageLink;
    }

    // Nếu là tên file local, tạo đường dẫn local
    return `/assets/equipment/ssr/${equipment.imageLink}`;
  }

  /**
   * Check if URL is Cloudinary URL
   * @param {string} url - URL to check
   * @returns {boolean} True if URL is Cloudinary URL
   */
  static isCloudinaryUrl(url) {
    if (!url) return false;
    return url.includes('cloudinary.com') || url.includes('res.cloudinary.com');
  }
}

module.exports = ImageUtils;











