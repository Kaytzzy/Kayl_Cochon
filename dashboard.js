// --- PAGE SWITCHING LOGIC ---
function switchPage(pageId, element) {
    // Hide all pages
    document.querySelectorAll('.page-section').forEach(page => {
        page.classList.remove('active');
        page.style.display = 'none';
    });
    
    // Show the selected page
    const target = document.getElementById(pageId);
    if(target) {
        target.classList.add('active');
        target.style.display = 'block';
    }
    
    // Update sidebar active state
    document.querySelectorAll('.sidebar-nav a').forEach(link => link.classList.remove('active'));
    if (element) {
        element.classList.add('active');
    }
}

// --- DROPDOWN MENU LOGIC ---
function toggleDropdown() {
    const menu = document.getElementById('dropdownMenu');
    menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
}

// Close dropdown when clicking outside
window.onclick = function(event) {
    if (!event.target.closest('.profile-dropdown')) {
        const menu = document.getElementById('dropdownMenu');
        if (menu && menu.style.display === 'block') {
            menu.style.display = 'none';
        }
    }
}

// --- COMMENTS TOGGLE ---
function toggleCommentBox(postId) {
    const box = document.getElementById('commentBox-' + postId);
    if(box) {
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
}