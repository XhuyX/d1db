document.addEventListener('DOMContentLoaded', () => {

    
    // Lấy các phần tử DOM cần thiết
    const nameFilter = document.getElementById('name-filter');
    const attrFilter = document.getElementById('attr-filter');
    const sortBtns = document.querySelectorAll('.sort-btn');
    const toggleOrderBtn = document.getElementById('toggle-order-btn');
    const resetBtn = document.getElementById('reset-btn');
    const container = document.getElementById('equipment-list-container');
    const advFilterCheckboxes = document.querySelectorAll('.adv-filter-cb'); // Lấy tất cả checkbox lọc nâng cao

    // Lưu lại danh sách các item ban đầu để reset
    const allItems = Array.from(container.querySelectorAll('.equipment-item'));

    // Biến trạng thái
    let currentSort = null; // 'hp', 'atk', 'def', or null (mặc định)
    let isDescending = true;
    // Định nghĩa các từ khóa cho mỗi bộ lọc (đã cập nhật để khớp chính xác hơn với dữ liệu JSON)
    // Các từ khóa được tinh chỉnh dựa trên nội dung thực tế trong abilityNotSameType và abilitySameType
    // Sử dụng lowercase, và bao quát các biến thể phổ biến (ví dụ: "attack power +", "increases ... attack power", "atk")
    const keywordMap = {};
    advFilterCheckboxes.forEach(cb => {
        // Cập nhật data-keyword dựa trên phân tích JSON
        switch (cb.id) {
            case 'filter-atk-up':
                keywordMap[cb.id] = ['attack power', 'atk', 'increases the wearer\'s attack power'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-def-up':
                keywordMap[cb.id] = ['defense power', 'def'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-hp-up':
                keywordMap[cb.id] = ['max hp', 'hp +'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-skill-up':
                keywordMap[cb.id] = ['skill power', 'skill gauge'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-crit-up':
                keywordMap[cb.id] = ['critical rate'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-recovery':
                keywordMap[cb.id] = ['automatic recovery', 'recovery amount', 'hp recovery', 'recovers'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-gauge':
                keywordMap[cb.id] = ['skill gauge increase', 'skill gauge +'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-dmg-cut':
                keywordMap[cb.id] = ['cut damage taken', 'damage taken cut', 'damage cut'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-debuff':
                // Bao quát các trạng thái bất lợi phổ biến trong JSON: paralysis, poison, seal, erosion, confusion, etc.
                keywordMap[cb.id] = ['paralysis', 'poison', 'seal', 'erosion', 'confusion', 'inflicts', 'chance of inflicting', 'low probability of'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-resist':
                keywordMap[cb.id] = ['ailment resistance', 'status ailment resistance', 'abnormal status resistance', 'resistance +'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-evade':
                keywordMap[cb.id] = ['avoid', 'evasion', 'nullifying enemy attack', 'nullify', 'chance to avoid'].map(k => k.toLowerCase().trim());
                break;
            case 'filter-follow-up':
                // Trong JSON: "follow-up atk", "additional atk", "attacks one enemy with ... during normal attack", "additional attack"
                keywordMap[cb.id] = ['follow-up', 'additional atk', 'attacks one enemy with', 'additional attack', 'follow-up attack'].map(k => k.toLowerCase().trim());
                break;
            default:
                keywordMap[cb.id] = [];
        }
    });

    /**
     * Cập nhật văn bản của nút thay đổi thứ tự (Tăng/Giảm dần)
     */
    function updateToggleOrderButtonText() {
        if (currentSort === null) {
            toggleOrderBtn.textContent = 'Thứ tự';
            toggleOrderBtn.disabled = true;
        } else {
            toggleOrderBtn.textContent = `Thứ tự (${isDescending ? 'Giảm dần' : 'Tăng dần'})`;
            toggleOrderBtn.disabled = false;
        }
    }

    /**
     * Cập nhật trạng thái active cho các nút sắp xếp
     */
    function updateSortButtonsUI() {
        sortBtns.forEach(button => {
            button.classList.toggle('active', button.dataset.sort === currentSort);
        });
    }

    /**
     * Hàm chính: Áp dụng bộ lọc và sắp xếp, sau đó cập nhật DOM
     */
function applyFiltersAndSort() {
    const nameQuery = nameFilter.value.toLowerCase().trim();
    const attrQuery = attrFilter.value;

    // ... (phần code lọc nâng cao giữ nguyên) ...
    const activeAdvancedFilters = Array.from(advFilterCheckboxes)
        .filter(cb => cb.checked)
        .map(cb => keywordMap[cb.id] || []);

    const filteredItems = allItems.filter(item => {
        // --- BẮT ĐẦU PHẦN KIỂM TRA QUAN TRỌNG ---
        
        // Lấy cả hai giá trị
        const name = (item.dataset.name ).toLowerCase().trim();
        


        // Logic lọc
        const isNameMatch = nameQuery === '' || name.includes(nameQuery) ;
        if (!isNameMatch) return false;

        const attribute = (item.dataset.attribute || '').toLowerCase();
        const isAttrMatch = attrQuery === 'all' || attribute === attrQuery.toLowerCase();
        if (!isAttrMatch) return false;

        // ... (phần logic lọc nâng cao giữ nguyên) ...
        let isAdvancedMatch = true;
        if (activeAdvancedFilters.length > 0) {
            const abilityContentElements = item.querySelectorAll('.ability-content');
            let fullAbilityText = '';
            abilityContentElements.forEach(el => {
                fullAbilityText += (el.textContent || '').toLowerCase() + ' ';
            });
            isAdvancedMatch = activeAdvancedFilters.every(keywords =>
                keywords.some(keyword => fullAbilityText.includes(keyword))
            );
        }
        if (!isAdvancedMatch) return false;

        return true;
    });

    // ... (phần code sắp xếp và hiển thị giữ nguyên) ...
    if (currentSort) {
        filteredItems.sort((a, b) => {
            const valA = parseInt(a.dataset[currentSort] || 0, 10);
            const valB = parseInt(b.dataset[currentSort] || 0, 10);
            return isDescending ? valB - valA : valA - valB;
        });
    }

    container.innerHTML = '';
    if (filteredItems.length === 0) {
        container.innerHTML = '<p class="text-center text-muted fs-4 mt-4">Không tìm thấy trang bị phù hợp.</p>';
    } else {
        filteredItems.forEach(item => container.appendChild(item));
    }
}

    // Gán sự kiện cho tất cả các input lọc
    nameFilter.addEventListener('input', applyFiltersAndSort);
    attrFilter.addEventListener('change', applyFiltersAndSort);
    advFilterCheckboxes.forEach(cb => cb.addEventListener('change', applyFiltersAndSort));

    // Gán sự kiện cho các nút sắp xếp
    sortBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const sortKey = btn.dataset.sort;
            currentSort = (currentSort === sortKey) ? null : sortKey;
            if (currentSort) isDescending = true; // Luôn reset về giảm dần khi đổi tiêu chí
            
            updateSortButtonsUI();
            updateToggleOrderButtonText();
            applyFiltersAndSort();
        });
    });

    // Gán sự kiện cho nút thay đổi thứ tự
    toggleOrderBtn.addEventListener('click', () => {
        if (currentSort) {
            isDescending = !isDescending;
            updateToggleOrderButtonText();
            applyFiltersAndSort();
        }
    });

    // Gán sự kiện cho nút Reset
    resetBtn.addEventListener('click', () => {
        // Reset form
        nameFilter.value = '';
        attrFilter.value = 'all';
        advFilterCheckboxes.forEach(cb => cb.checked = false);

        // Reset trạng thái
        currentSort = null;
        isDescending = true;
        
        // Cập nhật UI và áp dụng lại
        updateSortButtonsUI();
        updateToggleOrderButtonText();
        applyFiltersAndSort();
    });
    
    // Khởi tạo trạng thái ban đầu
    updateToggleOrderButtonText();
});