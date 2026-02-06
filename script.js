/* ============================================
   BIG DATA ARCHITECTURE - JAVASCRIPT
   Editable & Draggable Features
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    initEditMode();
    initDragAndDrop();
    initContextMenu();
    initComments();
    initDetailModal();
    initSaveLoad();
    initExport();
    initScreenshotGuide();
    setCurrentDate();
});

// ============================================
// GLOBAL STATE
// ============================================
let isEditMode = false;
let draggedElement = null;
let currentContextTarget = null;

// ============================================
// EDIT MODE
// ============================================
function initEditMode() {
    const toggleBtn = document.getElementById('toggleEdit');
    const editIndicator = document.getElementById('editIndicator');
    const editables = document.querySelectorAll('.editable');

    toggleBtn.addEventListener('click', () => {
        isEditMode = !isEditMode;
        document.body.classList.toggle('edit-mode', isEditMode);
        editIndicator.classList.toggle('active', isEditMode);
        toggleBtn.classList.toggle('active', isEditMode);

        // Update button text
        toggleBtn.querySelector('span:last-child').textContent = isEditMode ? 'Exit Edit' : 'Edit Mode';

        // Make elements editable/non-editable
        editables.forEach(el => {
            if (isEditMode) {
                el.setAttribute('contenteditable', 'true');
                el.setAttribute('spellcheck', 'false');
            } else {
                el.removeAttribute('contenteditable');
            }
        });

        showNotification(
            isEditMode ? '✏️ Edit Mode Enabled' : '✅ Edit Mode Disabled',
            isEditMode ? 'Click on any text to edit. Drag cards to reorder.' : 'Changes are preserved.'
        );
    });

    // Handle Enter key in editable elements
    editables.forEach(el => {
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                el.blur();
            }
            // Escape key to cancel editing
            if (e.key === 'Escape') {
                el.blur();
            }
        });

        // Prevent empty content
        el.addEventListener('blur', () => {
            if (el.textContent.trim() === '') {
                el.textContent = el.dataset.placeholder || 'Text';
            }
        });
    });
}

// ============================================
// DRAG AND DROP
// ============================================
function initDragAndDrop() {
    const draggables = document.querySelectorAll('.draggable');
    const sortables = document.querySelectorAll('.sortable');

    draggables.forEach(draggable => {
        draggable.setAttribute('draggable', 'true');

        draggable.addEventListener('dragstart', handleDragStart);
        draggable.addEventListener('dragend', handleDragEnd);
    });

    sortables.forEach(sortable => {
        sortable.addEventListener('dragover', handleDragOver);
        sortable.addEventListener('dragenter', handleDragEnter);
        sortable.addEventListener('dragleave', handleDragLeave);
        sortable.addEventListener('drop', handleDrop);
    });

    // Also allow dropping on governance grid
    const govGrid = document.querySelector('.governance-grid');
    if (govGrid) {
        govGrid.addEventListener('dragover', handleDragOver);
        govGrid.addEventListener('dragenter', handleDragEnter);
        govGrid.addEventListener('dragleave', handleDragLeave);
        govGrid.addEventListener('drop', handleDrop);
    }
}

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.outerHTML);

    // Add visual feedback to all sortable containers
    document.querySelectorAll('.sortable, .governance-grid').forEach(container => {
        container.classList.add('drag-active');
    });
}

function handleDragEnd(e) {
    this.classList.remove('dragging');

    // Remove visual feedback
    document.querySelectorAll('.sortable, .governance-grid').forEach(container => {
        container.classList.remove('drag-active');
    });

    document.querySelectorAll('.card, .gov-card').forEach(card => {
        card.classList.remove('drag-over');
    });

    draggedElement = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const afterElement = getDragAfterElement(this, e.clientY);
    const dragging = document.querySelector('.dragging');

    if (dragging) {
        if (afterElement == null) {
            this.appendChild(dragging);
        } else {
            this.insertBefore(dragging, afterElement);
        }
    }
}

function handleDragEnter(e) {
    e.preventDefault();
    this.classList.add('drag-over');
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');

    if (draggedElement) {
        showNotification('✅ Moved', 'Card position updated');
    }
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.draggable:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// ============================================
// CONTEXT MENU
// ============================================
function initContextMenu() {
    const contextMenu = document.getElementById('contextMenu');

    // Right-click on cards
    document.querySelectorAll('.card, .gov-card, .medallion').forEach(card => {
        card.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            currentContextTarget = card;
            showContextMenu(e.clientX, e.clientY);
        });
    });

    // Handle context menu actions
    document.querySelectorAll('.context-item').forEach(item => {
        item.addEventListener('click', () => {
            const action = item.dataset.action;
            handleContextAction(action, currentContextTarget);
            hideContextMenu();
        });
    });

    // Hide context menu on click outside
    document.addEventListener('click', (e) => {
        if (!contextMenu.contains(e.target)) {
            hideContextMenu();
        }
    });

    // Hide on scroll
    document.addEventListener('scroll', hideContextMenu);
}

function showContextMenu(x, y) {
    const contextMenu = document.getElementById('contextMenu');
    contextMenu.style.left = `${x}px`;
    contextMenu.style.top = `${y}px`;
    contextMenu.classList.add('active');
}

function hideContextMenu() {
    const contextMenu = document.getElementById('contextMenu');
    contextMenu.classList.remove('active');
    currentContextTarget = null;
}

function handleContextAction(action, target) {
    if (!target) return;

    switch (action) {
        case 'edit':
            // Focus the first editable element in the target
            const firstEditable = target.querySelector('.editable');
            if (firstEditable) {
                firstEditable.focus();
                document.execCommand('selectAll', false, null);
            }
            break;

        case 'duplicate':
            const clone = target.cloneNode(true);
            clone.classList.remove('dragging');
            target.parentNode.insertBefore(clone, target.nextSibling);

            // Re-initialize drag for the clone
            clone.setAttribute('draggable', 'true');
            clone.addEventListener('dragstart', handleDragStart);
            clone.addEventListener('dragend', handleDragEnd);

            showNotification('📋 Duplicated', 'Card has been duplicated');
            break;

        case 'delete':
            if (confirm('Are you sure you want to delete this item?')) {
                target.remove();
                showNotification('🗑️ Deleted', 'Item has been removed');
            }
            break;

        case 'addItem':
            const cardContent = target.querySelector('.card-content');
            if (cardContent) {
                const newItem = document.createElement('div');
                newItem.className = 'item editable-item';
                newItem.innerHTML = `
                    <span class="item-icon">📌</span>
                    <span class="editable" contenteditable="true">New Item</span>
                `;
                cardContent.appendChild(newItem);
                newItem.querySelector('.editable').focus();
                showNotification('➕ Added', 'New item added to card');
            }
            break;

        case 'addComment':
            addCommentToCard(target);
            break;

        case 'viewDetail':
            showDetailModal(target);
            break;

        case 'changeColor':
            showColorPicker(target);
            break;
    }
}

function showColorPicker(target) {
    const colors = [
        '#2196f3', '#4caf50', '#ff9800', '#f44336',
        '#9c27b0', '#00bcd4', '#ffeb3b', '#795548'
    ];

    const picker = document.createElement('div');
    picker.className = 'color-picker';
    picker.style.cssText = `
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        background: #1c2430;
        padding: 1rem;
        border-radius: 12px;
        border: 1px solid #2d3740;
        box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        z-index: 1001;
        display: flex;
        gap: 0.5rem;
    `;

    colors.forEach(color => {
        const colorBtn = document.createElement('button');
        colorBtn.style.cssText = `
            width: 32px;
            height: 32px;
            background: ${color};
            border: 2px solid transparent;
            border-radius: 50%;
            cursor: pointer;
            transition: transform 0.15s;
        `;
        colorBtn.addEventListener('click', () => {
            target.style.borderColor = color;
            target.style.background = `linear-gradient(135deg, ${color}10 0%, #1c2430 100%)`;
            picker.remove();
            showNotification('🎨 Color Changed', 'Card color has been updated');
        });
        colorBtn.addEventListener('mouseenter', () => {
            colorBtn.style.transform = 'scale(1.2)';
        });
        colorBtn.addEventListener('mouseleave', () => {
            colorBtn.style.transform = 'scale(1)';
        });
        picker.appendChild(colorBtn);
    });

    document.body.appendChild(picker);

    // Close on click outside
    const closeHandler = (e) => {
        if (!picker.contains(e.target)) {
            picker.remove();
            document.removeEventListener('click', closeHandler);
        }
    };
    setTimeout(() => {
        document.addEventListener('click', closeHandler);
    }, 100);
}

// ============================================
// SAVE & LOAD
// ============================================
function initSaveLoad() {
    const saveBtn = document.getElementById('saveLayout');
    const resetBtn = document.getElementById('resetLayout');

    saveBtn.addEventListener('click', saveLayout);
    resetBtn.addEventListener('click', resetLayout);

    // Auto-load saved layout
    loadLayout();
}

function saveLayout() {
    const canvas = document.getElementById('canvas');
    const layoutData = {
        html: canvas.innerHTML,
        timestamp: new Date().toISOString()
    };

    localStorage.setItem('architectureLayout', JSON.stringify(layoutData));
    showNotification('💾 Saved', 'Layout has been saved to browser storage');
}

function loadLayout() {
    const saved = localStorage.getItem('architectureLayout');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            const canvas = document.getElementById('canvas');
            canvas.innerHTML = data.html;

            // Re-initialize all functionality
            reinitializeAll();

            console.log('Layout loaded from:', data.timestamp);
        } catch (e) {
            console.error('Failed to load layout:', e);
        }
    }
}

function resetLayout() {
    if (confirm('Are you sure you want to reset to the default layout? This will clear all your changes.')) {
        localStorage.removeItem('architectureLayout');
        location.reload();
    }
}

function reinitializeAll() {
    // Re-init draggables
    const draggables = document.querySelectorAll('.draggable');
    draggables.forEach(draggable => {
        draggable.setAttribute('draggable', 'true');
        draggable.addEventListener('dragstart', handleDragStart);
        draggable.addEventListener('dragend', handleDragEnd);
    });

    // Re-init context menu for cards
    document.querySelectorAll('.card, .gov-card, .medallion').forEach(card => {
        card.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            currentContextTarget = card;
            showContextMenu(e.clientX, e.clientY);
        });
    });

    // Re-init editables
    const editables = document.querySelectorAll('.editable');
    editables.forEach(el => {
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                el.blur();
            }
            if (e.key === 'Escape') {
                el.blur();
            }
        });
        el.addEventListener('blur', () => {
            if (el.textContent.trim() === '') {
                el.textContent = el.dataset.placeholder || 'Text';
            }
        });
    });

    // Re-init comments
    document.querySelectorAll('.btn-add-comment').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.card') || btn.closest('.gov-card');
            if (card) {
                addCommentToCard(card);
            }
        });
    });

    initDeleteCommentButtons();
}

// ============================================
// EXPORT
// ============================================
function initExport() {
    const exportBtn = document.getElementById('exportBtn');

    exportBtn.addEventListener('click', () => {
        showNotification('📷 Export', 'Use browser print (Ctrl+P) to save as PDF or use a screenshot tool');

        // Alternative: Trigger print dialog
        // window.print();
    });
}

// ============================================
// DETAIL MODAL
// ============================================
function initDetailModal() {
    const modal = document.getElementById('detailModal');
    const closeBtn = document.getElementById('modalClose');
    const closeBtnFooter = document.getElementById('modalCloseBtn');

    // Close modal handlers
    closeBtn.addEventListener('click', hideDetailModal);
    closeBtnFooter.addEventListener('click', hideDetailModal);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            hideDetailModal();
        }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            hideDetailModal();
        }
    });

    // Make cards clickable (double-click to view details)
    document.querySelectorAll('.card, .gov-card').forEach(card => {
        card.classList.add('clickable');
        card.addEventListener('dblclick', (e) => {
            if (!isEditMode) {
                showDetailModal(card);
            }
        });
    });
}

function showDetailModal(card) {
    const modal = document.getElementById('detailModal');
    const modalIcon = document.getElementById('modalIcon');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');

    // Get card info
    const cardIcon = card.querySelector('.card-icon, .gov-icon');
    const cardTitle = card.querySelector('h4, .medal-name');
    const cardText = cardTitle ? cardTitle.textContent.trim().toLowerCase() : '';

    // Set modal header
    modalIcon.textContent = cardIcon ? cardIcon.textContent : '📦';
    modalTitle.textContent = cardTitle ? cardTitle.textContent.trim() : 'Component Details';

    // Determine which mockup to show
    let mockupId = 'mockup-generic';

    if (cardText.includes('orchestr') || cardText.includes('airflow') || cardText.includes('composer')) {
        mockupId = 'mockup-orchestration';
    } else if (cardText.includes('monitor') || cardText.includes('logging')) {
        mockupId = 'mockup-monitoring';
    } else if (cardText.includes('bigquery') || cardText.includes('warehouse') || cardText.includes('dataset')) {
        mockupId = 'mockup-bigquery';
    } else if (cardText.includes('ml') || cardText.includes('vertex') || cardText.includes('model') || cardText.includes('ai')) {
        mockupId = 'mockup-ml';
    } else if (cardText.includes('catalog') || cardText.includes('dataplex') || cardText.includes('lineage') || cardText.includes('metadata')) {
        mockupId = 'mockup-catalog';
    } else if (cardText.includes('security') || cardText.includes('iam') || cardText.includes('kms') || cardText.includes('vpc')) {
        mockupId = 'mockup-security';
    }

    // Load mockup template
    const template = document.getElementById(mockupId);
    if (template) {
        modalBody.innerHTML = '';
        modalBody.appendChild(template.content.cloneNode(true));
    } else {
        // Fallback to generic mockup with card info
        const genericTemplate = document.getElementById('mockup-generic');
        if (genericTemplate) {
            modalBody.innerHTML = '';
            const content = genericTemplate.content.cloneNode(true);

            // Update generic template with card info
            const genericIcon = content.querySelector('#genericIcon');
            const genericTitle = content.querySelector('#genericTitle');
            const genericDesc = content.querySelector('#genericDesc');

            if (genericIcon) genericIcon.textContent = cardIcon ? cardIcon.textContent : '📦';
            if (genericTitle) genericTitle.textContent = cardTitle ? cardTitle.textContent.trim() : 'Component';
            if (genericDesc) genericDesc.textContent = getCardDescription(card);

            modalBody.appendChild(content);
        }
    }

    // Show modal
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideDetailModal() {
    const modal = document.getElementById('detailModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

function getCardDescription(card) {
    // Try to get description from card content
    const items = card.querySelectorAll('.item .editable, .editable p');
    if (items.length > 0) {
        const itemTexts = Array.from(items).slice(0, 3).map(el => el.textContent.trim());
        return `Contains: ${itemTexts.join(', ')}`;
    }

    const protocol = card.querySelector('.protocol');
    if (protocol) {
        return protocol.textContent.trim();
    }

    return 'This component is part of the Big Data Architecture.';
}

// ============================================
// COMMENTS MANAGEMENT
// ============================================
function initComments() {
    // Initialize add comment buttons
    document.querySelectorAll('.btn-add-comment').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.card') || btn.closest('.gov-card');
            if (card) {
                addCommentToCard(card);
            }
        });
    });

    // Initialize delete comment buttons (for existing comments)
    initDeleteCommentButtons();
}

function addCommentToCard(card) {
    let commentsSection = card.querySelector('.card-comments');

    // If no comments section exists, create one
    if (!commentsSection) {
        commentsSection = document.createElement('div');
        commentsSection.className = 'card-comments';
        commentsSection.innerHTML = `
            <div class="comments-header">
                <span class="comments-icon">💬</span>
                <span>Comments</span>
                <button class="btn-add-comment" title="Add Comment">+</button>
            </div>
            <div class="comments-list"></div>
        `;
        card.appendChild(commentsSection);

        // Add event listener to the new button
        commentsSection.querySelector('.btn-add-comment').addEventListener('click', (e) => {
            e.stopPropagation();
            addCommentToCard(card);
        });
    }

    const commentsList = commentsSection.querySelector('.comments-list');

    // Create new comment
    const newComment = document.createElement('div');
    newComment.className = 'comment-item';
    newComment.innerHTML = `
        <span class="comment-text editable" contenteditable="true">New comment...</span>
        <button class="btn-delete-comment" title="Delete Comment">×</button>
    `;

    commentsList.appendChild(newComment);

    // Focus the new comment for editing
    const commentText = newComment.querySelector('.comment-text');
    commentText.focus();
    document.execCommand('selectAll', false, null);

    // Add delete functionality
    newComment.querySelector('.btn-delete-comment').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteComment(newComment);
    });

    // Handle Enter key
    commentText.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commentText.blur();
        }
    });

    showNotification('💬 Comment Added', 'Click to edit the comment');
}

function deleteComment(commentItem) {
    if (confirm('Delete this comment?')) {
        commentItem.remove();
        showNotification('🗑️ Comment Deleted', 'Comment has been removed');
    }
}

function initDeleteCommentButtons() {
    document.querySelectorAll('.btn-delete-comment').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const comment = btn.closest('.comment-item');
            if (comment) {
                deleteComment(comment);
            }
        });
    });
}

// ============================================
// NOTIFICATIONS
// ============================================
function showNotification(title, message) {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <div class="notif-title">${title}</div>
        <div class="notif-message">${message}</div>
    `;

    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #1c2430 0%, #242b33 100%);
        border: 1px solid #4285f4;
        border-radius: 12px;
        padding: 1rem 1.5rem;
        max-width: 300px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(66, 133, 244, 0.3);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add notification animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .notif-title {
        font-weight: 600;
        font-size: 0.875rem;
        margin-bottom: 0.25rem;
        color: #4285f4;
    }
    
    .notif-message {
        font-size: 0.75rem;
        color: #8b949e;
    }
    
    .btn-action.active {
        background: #4285f4;
        color: white;
        border-color: #4285f4;
    }
`;
document.head.appendChild(style);

// ============================================
// UTILITIES
// ============================================
function setCurrentDate() {
    const dateEl = document.getElementById('currentDate');
    if (dateEl) {
        const now = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = now.toLocaleDateString('th-TH', options);
    }
}

// ============================================
// KEYBOARD SHORTCUTS
// ============================================
document.addEventListener('keydown', (e) => {
    // Ctrl+E: Toggle Edit Mode
    if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        document.getElementById('toggleEdit').click();
    }

    // Ctrl+S: Save
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveLayout();
    }

    // Escape: Exit edit mode
    if (e.key === 'Escape' && isEditMode) {
        document.getElementById('toggleEdit').click();
    }
});

// ============================================
// ADD NEW CARD FUNCTIONALITY
// ============================================
function addNewCard(container) {
    const newCard = document.createElement('div');
    newCard.className = 'card draggable';
    newCard.setAttribute('draggable', 'true');
    newCard.innerHTML = `
        <div class="card-header">
            <span class="card-icon">📦</span>
            <h4 class="editable" contenteditable="true">New Card Title</h4>
        </div>
        <div class="card-content">
            <div class="item editable-item">
                <span class="item-icon">📌</span>
                <span class="editable" contenteditable="true">New Item</span>
            </div>
        </div>
    `;

    container.appendChild(newCard);

    // Initialize drag for new card
    newCard.addEventListener('dragstart', handleDragStart);
    newCard.addEventListener('dragend', handleDragEnd);
    newCard.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        currentContextTarget = newCard;
        showContextMenu(e.clientX, e.clientY);
    });

    // Focus the title
    newCard.querySelector('h4.editable').focus();

    showNotification('➕ Card Added', 'New card created. Click title to edit.');
}

// Double-click on empty sortable area to add new card
document.querySelectorAll('.sortable').forEach(sortable => {
    sortable.addEventListener('dblclick', (e) => {
        if (e.target === sortable && isEditMode) {
            addNewCard(sortable);
        }
    });
});

console.log('🎨 Architecture Diagram loaded successfully!');
console.log('📌 Keyboard shortcuts:');
console.log('   Ctrl+E: Toggle Edit Mode');
console.log('   Ctrl+S: Save Layout');
console.log('   Escape: Exit Edit Mode');
console.log('');
console.log('💡 Tips:');
console.log('   - Click "Edit Mode" to enable text editing');
console.log('   - Right-click cards for more options');
console.log('   - Drag cards to reorder them');
console.log('   - Double-click empty area (in edit mode) to add new card');

// ============================================
// SCREENSHOT GUIDE MODAL
// ============================================
function initScreenshotGuide() {
    const guideBtn = document.getElementById('screenshotGuideBtn');
    const modal = document.getElementById('screenshotModal');
    const closeBtn = document.getElementById('screenshotModalClose');
    const closeBtnFooter = document.getElementById('screenshotModalCloseBtn');

    if (!guideBtn || !modal) return;

    // Open modal
    guideBtn.addEventListener('click', () => {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    // Close modal handlers
    const closeModal = () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (closeBtnFooter) closeBtnFooter.addEventListener('click', closeModal);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });

    // Hover effects for install buttons
    modal.querySelectorAll('a[href*="chrome.google.com"]').forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            btn.style.transform = 'scale(1.02)';
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = 'scale(1)';
        });
    });
}

