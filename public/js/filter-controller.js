// Khai báo biến toàn cục để lưu danh sách units từ server

document.addEventListener('DOMContentLoaded', function() {
	const charFilter = document.getElementById('char-filter');
	const attrFilter = document.getElementById('attr-filter');
	const cvFilter = document.getElementById('cv-filter');
	let rarityRadios = document.querySelectorAll('input[name="rarity"]');
	if (rarityRadios.length === 0) {
		// Fallback to old name for backward compatibility
		rarityRadios = document.querySelectorAll('input[name="rarity-filter"]');
	}
	const sortBtns = document.querySelectorAll('.sort-btn');
	const toggleOrderBtn = document.getElementById('toggle-order-btn');
	const resetBtn = document.getElementById('reset-btn');
	const applyAdvanceFilter = document.getElementById('apply-advance-filter');
	const unitItems = document.querySelectorAll('.unit-item');
	const container = document.getElementById('unit-list-container');
	const unitDetailModal = new bootstrap.Modal(document.getElementById('unitDetailModal'));
	const compareBtn = document.getElementById('compare-btn');
	const compareMessage = document.getElementById('compare-message');
	const cancelCompare = document.getElementById('cancel-compare');
	const modalDialog = unitDetailModal._element.querySelector('.modal-dialog');
	const filterForm = document.getElementById('filter-form');
	const sortInput = document.getElementById('sort-input');
	const orderInput = document.getElementById('order-input');
	const advancedTagsContainer = document.getElementById('advanced-tags-container');
	const preselectedTagsElement = document.getElementById('preselected-tags');
	const preselectedTags = preselectedTagsElement ? JSON.parse(preselectedTagsElement.textContent || '[]') : [];

	let currentSort = sortInput ? (sortInput.value || null) : null;
	let currentDirection = orderInput ? (orderInput.value || 'asc') : 'asc';
	let isComparing = false;
	let firstUnitIndex = null;
	let selectedTags = [];

	// Bảng ánh xạ từ tag đến các từ khóa để matching linh hoạt hơn
	const tagKeywords = {
		"atk up": ["increase the attack power", "attack power increases", "increase attack power", "increases own attack power", "increase own attack power", "increase your attack power", "increases the attack power"],
		"def up": ["increase the defense power", "defense increases", "increase defense power", "increases own defense power", "increase own defense power", "increase the defense power"],
		"hp up": ["increase own hp", "increase hp", "increases the hp"],
		"skill power up": ["skill power increases", "increase the skill power", "increase skill power", "increase own skill power"],
		"critical rate up": ["increase critical hit rate", "critical rate by", "increase own critical rate", "increase the critical rate", "become critical", "ensures that your attacks become critical"],
		"skill gauge charge": ["skill gauge charge", "increases skill gauge", "increase own skill gauge", "increase the skill gauge"],
		"damage cut": ["reduces damage taken", "reduce damage", "reduces the damage taken", "reduce damage taken"],
		"status ailment resistance up": ["increase the status ailment resistance", "increases status ailment resistance", "increase status ailment resistance"],
		"heal": ["heal", "recovers", "recover", "healed", "automatically recovers", "recovers hp", "recover hp"],
		"barrier": ["barrier", "grants a barrier", "negates up to"],
		"cooperative attack": ["cooperative attack", "increases own cooperative attack", "increase your cooperative attack"],
		"status ailment infliction rate up": ["status ailment infliction rate up", "increases the chance of success in inflicting status ailments", "increase the success rate of inflicting status ailments", "increases the chance of inflicting"],
		"debuff removal": ["debuff removal", "remove debuff", "removes debuff", "removes status ailments", "remove status ailment", "removes types of status ailments"],
		"buff removal from enemies": ["buff removal", "remove buff from enemies", "removes from enemies", "removes strengthening effects", "remove strengthening effect", "removes types of strengthening"],
		"revive": ["revive", "survive with", "survive with 1 hp"],
		"atk down": ["reduce the attack power", "attack power of one enemy", "reduces attack power", "reduce attack power"],
		"def down": ["reduce defense", "def down", "reduce the defense", "reduces defense power", "reduce defense power"],
		"skill power down": ["skill power down", "reduces skill power", "reduce skill power", "reduces the skill power"],
		"critical rate down": ["critical rate down", "reduce critical rate", "reduces critical rate"],
		"skill gauge down": ["skill gauge down", "reduce the skill gauge", "reduces skill gauge"],
		"accuracy down": ["accuracy down", "lower the accuracy", "reduces the hit rate"],
		"status ailment": ["status ailment", "poison", "paralyze", "confusion", "seal", "eroded", "inflict paralysis", "be poisoned", "inflicting status ailments", "inflict confusion", "poisoned for", "paralyze enemies", "seal skills"],
		"ailment resistance down": ["status ailment resistance down", "reduce status ailment resistance", "reduces status ailment resistance"],
		"hp-based": ["hp-based", "hp is", "when hp", "as your hp decreases", "the lower your hp", "when hp falls below", "below hp"],
		"when ally is ko'd": ["when ally is ko'd", "unable to fight", "ally is ko'd", "when an ally is unable", "when allies are unable", "ally is unable"],
		"on attack": ["on attack", "when attacking"],
		"on being hit": ["on being hit", "damage taken increases", "when receiving damage", "when you receive"],
		"start of battle": ["start of battle", "at the start of battle"],
		"start of turn": ["start of turn", "at the start of a turn", "start of enemy turn", "start of your turn", "at the start of the turn", "at start of turn", "at the end of the turn"],
		"end of turn": ["end of turn", "at the end of the turn"],
		"when skill gauge is max": ["when skill gauge is max", "when the skill gauge is maxed", "skill gauge is max"],
		"counterattack": ["counterattack"],
		"follow-up attack": ["follow-up attack", "follow up atk"],
		"preemptive attack": ["preemptive attack"],
		"increased taunt": ["increased taunt", "increases own chance of being targeted", "chance of being targeted increases", "increases your chance of being targeted"],
		"decreased taunt": ["decreased taunt"],
		"single enemy": ["single enemy", "one enemy", "a single enemy"],
		"multiple enemies": ["multiple enemies", "3 enemies", "2 enemies", "4 enemies"],
		"all enemies": ["all enemies"],
		"self": ["self", "own ", "your "],
		"all allies": ["all allies"],
		"allies of same attribute": ["allies of same attribute", "all wind attribute allies", "all water attribute allies"],
		"allies of specific attributes": ["specific attributes", "all light attribute allies", "all water attribute allies", "all fire attribute allies"],
		"all enemies-ability": ["all enemies"],
		"multiple enemies-ability": ["multiple enemies"],
		"single enemy-ability": ["single enemy", "one enemy"],
		"specific character synergy": ["specific character synergy", "formed in the party", "when clausolas is formed", "when rise is formed"],
		"attribute count synergy": ["team composition based on attribute count", "number of attributes", "when there are 5 or less", "if there are 3 or more", "number of living allies"]
	};

	// Cập nhật văn bản nút toggle
	function updateToggleButton() {
		if (!toggleOrderBtn) return;
		toggleOrderBtn.textContent = 'Thứ tự (' + currentDirection.toUpperCase() + ')';
	}
	updateToggleButton();

	if (filterForm && currentSort) {
		sortBtns.forEach(btn => {
			if (btn.dataset.sort === currentSort) {
				btn.classList.add('active');
			}
		});
	}

	if (preselectedTags.length > 0) {
		const escapeCss = value => {
			if (window.CSS && window.CSS.escape) {
				return window.CSS.escape(value);
			}
			return value.replace(/([ #;&,.+*~':"!^$[\]()=>|/@])/g, '\\$1');
		};
		preselectedTags.forEach(tag => {
			const checkbox = document.querySelector(`.advance-check[value="${escapeCss(tag)}"]`);
			if (checkbox) {
				checkbox.checked = true;
			}
		});
	}

	// Xử lý click vào unit card
	document.querySelectorAll('.unit-card').forEach(card => {
		card.addEventListener('click', function() {
			// Get unit name from card title or data attribute
			const unitName = this.querySelector('.card-title')?.textContent?.trim() || 
			                this.closest('.unit-item')?.dataset?.name || 
			                this.getAttribute('data-unit-name');
			
			if (!unitName) {
				// Fallback to index if name not available
				const unitIndex = this.getAttribute('data-unit-index');
				if (isComparing) {
					if (unitIndex === firstUnitIndex) {
						alert('Vui lòng chọn nhân vật khác để so sánh.');
						return;
					}
					showCompareDetails(firstUnitIndex, unitIndex);
					isComparing = false;
					compareMessage.style.display = 'none';
				} else {
					showUnitDetail(unitIndex);
				}
				return;
			}
			
			// Find unit in allUnits by name
			const unitIndex = allUnits.findIndex(u => u.name === unitName);
			if (unitIndex === -1) {
				console.error('Unit not found:', unitName);
				return;
			}
			
			if (isComparing) {
				if (unitIndex === firstUnitIndex) {
					alert('Vui lòng chọn nhân vật khác để so sánh.');
					return;
				}
				showCompareDetails(firstUnitIndex, unitIndex);
				isComparing = false;
				compareMessage.style.display = 'none';
			} else {
				showUnitDetail(unitIndex);
			}
		});
	});

	function showUnitDetail(unitIndex) {
		const unit = allUnits[unitIndex];
		if (!unit) return;

		// Set modal size to lg
		modalDialog.classList.remove('modal-xl');
		modalDialog.classList.add('modal-lg');

		// Chuyển sang chế độ single view
		document.getElementById('single-view').style.display = 'block';
		document.getElementById('compare-view').style.display = 'none';
		document.getElementById('unitDetailModalLabel').textContent = 'Character Details';

		// Xử lý ảnh - sử dụng context path và fallback
		const imgElement = document.getElementById('detail-img');
		const fallbackElement = document.getElementById('detail-fallback-image');
		const fallbackText = document.getElementById('detail-fallback-text');

		// Nếu imgLink đã là URL Cloudinary, dùng trực tiếp; nếu không thì thêm prefix /assets/
		const imageUrl = (unit.imgLink && (unit.imgLink.startsWith('http://') || unit.imgLink.startsWith('https://'))) 
			? unit.imgLink 
			: contextPath + '/assets/' + (unit.isSsr ? 'ssr' : 'sr') + '/' + unit.imgLink;
		imgElement.src = imageUrl;
		imgElement.style.display = 'block';
		fallbackElement.style.display = 'none';

		// Set fallback text
		fallbackText.textContent = unit.name.substring(0, 2);

		// Cập nhật thông tin cơ bản
		document.getElementById('detail-name').textContent = unit.name;
		document.getElementById('detail-cv').textContent = unit.cv;
		document.getElementById('detail-hp').textContent = unit.maxHp;
		document.getElementById('detail-atk').textContent = unit.maxAtk;
		document.getElementById('detail-def').textContent = unit.maxDef;

		// Cập nhật badge rarity và attribute image
		const rarityBadge = document.getElementById('detail-rarity');
		rarityBadge.textContent = unit.isSsr ? 'SSR' : 'SR';
		rarityBadge.className = 'badge ' + (unit.isSsr ? 'bg-warning text-dark' : 'bg-secondary');

		const attrImg = document.getElementById('detail-attribute-img');
		attrImg.src = contextPath + '/assets/elements/' + unit.attribute.toLowerCase() + '.png';
		attrImg.alt = unit.attribute;

		// Cập nhật các khả năng (chỉ hiển thị nếu có giá trị)
		document.getElementById('detail-skill').textContent = unit.skill || 'No information';
		document.getElementById('detail-abi1').textContent = unit.abi1 || 'No information';
		document.getElementById('detail-abi2').textContent = unit.abi2 || 'No information';
		document.getElementById('detail-spAbi').textContent = unit.spAbi || 'No information';

		// Xử lý các khả năng thức tỉnh (awkn) - chỉ hiển thị khi có giá trị
		const awknContainer = document.getElementById('awkn-sections');
		awknContainer.innerHTML = '';

		if (unit.awkn1) {
			addAwknSection(awknContainer, 'Awakening Ability 1', unit.awkn1);
		}
		if (unit.awkn2) {
			addAwknSection(awknContainer, 'Awakening Ability 2', unit.awkn2);
		}
		if (unit.awkn3) {
			addAwknSection(awknContainer, 'Awakening Ability 3', unit.awkn3);
		}
		
		// Đảm bảo awkn-sections có class accordion nếu có awakening abilities
		if (awknContainer.children.length > 0 && !awknContainer.classList.contains('accordion')) {
			awknContainer.classList.add('accordion');
		}

		// Hiển thị modal
		unitDetailModal.show();
	}

	function showCompareDetails(unitIndex1, unitIndex2) {
		const unit1 = allUnits[unitIndex1];
		const unit2 = allUnits[unitIndex2];

		// Set modal size to xl
		modalDialog.classList.remove('modal-md');
		modalDialog.classList.add('modal-xl');

		// Chuyển sang chế độ compare view
		document.getElementById('single-view').style.display = 'none';
		document.getElementById('compare-view').style.display = 'flex';
		document.getElementById('unitDetailModalLabel').textContent = 'Compare Characters';

		// Cập nhật cho unit 1
		updateCompareUnit(unit1, 1);
		// Cập nhật cho unit 2
		updateCompareUnit(unit2, 2);

		unitDetailModal.show();
	}

	function updateCompareUnit(unit, num) {
		// Ảnh
		const imgElement = document.getElementById('compare-img' + num);
		const fallbackElement = document.getElementById('compare-fallback' + num);
		const fallbackText = document.getElementById('compare-fallback-text' + num);

		// Nếu imgLink đã là URL Cloudinary, dùng trực tiếp; nếu không thì thêm prefix /assets/
		const imageUrl = (unit.imgLink && (unit.imgLink.startsWith('http://') || unit.imgLink.startsWith('https://'))) 
			? unit.imgLink 
			: contextPath + '/assets/' + (unit.isSsr ? 'ssr' : 'sr') + '/' + unit.imgLink;
		imgElement.src = imageUrl;
		imgElement.style.display = 'block';
		fallbackElement.style.display = 'none';
		fallbackText.textContent = unit.name.substring(0, 2);

		// Thông tin cơ bản
		document.getElementById('compare-name' + num).textContent = unit.name;
		document.getElementById('compare-cv' + num).textContent = unit.cv;
		document.getElementById('compare-hp' + num).textContent = unit.maxHp;
		document.getElementById('compare-atk' + num).textContent = unit.maxAtk;
		document.getElementById('compare-def' + num).textContent = unit.maxDef;

		// Badge
		const rarityBadge = document.getElementById('compare-rarity' + num);
		rarityBadge.textContent = unit.isSsr ? 'SSR' : 'SR';
		rarityBadge.className = 'badge ' + (unit.isSsr ? 'bg-warning text-dark' : 'bg-secondary');

		const attrImg = document.getElementById('compare-attribute-img' + num);
		attrImg.src = contextPath + '/assets/elements/' + unit.attribute.toLowerCase() + '.png';
		attrImg.alt = unit.attribute;

		// Khả năng
		document.getElementById('compare-skill' + num).textContent = unit.skill || 'No information';
		document.getElementById('compare-abi1' + num).textContent = unit.abi1 || 'No information';
		document.getElementById('compare-abi2' + num).textContent = unit.abi2 || 'No information';
		document.getElementById('compare-spAbi' + num).textContent = unit.spAbi || 'No information';

		// Awakening
		const awknContainer = document.getElementById('compare-awkn' + num);
		awknContainer.innerHTML = '';
		if (unit.awkn1) {
			addAwknSection(awknContainer, 'Awakening Ability 1', unit.awkn1);
		}
		if (unit.awkn2) {
			addAwknSection(awknContainer, 'Awakening Ability 2', unit.awkn2);
		}
		if (unit.awkn3) {
			addAwknSection(awknContainer, 'Awakening Ability 3', unit.awkn3);
		}
	}

	function addAwknSection(container, title, content) {
		// Tạo accordion item cho awakening ability
		const accordionItem = document.createElement('div');
		accordionItem.className = 'accordion-item';
		
		const accordionHeader = document.createElement('h2');
		accordionHeader.className = 'accordion-header';
		
		const button = document.createElement('button');
		button.className = 'accordion-button collapsed';
		button.type = 'button';
		button.setAttribute('data-bs-toggle', 'collapse');
		const collapseId = 'collapse' + title.replace(/\s+/g, '') + Date.now() + Math.random().toString(36).substr(2, 9);
		button.setAttribute('data-bs-target', '#' + collapseId);
		button.innerHTML = '<strong>' + title + '</strong>';
		
		accordionHeader.appendChild(button);
		
		const collapse = document.createElement('div');
		collapse.id = collapseId;
		collapse.className = 'accordion-collapse collapse';
		// Nếu container có id là awkn-sections, dùng chính nó làm parent (nếu có class accordion), nếu không thì dùng abilitiesAccordion
		let parentId = '#abilitiesAccordion';
		if (container.id === 'awkn-sections' && container.classList.contains('accordion')) {
			parentId = '#' + container.id;
		}
		collapse.setAttribute('data-bs-parent', parentId);
		
		const accordionBody = document.createElement('div');
		accordionBody.className = 'accordion-body p-0';

		const contentDiv = document.createElement('div');
		contentDiv.className = 'ability-content';
		contentDiv.textContent = content;

		accordionBody.appendChild(contentDiv);
		collapse.appendChild(accordionBody);
		
		accordionItem.appendChild(accordionHeader);
		accordionItem.appendChild(collapse);
		
		container.appendChild(accordionItem);
	}

	// Xử lý compare button
	compareBtn.addEventListener('click', function() {
		firstUnitIndex = allUnits.findIndex(u => u.name === document.getElementById('detail-name').textContent);
		isComparing = true;
		unitDetailModal.hide();
		compareMessage.style.display = 'block';
	});

	// Hủy compare
	cancelCompare.addEventListener('click', function() {
		isComparing = false;
		compareMessage.style.display = 'none';
		firstUnitIndex = null;
	});

	// Áp dụng bộ lọc nâng cao - submit form
	if (applyAdvanceFilter) {
		applyAdvanceFilter.addEventListener('click', function() {
			if (filterForm && advancedTagsContainer) {
				advancedTagsContainer.innerHTML = '';
				document.querySelectorAll('.advance-check:checked').forEach(checkbox => {
					const hiddenInput = document.createElement('input');
					hiddenInput.type = 'hidden';
					hiddenInput.name = 'tags[]';
					hiddenInput.value = checkbox.value;
					advancedTagsContainer.appendChild(hiddenInput);
				});
				removePageParam();
				filterForm.submit();
			}
		});
	}

	function applyFiltersAndSort() {
		// Client-side filtering for sort only (server handles filter)
		// Get character filter value from input text field (if exists) or select dropdown
		const charFilterInput = document.getElementById('char-filter-input');
		const selectedChar = charFilterInput ? charFilterInput.value.trim().toLowerCase() : (charFilter ? charFilter.value : 'all');
		const selectedAttr = attrFilter ? attrFilter.value : 'all';
		const selectedRarityRadio = document.querySelector('input[name="rarity"]:checked') || document.querySelector('input[name="rarity-filter"]:checked');
		const selectedRarity = selectedRarityRadio ? selectedRarityRadio.value : 'all';
		const cvValue = cvFilter ? cvFilter.value.toLowerCase() : 'all';

		let visibleItems = Array.from(unitItems).filter(item => {
			const baseName = item.dataset.name ? item.dataset.name.toLowerCase() : '';
			const attribute = item.dataset.attribute || '';
			const rarity = item.dataset.rarity || '';
			const cv = item.dataset.cv ? item.dataset.cv.toLowerCase() : '';
			const unitIndex = item.querySelector('.unit-card') ? item.querySelector('.unit-card').dataset.unitIndex : null;
			
			// Check if unit exists in allUnits
			if (unitIndex === null || !allUnits || !allUnits[unitIndex]) {
				return false;
			}
			
			const unit = allUnits[unitIndex];

			// Character name match: support partial match from input field
			const charMatch = selectedChar === '' || selectedChar === 'all' || baseName.includes(selectedChar) || baseName === selectedChar;
			
			// Attribute match
			const attrMatch = selectedAttr === 'all' || attribute === selectedAttr;
			
			// Rarity match
			const rarityMatch = selectedRarity === 'all' || rarity === selectedRarity;
			
			// CV match
			const cvMatch = cvValue === 'all' || cv === cvValue;

			// Advanced filter tags match
			let tagMatch = true;
			if (selectedTags.length > 0 && unit) {
				const abilities = [unit.skill, unit.abi1, unit.abi2, unit.spAbi, unit.awkn1, unit.awkn2, unit.awkn3]
					.filter(ability => ability) // Lọc bỏ undefined/null
					.join(' ')
					.toLowerCase();
				tagMatch = selectedTags.some(tag => {
					const keywords = tagKeywords[tag] || [tag];
					return keywords.some(kw => abilities.includes(kw.toLowerCase()));
				});
			}

			return charMatch && attrMatch && rarityMatch && cvMatch && tagMatch;
		});

		// Áp dụng sort nếu có
		if (currentSort) {
			visibleItems.sort((a, b) => {
				const valA = parseInt(a.dataset[currentSort], 10);
				const valB = parseInt(b.dataset[currentSort], 10);
				return currentDirection === 'desc' ? valB - valA : valA - valB;
			});
		}

		// Ẩn tất cả items trước
		unitItems.forEach(item => {
			item.style.display = 'none';
		});

		// Hiển thị visible items theo thứ tự mới
		visibleItems.forEach(item => {
			item.style.display = '';
			if (container) {
				container.appendChild(item);
			}
		});
	}

	function resetSort() {
		currentSort = null;
		currentDirection = 'desc';
		sortBtns.forEach(b => b.classList.remove('active'));
		updateToggleButton();
	}

	// Lắng nghe sự kiện thay đổi trên các bộ lọc - Submit form để filter server-side
	if (filterForm) {
		// Server-side filtering: submit form when filters change
		const submitFilter = function() {
			// Remove page param to reset to page 1 when filtering
			const pageInput = filterForm.querySelector('input[name="page"]');
			if (pageInput) pageInput.remove();
			filterForm.submit();
		};
		
		charFilter.addEventListener('change', submitFilter);
		attrFilter.addEventListener('change', submitFilter);
		cvFilter.addEventListener('change', submitFilter);
		rarityRadios.forEach(radio => radio.addEventListener('change', submitFilter));
	} else {
		// Fallback to client-side filtering if no form (backward compatibility)
		charFilter?.addEventListener('change', applyFiltersAndSort);
		attrFilter?.addEventListener('change', applyFiltersAndSort);
		cvFilter?.addEventListener('change', applyFiltersAndSort);
		rarityRadios.forEach(radio => radio.addEventListener('change', applyFiltersAndSort));
	}

	const removePageParam = () => {
		if (!filterForm) return;
		const pageInput = filterForm.querySelector('input[name="page"]');
		if (pageInput) pageInput.remove();
	};

	// Lắng nghe sự kiện click trên các nút sắp xếp
	sortBtns.forEach(btn => {
		btn.addEventListener('click', function() {
			const sortBy = this.dataset.sort;
			if (filterForm && sortInput && orderInput) {
				if (currentSort === sortBy) {
					currentDirection = currentDirection === 'desc' ? 'asc' : 'desc';
				} else {
					currentSort = sortBy;
					currentDirection = 'desc';
				}
				sortInput.value = sortBy;
				orderInput.value = currentDirection;
				updateToggleButton();
				removePageParam();
				filterForm.submit();
			} else {
				if (currentSort === sortBy) {
					resetSort();
				} else {
					sortBtns.forEach(b => b.classList.remove('active'));
					this.classList.add('active');
					currentSort = sortBy;
					currentDirection = 'desc';
					updateToggleButton();
				}
				applyFiltersAndSort();
			}
		});
	});

	// Toggle order button
	if (toggleOrderBtn) {
		toggleOrderBtn.addEventListener('click', function() {
			if (filterForm && sortInput && orderInput && currentSort) {
				currentDirection = currentDirection === 'desc' ? 'asc' : 'desc';
				orderInput.value = currentDirection;
				updateToggleButton();
				removePageParam();
				filterForm.submit();
			} else if (currentSort) {
				currentDirection = currentDirection === 'desc' ? 'asc' : 'desc';
				updateToggleButton();
				applyFiltersAndSort();
			}
		});
	}

	// Lắng nghe sự kiện click trên nút reset
	resetBtn.addEventListener('click', function() {
		const filterForm = document.getElementById('filter-form');
		if (filterForm) {
			// Server-side: redirect to page without filter params
			window.location.href = window.location.pathname;
		} else {
			// Client-side fallback
			charFilter.value = 'all';
			attrFilter.value = 'all';
			cvFilter.value = 'all';
			document.getElementById('rarity-all').checked = true;
			selectedTags = [];
			document.querySelectorAll('.advance-check').forEach(checkbox => checkbox.checked = false);
			resetSort();

			// Đưa về thứ tự ban đầu và hiển thị tất cả
			const originalOrder = Array.from(unitItems);
			while (container.firstChild) {
				container.removeChild(container.firstChild);
			}
			originalOrder.forEach(item => {
				item.style.display = '';
				container.appendChild(item);
			});
		}
	});

	// Server đã xử lý filter/sort; client-side fallback chỉ dùng khi không có form
});