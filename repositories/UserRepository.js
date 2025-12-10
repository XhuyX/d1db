const fs = require('fs');
const path = require('path');

const USERS_JSON = path.join(__dirname, '../data/users.json');

/**
 * UserRepository - Data Access Layer for Users
 * Single Responsibility: Handle all user data persistence operations
 */
class UserRepository {
  /**
   * Load all users from JSON file
   * @returns {Array} Array of user objects
   */
  loadAll() {
    try {
      if (fs.existsSync(USERS_JSON)) {
        const data = fs.readFileSync(USERS_JSON, 'utf8');
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error loading users:', error);
      return [];
    }
  }

  /**
   * Save all users to JSON file
   * @param {Array} users - Array of user objects
   * @returns {boolean} Success status
   */
  saveAll(users) {
    try {
      fs.writeFileSync(USERS_JSON, JSON.stringify(users, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error saving users:', error);
      return false;
    }
  }

  /**
   * Find user by username
   * @param {string} username
   * @returns {Object|null} User object or null
   */
  findByUsername(username) {
    const users = this.loadAll();
    return users.find(u => u.username === username) || null;
  }

  /**
   * Update user in the repository
   * @param {Object} user - User object to update
   * @returns {Object|null} Updated user object or null
   */
  update(user) {
    const users = this.loadAll();
    const index = users.findIndex(u => u.username === user.username);
    
    if (index === -1) {
      return null;
    }

    users[index] = user;
    if (this.saveAll(users)) {
      return users[index];
    }
    return null;
  }

  /**
   * Create new user
   * @param {Object} user - User object
   * @returns {Object|null} Created user or null
   */
  create(user) {
    const users = this.loadAll();
    
    // Kiểm tra username đã tồn tại chưa
    if (users.find(u => u.username === user.username)) {
      return null;
    }

    users.push(user);
    if (this.saveAll(users)) {
      return user;
    }
    return null;
  }
}

module.exports = UserRepository;

