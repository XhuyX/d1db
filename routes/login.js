const express = require('express');
const router = express.Router();
const AuthenticationService = require('../services/AuthenticationService');
const CONSTANTS = require('../config/constants');

const authenticationService = new AuthenticationService();

/**
 * GET /login - Show login form
 * SRP: Route chỉ xử lý HTTP request/response
 */
router.get('/', (req, res) => {
  res.render('login', {
    errorMessage: null
  });
});

/**
 * POST /login - Process login
 * SRP: Route chỉ xử lý HTTP request/response, logic nghiệp vụ trong AuthenticationService
 */
router.post('/', async (req, res) => {
  try {
    const { username, password } = req.body;

    const authenticatedUser = await authenticationService.authenticate(username, password);

    if (authenticatedUser) {
      req.session.loggedUser = authenticatedUser;
      res.redirect(CONSTANTS.SERVER.DEFAULT_REDIRECT);
    } else {
      res.render('login', {
        errorMessage: CONSTANTS.MESSAGES.ERROR.INVALID_CREDENTIALS
      });
    }
  } catch (error) {
    console.error('Error in login:', error);
    res.render('login', {
      errorMessage: CONSTANTS.MESSAGES.ERROR.INVALID_CREDENTIALS
    });
  }
});

module.exports = router;

