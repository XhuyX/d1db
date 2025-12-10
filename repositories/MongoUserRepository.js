const User = require('../models/mongoose/UserSchema');

/**
 * MongoDB User Repository using Mongoose
 * Data Access Layer for Users using MongoDB
 */
class MongoUserRepository {
  /**
   * Load all users from MongoDB
   * @returns {Promise<Array>} Array of user objects
   */
  async loadAll() {
    try {
      const users = await User.find({}).lean();
      return users;
    } catch (error) {
      console.error('Error loading users from MongoDB:', error);
      return [];
    }
  }

  /**
   * Find user by username
   * @param {string} username
   * @returns {Promise<Object|null>} User object or null
   */
  async findByUsername(username) {
    try {
      const user = await User.findOne({ username }).lean();
      return user;
    } catch (error) {
      console.error('Error finding user:', error);
      return null;
    }
  }

  /**
   * Save all users to MongoDB
   * @param {Array} users - Array of user objects
   * @returns {Promise<boolean>} Success status
   */
  async saveAll(users) {
    try {
      await User.deleteMany({});
      if (users.length > 0) {
        await User.insertMany(users);
      }
      return true;
    } catch (error) {
      console.error('Error saving users:', error);
      return false;
    }
  }

  /**
   * Update user in MongoDB
   * @param {Object} user - User object to update
   * @returns {Promise<Object|null>} Updated user object or null
   */
  async update(user) {
    try {
      const updatedUser = await User.findOneAndUpdate(
        { username: user.username },
        { $set: user },
        { upsert: true, new: true }
      ).lean();
      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      return null;
    }
  }

  /**
   * Create new user
   * @param {Object} user - User object
   * @returns {Promise<Object|null>} Created user or null
   */
  async create(user) {
    try {
      const newUser = await User.create(user);
      return newUser.toObject();
    } catch (error) {
      console.error('Error creating user:', error);
      return null;
    }
  }
}

module.exports = MongoUserRepository;

