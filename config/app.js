const express = require('express');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const bodyParser = require('body-parser');
const path = require('path');
const CONSTANTS = require('./constants');
require('dotenv').config();


// Tạo store TRƯỚC khi dùng trong session
const store = new MongoDBStore({
  uri: process.env.MONGODB_URI,
  collection: 'sessions'
});
store.on('error', (err) => console.error('Session store error:', err));
/**
 * App Configuration - Tách cấu hình ứng dụng khỏi server.js
 */
class AppConfig {
  /**
   * Create and configure Express app
   */
  static createApp() {
    const app = express();

    // Configure view engine
    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    // Body parser
    app.use(bodyParser.urlencoded({ extended: true }));
    app.use(bodyParser.json());

    // Session configuration - Vá lỗi Memory Leak
    app.use(session({
      secret: CONSTANTS.SESSION.SECRET || 'your-secret-key',
      resave: false,
      saveUninitialized: false,
      store: store,   // <-- dùng store vừa tạo
      cookie: { 
        maxAge: CONSTANTS.SESSION.MAX_AGE
      }
    }));

    // Static files
    app.use(express.static(path.join(__dirname, '../public')));
    app.use('/assets', express.static(path.join(__dirname, '../public/assets')));
    app.use('/css', express.static(path.join(__dirname, '../public/css')));
    app.use('/js', express.static(path.join(__dirname, '../public/js')));
    app.use('/cache', express.static(path.join(__dirname, '../data/cache')));

    // Locals
    app.use((req, res, next) => {
      res.locals.currentUser = req.session.loggedUser || null;
      res.locals.contextPath = '';
      
      res.locals.getUnitImageUrl = function(unit) {
        if (!unit || !unit.imgLink) return '';
        if (unit.imgLink.startsWith('http')) return unit.imgLink;
        const rarity = unit.isSsr ? 'ssr' : 'sr';
        return `/assets/${rarity}/${unit.imgLink}`;
      };
      
      res.locals.getEquipmentImageUrl = function(equipment) {
        if (!equipment || !equipment.imageLink) return '';
        if (equipment.imageLink.startsWith('http')) return equipment.imageLink;
        return `/assets/equipment/ssr/${equipment.imageLink}`;
      };
      
      next();
    });

    return app;
  }

  /**
   * Setup routes
   */
  static setupRoutes(app) {
    const loginRoutes = require('../routes/login');
    const unitRoutes = require('../routes/units');
    const equipmentRoutes = require('../routes/equipment');
    const myUnitsRoutes = require('../routes/myUnits');
    const unownedUnitsRoutes = require('../routes/unownedUnits');
    const adminRoutes = require('../routes/admin');
    const deckRoutes = require('../routes/deck');
    const registerRoutes = require('../routes/register');

    // Health check cho Cron-job (Ping)
    app.get('/ping', (req, res) => res.status(200).send('pong'));

    app.use('/login', loginRoutes);
    app.use('/register', registerRoutes);
    app.use('/logout', (req, res) => {
      req.session.destroy();
      res.redirect('/login');
    });
    app.use('/characters', unitRoutes);
    app.use('/equipments', equipmentRoutes);
    app.use('/my-units', myUnitsRoutes);
    app.use('/unowned-units', unownedUnitsRoutes);
    app.use('/admin', adminRoutes);
    app.use('/deck', deckRoutes);

    app.get('/', (req, res) => {
      res.redirect(CONSTANTS.SERVER.DEFAULT_REDIRECT);
    });
  }
}

module.exports = AppConfig;