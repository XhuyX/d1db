/**
 * SessionManager - Service for managing session operations
 * Single Responsibility: Quản lý tất cả operations liên quan đến session
 * DRY: Tái sử dụng logic session thay vì lặp lại trong routes
 */
class SessionManager {
  /**
   * Get and clear added units from session
   * @param {Object} session - Express session object
   * @returns {Array} Array of added units
   */
  getAndClearAddedUnits(session) {
    const addedUnits = session.addedUnits || [];
    delete session.addedUnits;
    return addedUnits;
  }

  /**
   * Get and clear removed units from session
   * @param {Object} session - Express session object
   * @returns {Array} Array of removed units
   */
  getAndClearRemovedUnits(session) {
    const removedUnits = session.removedUnits || [];
    delete session.removedUnits;
    return removedUnits;
  }

  /**
   * Set added units in session
   * @param {Object} session - Express session object
   * @param {Array} addedUnits - Array of added units
   */
  setAddedUnits(session, addedUnits) {
    if (addedUnits && addedUnits.length > 0) {
      session.addedUnits = addedUnits;
    }
  }

  /**
   * Set removed units in session
   * @param {Object} session - Express session object
   * @param {Array} removedUnits - Array of removed units
   */
  setRemovedUnits(session, removedUnits) {
    if (removedUnits && removedUnits.length > 0) {
      session.removedUnits = removedUnits;
    }
  }

  /**
   * Update logged user in session
   * @param {Object} session - Express session object
   * @param {Object} user - Updated user object
   */
  updateLoggedUser(session, user) {
    session.loggedUser = user;
  }

  /**
   * Get logged user from session
   * @param {Object} session - Express session object
   * @returns {Object|null} Logged user or null
   */
  getLoggedUser(session) {
    return session.loggedUser || null;
  }
}

module.exports = SessionManager;

