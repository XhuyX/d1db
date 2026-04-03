const CONSTANTS = require('../config/constants');

/**
 * ErrorHandler - Utility for consistent error handling
 * Single Responsibility: Xử lý lỗi một cách nhất quán
 */
class ErrorHandler {
  /**
   * Handle error and return error response data
   * @param {Error} error - Error object
   * @param {string} defaultMessage - Default error message
   * @param {Object} context - Additional context
   * @returns {Object} Error response object
   */
  static handleError(error, defaultMessage = CONSTANTS.MESSAGES.ERROR.NOT_FOUND, context = {}) {
    console.error('Error:', error);
    if (context.operation) {
      console.error('Operation:', context.operation);
    }
    if (context.params) {
      console.error('Params:', context.params);
    }

    return {
      error: true,
      message: error.message || defaultMessage,
      ...context
    };
  }

  /**
   * Create error response for view rendering
   * @param {string} message - Error message
   * @param {Object} defaultData - Default data structure for the view
   * @returns {Object} Error data for view
   */
  static createErrorViewData(message, defaultData = {}) {
    return {
      ...defaultData,
      errorMessage: message
    };
  }

  /**
   * Create success response
   * @param {string} message - Success message
   * @param {Object} data - Additional data
   * @returns {Object} Success response object
   */
  static createSuccessResponse(message, data = {}) {
    return {
      success: true,
      message,
      ...data
    };
  }

  /**
   * Create error JSON response
   * @param {Error|string} error - Error object or message
   * @param {number} statusCode - HTTP status code
   * @returns {Object} Error JSON response
   */
  static createErrorJsonResponse(error, statusCode = 500) {
    const message = error instanceof Error ? error.message : error;
    return {
      success: false,
      error: message,
      statusCode
    };
  }
}

module.exports = ErrorHandler;


























