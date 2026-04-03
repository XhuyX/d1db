const bcrypt = require('bcrypt');

/**
 * Password Utilities
 * Utility functions for password hashing and verification
 */
class PasswordUtils {
  /**
   * Hash a password
   * @param {string} password - Plain text password
   * @param {number} saltRounds - Number of salt rounds (default: 10)
   * @returns {Promise<string>} Hashed password
   */
  static async hashPassword(password, saltRounds = 10) {
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * Compare password with hash
   * @param {string} password - Plain text password
   * @param {string} hash - Hashed password
   * @returns {Promise<boolean>} True if password matches hash
   */
  static async comparePassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Check if password meets requirements
   * @param {string} password - Password to validate
   * @returns {Object} Validation result with isValid and message
   */
  static validatePassword(password) {
    if (!password || password.length < 6) {
      return {
        isValid: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự'
      };
    }

    if (password.length > 100) {
      return {
        isValid: false,
        message: 'Mật khẩu không được vượt quá 100 ký tự'
      };
    }

    return {
      isValid: true,
      message: null
    };
  }
}

module.exports = PasswordUtils;












