const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const ADMIN_FILE = path.join(__dirname, '../data/admin.json');

/**
 * Admin Account Manager
 * Quản lý tài khoản admin, không hard code trong code
 */
class AdminManager {
  /**
   * Load admin accounts from file
   * @returns {Array} Array of admin objects
   */
  static loadAdmins() {
    try {
      if (fs.existsSync(ADMIN_FILE)) {
        const data = fs.readFileSync(ADMIN_FILE, 'utf8');
        return JSON.parse(data);
      }
      // Tạo file admin mặc định nếu chưa có
      const defaultAdmin = {
        username: 'admin',
        passwordHash: bcrypt.hashSync('admin123', 10), // Mật khẩu mặc định: admin123
        createdAt: new Date().toISOString()
      };
      this.saveAdmins([defaultAdmin]);
      return [defaultAdmin];
    } catch (error) {
      console.error('Error loading admin accounts:', error);
      return [];
    }
  }

  /**
   * Save admin accounts to file
   * @param {Array} admins - Array of admin objects
   * @returns {boolean} Success status
   */
  static saveAdmins(admins) {
    try {
      // Đảm bảo thư mục tồn tại
      const dir = path.dirname(ADMIN_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(ADMIN_FILE, JSON.stringify(admins, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error saving admin accounts:', error);
      return false;
    }
  }

  /**
   * Find admin by username
   * @param {string} username
   * @returns {Object|null} Admin object or null
   */
  static findAdmin(username) {
    const admins = this.loadAdmins();
    return admins.find(a => a.username === username) || null;
  }

  /**
   * Verify admin password
   * @param {string} username
   * @param {string} password
   * @returns {Promise<boolean>} True if password matches
   */
  static async verifyPassword(username, password) {
    const admin = this.findAdmin(username);
    if (!admin) {
      return false;
    }
    return await bcrypt.compare(password, admin.passwordHash);
  }

  /**
   * Create new admin account
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object|null>} Created admin or null
   */
  static async createAdmin(username, password) {
    // Kiểm tra username đã tồn tại chưa
    if (this.findAdmin(username)) {
      return null;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newAdmin = {
      username,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    const admins = this.loadAdmins();
    admins.push(newAdmin);
    
    if (this.saveAdmins(admins)) {
      return newAdmin;
    }
    return null;
  }

  /**
   * Update admin password
   * @param {string} username
   * @param {string} newPassword
   * @returns {Promise<boolean>} Success status
   */
  static async updatePassword(username, newPassword) {
    const admins = this.loadAdmins();
    const adminIndex = admins.findIndex(a => a.username === username);
    
    if (adminIndex === -1) {
      return false;
    }

    admins[adminIndex].passwordHash = await bcrypt.hash(newPassword, 10);
    admins[adminIndex].updatedAt = new Date().toISOString();
    
    return this.saveAdmins(admins);
  }

  /**
   * Delete admin account
   * @param {string} username
   * @returns {boolean} Success status
   */
  static deleteAdmin(username) {
    const admins = this.loadAdmins();
    const filteredAdmins = admins.filter(a => a.username !== username);
    
    if (filteredAdmins.length === admins.length) {
      return false; // Admin không tồn tại
    }
    
    return this.saveAdmins(filteredAdmins);
  }

  /**
   * Get all admin usernames
   * @returns {Array<string>} Array of admin usernames
   */
  static getAllAdminUsernames() {
    const admins = this.loadAdmins();
    return admins.map(a => a.username);
  }
}

module.exports = AdminManager;












