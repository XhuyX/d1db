const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/deep-one-database';
const MONGODB_OPTIONS = {
  useNewUrlParser: true,
  useUnifiedTopology: true
};

/**
 * Kết nối MongoDB bằng Mongoose
 * @returns {Promise<void>}
 */
async function connectMongoDB() {
  try {
    await mongoose.connect(MONGODB_URI, MONGODB_OPTIONS);
    console.log('Đã kết nối MongoDB thành công');
    console.log('Database:', mongoose.connection.name);
    console.log('Host:', mongoose.connection.host);
  } catch (error) {
    console.error('Lỗi khi kết nối MongoDB:', error);
    throw error;
  }
}

/**
 * Ngắt kết nối MongoDB
 * @returns {Promise<void>}
 */
async function disconnectMongoDB() {
  try {
    await mongoose.disconnect();
    console.log('Đã ngắt kết nối MongoDB');
  } catch (error) {
    console.error('Lỗi khi ngắt kết nối MongoDB:', error);
    throw error;
  }
}

/**
 * Kiểm tra trạng thái kết nối
 * @returns {boolean}
 */
function isConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectMongoDB,
  disconnectMongoDB,
  isConnected,
  mongoose
};


























