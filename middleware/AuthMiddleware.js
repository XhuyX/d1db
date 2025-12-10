const CONSTANTS = require('../config/constants');
const AdminManager = require('../config/admin');

/**
 * AuthMiddleware - Middleware for Authentication
 * Single Responsibility: Handle authentication and authorization middleware
 */
class AuthMiddleware {
  /**
   * Middleware to check if user is logged in
   * @returns {Function} Express middleware function
   */
  static requireAuth() {
    return (req, res, next) => {
      if (!req.session.loggedUser) {
        return res.redirect('/login');
      }
      next();
    };
  }

  /**
   * Middleware to check if user is admin
   * @returns {Function} Express middleware function
   */
  static requireAdmin() {
    return (req, res, next) => {
      if (!req.session.loggedUser) {
        return res.redirect('/login');
      }
      
      // Check if user is admin using AdminManager
      const adminUsernames = AdminManager.getAllAdminUsernames();
      const isAdmin = adminUsernames.includes(req.session.loggedUser.username) || 
                     req.session.loggedUser.isAdmin === true;
      
      if (!isAdmin) {
        return res.status(403).render('error', {
          errorMessage: CONSTANTS.MESSAGES.ERROR.UNAUTHORIZED,
          errorCode: 403
        });
      }
      
      next();
    };
  }
}

module.exports = AuthMiddleware;

