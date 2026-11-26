// Modal Functions
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// Function to switch between Login and Signup modals seamlessly
function switchModal(closeId, openId) {
    closeModal(closeId);
    setTimeout(() => {
        openModal(openId);
    }, 150); // Small delay for smooth transition
}

// --- DARK/LIGHT MODE LOGIC ---
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = themeToggleBtn.querySelector('i');
const currentTheme = localStorage.getItem('theme');

if (currentTheme) {
    document.documentElement.setAttribute('data-theme', currentTheme);
    if (currentTheme === 'dark') {
        themeIcon.classList.replace('fa-moon', 'fa-sun');
    }
}

themeToggleBtn.addEventListener('click', () => {
    let theme = document.documentElement.getAttribute('data-theme');
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
        themeIcon.classList.replace('fa-sun', 'fa-moon');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
    }
});

// --- NOTIFICATION & REDIRECT LOGIC ---
window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const notification = document.getElementById('notification');
    
    // Check for Success
    if (urlParams.has('success') && urlParams.get('success') === 'registered') {
        notification.textContent = 'Registration successful! You can now log in.';
        notification.className = 'notification success';
        
        // Hide banner after 4 seconds
        setTimeout(() => { notification.style.display = 'none'; }, 4000);
        
        // Automatically pop open the login modal
        setTimeout(() => { openModal('loginModal'); }, 500);
    }
    
    // Check for Error
    if (urlParams.has('error') && urlParams.get('error') === 'email_exists') {
        notification.textContent = 'Email already registered! Please log in.';
        notification.className = 'notification error';
        
        // Hide banner after 4 seconds
        setTimeout(() => { notification.style.display = 'none'; }, 4000);
        
        // Automatically pop open the login modal
        setTimeout(() => { openModal('loginModal'); }, 500);
    }
});