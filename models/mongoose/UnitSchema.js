const mongoose = require('mongoose');

/**
 * Mongoose Schema cho Unit (Nhân vật)
 */
const unitSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  isSsr: {
    type: Boolean,
    required: true,
    default: false,
    index: true
  },
  attribute: {
    type: String,
    required: true,
    index: true
  },
  cv: {
    type: String,
    default: ''
  },
  imgLink: {
    type: String,
    default: ''
  },
  maxHp: {
    type: Number,
    default: 0
  },
  maxAtk: {
    type: Number,
    default: 0
  },
  maxDef: {
    type: Number,
    default: 0
  },
  skill: {
    type: String,
    default: ''
  },
  abi1: {
    type: String,
    default: ''
  },
  abi2: {
    type: String,
    default: ''
  },
  spAbi: {
    type: String,
    default: ''
  },
  awkn1: {
    type: String,
    default: ''
  },
  awkn2: {
    type: String,
    default: ''
  },
  awkn3: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'units'
});

// Index cho tìm kiếm nhanh
unitSchema.index({ name: 1 });
unitSchema.index({ isSsr: 1, attribute: 1 });
unitSchema.index({ cv: 1 });

// Virtual để lấy rarity
unitSchema.virtual('rarity').get(function() {
  return this.isSsr ? 'SSR' : 'SR';
});

// Virtual để lấy base name (không có phần trong ngoặc)
unitSchema.virtual('baseName').get(function() {
  return this.name.split('［')[0];
});

const Unit = mongoose.model('Unit', unitSchema);

module.exports = Unit;


























