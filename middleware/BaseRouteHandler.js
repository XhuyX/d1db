const ErrorHandler = require('../utils/ErrorHandler');
const CONSTANTS = require('../config/constants');

/**
 * BaseRouteHandler - Base class for route handlers
 * Single Responsibility: Xử lý common logic cho routes
 * DRY: Tái sử dụng error handling và response patterns
 */
class BaseRouteHandler {
  /**
   * Handle route with error handling
   * @param {Function} handler - Async route handler function
   * @returns {Function} Express route handler
   */
  static asyncHandler(handler) {
    return async (req, res, next) => {
      try {
        await handler(req, res, next);
      } catch (error) {
        console.error('Route handler error:', error);
        next(error);
      }
    };
  }

  /**
   * Handle error and render error view
   * @param {Object} res - Express response object
   * @param {Error|string} error - Error object or message
   * @param {string} view - View name to render
   * @param {Object} defaultData - Default data for error view
   */
  static handleError(res, error, view, defaultData = {}) {
    const message = error instanceof Error ? error.message : error;
    const errorData = ErrorHandler.createErrorViewData(
      message || CONSTANTS.MESSAGES.ERROR.NOT_FOUND,
      defaultData
    );
    res.render(view, errorData);
  }

  /**
   * Handle error and send JSON response
   * @param {Object} res - Express response object
   * @param {Error|string} error - Error object or message
   * @param {number} statusCode - HTTP status code
   */
  static handleJsonError(res, error, statusCode = 500) {
    const response = ErrorHandler.createErrorJsonResponse(error, statusCode);
    res.status(statusCode).json(response);
  }

  /**
   * Send success JSON response
   * @param {Object} res - Express response object
   * @param {Object} data - Response data
   * @param {number} statusCode - HTTP status code
   */
  static sendJsonSuccess(res, data = {}, statusCode = 200) {
    res.status(statusCode).json({
      success: true,
      ...data
    });
  }
}

module.exports = BaseRouteHandler;

