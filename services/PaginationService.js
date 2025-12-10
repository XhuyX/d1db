const CONSTANTS = require('../config/constants');

/**
 * PaginationService - Business Logic for Pagination
 * Single Responsibility: Xử lý tất cả logic pagination
 * DRY: Tái sử dụng logic pagination thay vì lặp lại trong nhiều routes
 */
class PaginationService {
  /**
   * Paginate an array of items
   * @param {Array} items - Array of items to paginate
   * @param {number} currentPage - Current page number (1-based)
   * @param {number} itemsPerPage - Number of items per page
   * @returns {Object} Pagination result with items, pagination info
   */
  paginate(items, currentPage = CONSTANTS.PAGINATION.DEFAULT_PAGE, itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE) {
    const page = Math.max(1, parseInt(currentPage) || CONSTANTS.PAGINATION.DEFAULT_PAGE);
    const perPage = Math.max(1, parseInt(itemsPerPage) || CONSTANTS.PAGINATION.ITEMS_PER_PAGE);
    const totalItems = items.length;
    const totalPages = Math.ceil(totalItems / perPage);
    const startIndex = (page - 1) * perPage;
    const endIndex = startIndex + perPage;
    const paginatedItems = items.slice(startIndex, endIndex);

    return {
      items: paginatedItems,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: perPage,
        startIndex: startIndex + 1, // 1-based for display
        endIndex: Math.min(endIndex, totalItems) // 1-based for display
      }
    };
  }

  /**
   * Parse page number from request query
   * @param {Object} query - Express request query object
   * @returns {number} Page number (default: 1)
   */
  parsePage(query) {
    return parseInt(query.page) || CONSTANTS.PAGINATION.DEFAULT_PAGE;
  }

  /**
   * Calculate pagination metadata
   * @param {number} totalItems - Total number of items
   * @param {number} currentPage - Current page number
   * @param {number} itemsPerPage - Items per page
   * @returns {Object} Pagination metadata
   */
  getPaginationMetadata(totalItems, currentPage, itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE) {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    return {
      currentPage,
      totalPages,
      totalItems,
      itemsPerPage,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1
    };
  }

  /**
   * Build pagination info when items are already paginated at DB level
   * @param {number} totalItems
   * @param {number} currentPage
   * @param {number} itemsPerPage
   * @param {number} currentCount
   * @returns {Object}
   */
  buildPagination(totalItems, currentPage, itemsPerPage = CONSTANTS.PAGINATION.ITEMS_PER_PAGE, currentCount = 0) {
    const page = Math.max(1, parseInt(currentPage) || CONSTANTS.PAGINATION.DEFAULT_PAGE);
    const perPage = Math.max(1, parseInt(itemsPerPage) || CONSTANTS.PAGINATION.ITEMS_PER_PAGE);
    const totalPages = Math.max(1, Math.ceil((totalItems || 0) / perPage));
    const hasItems = totalItems > 0 && currentCount > 0;
    const startIndex = hasItems ? (page - 1) * perPage + 1 : 0;
    const endIndex = hasItems ? startIndex + currentCount - 1 : 0;

    return {
      currentPage: page,
      totalPages,
      totalItems,
      itemsPerPage: perPage,
      startIndex,
      endIndex,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    };
  }
}

module.exports = PaginationService;




