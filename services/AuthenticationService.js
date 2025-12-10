const UserRepository = require('../repositories/MongoUserRepository');
const AdminManager = require('../config/admin');
const PasswordUtils = require('../utils/PasswordUtils');

/**
 * AuthenticationService - Business Logic for Authentication
 * Single Responsibility: Handle authentication logic
 */
class AuthenticationService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  /**
   * Authenticate user
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object|null>} User object if authenticated, null otherwise
   */
  async authenticate(username, password) {
    // Check admin accounts first
    const adminExists = await AdminManager.verifyPassword(username, password);
    if (adminExists) {
      return {
        username,
        isAdmin: true,
        ownedUnitNames: []
      };
    }

    // Check regular users
    const foundUser = await this.userRepository.findByUsername(username);
    if (foundUser) {
      // Kiểm tra nếu password đã được hash (có $2a$ hoặc $2b$ prefix)
      if (foundUser.password && (foundUser.password.startsWith('$2a$') || foundUser.password.startsWith('$2b$'))) {
        // Password đã được hash, so sánh với bcrypt
        const passwordMatch = await PasswordUtils.comparePassword(password, foundUser.password);
        if (passwordMatch) {
          return {
            ...foundUser,
            isAdmin: false
          };
        }
      } else {
        // Password chưa được hash (backward compatibility)
        if (foundUser.password === password) {
          // Tự động hash password cũ và cập nhật
          const hashedPassword = await PasswordUtils.hashPassword(password);
          foundUser.password = hashedPassword;
          await this.userRepository.update(foundUser);
          
          return {
            ...foundUser,
            isAdmin: false
          };
        }
      }
    }

    return null;
  }

  /**
   * Register new user
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object>} Result object with success status and message
   */
  async register(username, password) {
    // Validate username
    if (!username || username.trim().length < 3) {
      return {
        success: false,
        message: 'Tên đăng nhập phải có ít nhất 3 ký tự'
      };
    }

    if (username.length > 50) {
      return {
        success: false,
        message: 'Tên đăng nhập không được vượt quá 50 ký tự'
      };
    }

    // Validate password
    const passwordValidation = PasswordUtils.validatePassword(password);
    if (!passwordValidation.isValid) {
      return {
        success: false,
        message: passwordValidation.message
      };
    }

    // Check if username already exists (admin or user)
    const existingAdmin = AdminManager.findAdmin(username);
    if (existingAdmin) {
      return {
        success: false,
        message: 'Tên đăng nhập đã tồn tại'
      };
    }

    const existingUser = await this.userRepository.findByUsername(username);
    if (existingUser) {
      return {
        success: false,
        message: 'Tên đăng nhập đã tồn tại'
      };
    }

    // Hash password
    const passwordHash = await PasswordUtils.hashPassword(password);

    // Create new user
    const newUser = {
      username: username.trim(),
      password: passwordHash,
      ownedUnitNames: [],
      createdAt: new Date().toISOString()
    };

    const createdUser = await this.userRepository.create(newUser);
    if (createdUser) {
      return {
        success: true,
        message: 'Đăng ký thành công!',
        user: {
          username: createdUser.username,
          isAdmin: false
        }
      };
    }

    return {
      success: false,
      message: 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại.'
    };
  }

  /**
   * Check if user is admin
   * @param {Object} user - User object
   * @returns {boolean}
   */
  isAdmin(user) {
    if (!user) return false;
    
    // Check if username is in admin list
    const adminUsernames = AdminManager.getAllAdminUsernames();
    return adminUsernames.includes(user.username) || user.isAdmin === true;
  }
}

module.exports = AuthenticationService;

