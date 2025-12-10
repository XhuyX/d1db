/**
 * Modal Filter Controller
 * Xử lý filter cho modal thêm nhân vật
 */
class ModalFilterController {
    constructor() {
      this.searchInput = document.getElementById('searchUnit');
      this.rarityFilter = document.getElementById('filterRarity');
      this.attributeFilter = document.getElementById('filterAttribute');
      this.unitItems = document.querySelectorAll('.unit-checkbox-item');
      
      this.init();
    }
  
    init() {
      if (!this.searchInput) return;
  
      // Khởi tạo event listeners
      this.searchInput.addEventListener('input', () => this.applyFilters());
      
      if (this.rarityFilter) {
        this.rarityFilter.addEventListener('change', () => this.applyFilters());
      }
      
      if (this.attributeFilter) {
        this.attributeFilter.addEventListener('change', () => this.applyFilters());
      }
  
      // Reset filters khi đóng modal
      const modal = document.getElementById('addUnitsModal');
      if (modal) {
        modal.addEventListener('hidden.bs.modal', () => this.resetFilters());
      }
    }
  
    applyFilters() {
      const searchTerm = this.searchInput.value.toLowerCase().trim();
      const selectedRarity = this.rarityFilter ? this.rarityFilter.value : 'all';
      const selectedAttribute = this.attributeFilter ? this.attributeFilter.value : 'all';
  
      let visibleCount = 0;
  
      this.unitItems.forEach(item => {
        const unitName = item.dataset.unitName.toLowerCase();
        const unitRarity = item.dataset.unitRarity;
        const unitAttribute = item.dataset.unitAttribute;
  
        // Kiểm tra các điều kiện filter
        const matchSearch = !searchTerm || unitName.includes(searchTerm);
        const matchRarity = selectedRarity === 'all' || unitRarity === selectedRarity;
        const matchAttribute = selectedAttribute === 'all' || unitAttribute === selectedAttribute;
  
        // Hiển thị nếu tất cả điều kiện đều đúng
        const shouldShow = matchSearch && matchRarity && matchAttribute;
        
        if (shouldShow) {
          item.style.display = 'block';
          visibleCount++;
        } else {
          item.style.display = 'none';
        }
      });
  
      // Hiển thị thông báo nếu không có kết quả
      this.updateNoResultsMessage(visibleCount);
    }
  
    updateNoResultsMessage(count) {
      let noResultsDiv = document.getElementById('noResultsMessage');
      
      if (count === 0) {
        if (!noResultsDiv) {
          noResultsDiv = document.createElement('div');
          noResultsDiv.id = 'noResultsMessage';
          noResultsDiv.className = 'alert alert-info text-center mt-3';
          noResultsDiv.textContent = 'Không tìm thấy nhân vật phù hợp với bộ lọc.';
          
          const container = document.getElementById('unitCheckboxList');
          if (container) {
            container.appendChild(noResultsDiv);
          }
        }
        noResultsDiv.style.display = 'block';
      } else if (noResultsDiv) {
        noResultsDiv.style.display = 'none';
      }
    }
  
    resetFilters() {
      if (this.searchInput) this.searchInput.value = '';
      if (this.rarityFilter) this.rarityFilter.value = 'all';
      if (this.attributeFilter) this.attributeFilter.value = 'all';
      
      // Hiển thị lại tất cả items
      this.unitItems.forEach(item => {
        item.style.display = 'block';
      });
  
      // Ẩn thông báo no results
      const noResultsDiv = document.getElementById('noResultsMessage');
      if (noResultsDiv) {
        noResultsDiv.style.display = 'none';
      }
    }
  }
  
  // Khởi tạo khi DOM đã load
  document.addEventListener('DOMContentLoaded', function() {
    new ModalFilterController();
  });