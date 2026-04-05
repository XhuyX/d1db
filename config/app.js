const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const CONSTANTS = require('./constants');

class AppConfig {
  static createApp() {
    const app = express();

    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));

    app.use(bodyParser.urlencoded({ extended: true }));
    app.use(bodyParser.json());

    app.use(session({
      secret: CONSTANTS.SESSION.SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: { 
        maxAge: 20 * 60 * 1000 // 20 phút
      }
    }));

    app.use(express.static(path.join(__dirname, '../public')));
    app.use('/assets', express.static(path.join(__dirname, '../public/assets')));
    app.use('/css', express.static(path.join(__dirname, '../public/css')));
    app.use('/js', express.static(path.join(__dirname, '../public/js')));
    app.use('/cache', express.static(path.join(__dirname, '../data/cache')));

    app.use((req, res, next) => {
      res.locals.currentUser = req.session.loggedUser || null;
      res.locals.contextPath = '';
      
      res.locals.getUnitImageUrl = function(unit) {
        if (!unit || !unit.imgLink) return '';
        if (unit.imgLink.startsWith('http://') || unit.imgLink.startsWith('https://')) {
          return unit.imgLink;
        }
        const rarity = unit.isSsr ? 'ssr' : 'sr';
        return `/assets/${rarity}/${unit.imgLink}`;
      };
      
      res.locals.getEquipmentImageUrl = function(equipment) {
        if (!equipment || !equipment.imageLink) return '';
        if (equipment.imageLink.startsWith('http://') || equipment.imageLink.startsWith('https://')) {
          return equipment.imageLink;
        }
        return `/assets/equipment/ssr/${equipment.imageLink}`;
      };
      
      next();
    });

    return app;
  }

  static setupRoutes(app) {
    const loginRoutes = require('../routes/login');
    const unitRoutes = require('../routes/units');
    const equipmentRoutes = require('../routes/equipment');
    const myUnitsRoutes = require('../routes/myUnits');
    const unownedUnitsRoutes = require('../routes/unownedUnits');
    const adminRoutes = require('../routes/admin');
    const deckRoutes = require('../routes/deck');
    const registerRoutes = require('../routes/register');

    // Ping cho cronjob keep-alive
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