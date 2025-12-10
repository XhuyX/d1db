/**
 * Constants - Tập trung tất cả các hằng số của ứng dụng
 * Single Responsibility: Quản lý tất cả các giá trị không đổi
 */

module.exports = {
  // Pagination
  PAGINATION: {
    ITEMS_PER_PAGE: 15,
    DEFAULT_PAGE: 1
  },

  // Filter defaults
  FILTER: {
    ALL: 'all',
    RARITY_SSR: 'SSR',
    RARITY_SR: 'SR'
  },

  // Session
  SESSION: {
    SECRET: process.env.SESSION_SECRET || 'deep-one-secret-key-2024',
    MAX_AGE: 24 * 60 * 60 * 1000, // 24 hours
    COOKIE_NAME: 'connect.sid'
  },

  // Server
  SERVER: {
    PORT: process.env.PORT || 8083,
    DEFAULT_REDIRECT: '/characters'
  },

  // Admin (deprecated - use config/admin.js instead)
  // ADMIN accounts are now managed in data/admin.json
  ADMIN: {
    // Kept for backward compatibility, but should use AdminManager instead
  },

  // File paths
  PATHS: {
    UNITS_JSON: 'data/cache/output.json',
    EQUIPMENT_JSON: 'data/cache/output_equipments.json',
    // USERS_JSON: 'data/users.json' // Commented: Users are managed through registration system (MongoDB)
  },

  // Messages
  MESSAGES: {
    ERROR: {
      LOAD_UNITS: 'Lỗi khi tải dữ liệu nhân vật.',
      LOAD_EQUIPMENT: 'Lỗi khi tải dữ liệu trang bị.',
      LOAD_DECK: 'Lỗi khi tải đội hình.',
      INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng!',
      UNAUTHORIZED: 'Bạn không có quyền truy cập trang này!',
      NOT_FOUND: 'Không tìm thấy dữ liệu.',
      USERNAME_EXISTS: 'Tên đăng nhập đã tồn tại.',
      REGISTRATION_FAILED: 'Đăng ký thất bại. Vui lòng thử lại.'
    },
    SUCCESS: {
      UNIT_ADDED: 'Đã thêm nhân vật thành công!',
      UNIT_REMOVED: 'Đã xóa nhân vật thành công!',
      DECK_SAVED: 'Đã lưu đội hình thành công!',
      REGISTRATION_SUCCESS: 'Đăng ký thành công!'
    },
    INFO: {
      NO_UNITS_FOUND: 'Không tìm thấy nhân vật phù hợp với bộ lọc.',
      NO_EQUIPMENT_FOUND: 'Không tìm thấy dữ liệu trang bị.'
    }
  },

  // Deck structure
  DECK: {
    SLOTS: 5,
    EQUIPMENT_PER_UNIT: 4,
    DEFAULT_UNIT: null,
    DEFAULT_EQUIPMENT: null
  },

  // Stats calculation
  STATS: {
    SUPPORT_MULTIPLIER: 0.5, // 50% từ support unit
    SAME_TYPE_MULTIPLIER: 1.2 // 120% khi equipment cùng attribute
  }
};













