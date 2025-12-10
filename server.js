const AppConfig = require('./config/app');
const CONSTANTS = require('./config/constants');

/**
 * Server Entry Point
 * Single Responsibility: Khởi động server
 * Separation of Concerns: Cấu hình được tách sang AppConfig
 */
const app = AppConfig.createApp();
AppConfig.setupRoutes(app);

const PORT = CONSTANTS.SERVER.PORT;
const { connectMongoDB } = require('./config/mongoose');
(async () => {
  await connectMongoDB();
  app.listen(PORT, () => {
    console.log(`Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`Root directory: ${__dirname}`);
  console.log(`Deep One Database - Node.js Edition`);
  });
})();

