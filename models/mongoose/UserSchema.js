const mongoose = require('mongoose');

/**
 * Mongoose Schema cho User (Người dùng)
 */
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  password: {
    type: String,
    required: true
  },
  isAdmin: {
    type: Boolean,
    default: false,
    index: true
  },
  ownedUnitNames: {
    type: [String],
    default: []
  },
  deck: {
    mainUnits: {
      type: [String],
      default: [null, null, null, null, null]
    },
    supportUnits: {
      type: [String],
      default: [null, null, null, null, null]
    },
    mainEquipment: {
      type: [[String]],
      default: [
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null]
      ]
    },
    supportEquipment: {
      type: [[String]],
      default: [
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null]
      ]
    }
  }
}, {
  timestamps: true,
  collection: 'users'
});

// Index cho tìm kiếm nhanh
userSchema.index({ username: 1 });
userSchema.index({ isAdmin: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;


























