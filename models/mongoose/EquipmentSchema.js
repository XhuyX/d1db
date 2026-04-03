const mongoose = require('mongoose');

/**
 * Mongoose Schema cho Equipment (Trang bị)
 */
const equipmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  englishName: {
    type: String,
    default: ''
  },
  imageLink: {
    type: String,
    default: ''
  },
  attribute: {
    type: String,
    required: true,
    index: true
  },
  hp: {
    type: Number,
    default: 0
  },
  atk: {
    type: Number,
    default: 0
  },
  def: {
    type: Number,
    default: 0
  },
  abilityNotSameType: {
    type: String,
    default: ''
  },
  abilitySameType: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'equipments'
});

// Index cho tìm kiếm nhanh
equipmentSchema.index({ name: 1 });
equipmentSchema.index({ attribute: 1 });

// Virtual để tính tổng stats
equipmentSchema.virtual('totalStats').get(function() {
  return this.hp + this.atk + this.def;
});

// Virtual để lấy display name
equipmentSchema.virtual('displayName').get(function() {
  return this.englishName || this.name;
});

const Equipment = mongoose.model('Equipment', equipmentSchema);

module.exports = Equipment;


























