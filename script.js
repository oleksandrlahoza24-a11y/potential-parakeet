// Load saved tiles and settings on page load
let deferredPrompt;

document.addEventListener('DOMContentLoaded', function() {
    // Register service worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    }

    generateUserId();
    detectDevice();
    loadSettings();
    initTabs();
    initEmailJS();
    displayUserId();
    loadFriends();
    loadTiles();
});

// Listen for the beforeinstallprompt event
window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later.
    deferredPrompt = e;
    // Update UI to notify the user they can install the PWA
    // The button is already there, but we can enable it
});

// Device detection
function detectDevice() {
    const ua = navigator.userAgent;
    if (ua.includes('iPad') || (ua.includes('Mac') && 'ontouchend' in document)) {
        document.body.classList.add('ipad');
        document.getElementById('ipadInstallSection').style.display = 'block';
        document.getElementById('otherDeviceMsg').style.display = 'none';
    } else if (ua.includes('Samsung') || ua.includes('Android')) {
        document.body.classList.add('samsung');
    } else {
        document.body.classList.add('pc');
    }
}

// Tabs
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });
}

// EmailJS
function initEmailJS() {
    emailjs.init('YOUR_PUBLIC_KEY'); // Replace with your EmailJS public key
}

// User ID
function generateUserId() {
    let userId = localStorage.getItem('userId');
    if (!userId) {
        userId = 'user_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('userId', userId);
    }
    return userId;
}

function displayUserId() {
    const userId = localStorage.getItem('userId');
    document.getElementById('userIdDisplay').textContent = userId;
}

// Settings
const settingsBtn = document.getElementById('settingsBtn');
const modal = document.getElementById('settingsModal');
const closeBtn = document.querySelector('.close');
const darkThemeToggle = document.getElementById('darkThemeToggle');
const showTextToggle = document.getElementById('showTextToggle');
const autoSaveToggle = document.getElementById('autoSaveToggle');
const tileSizeSelect = document.getElementById('tileSizeSelect');
const gridColumnsRange = document.getElementById('gridColumnsRange');
const columnsValue = document.getElementById('columnsValue');
const exportTilesBtn = document.getElementById('exportTilesBtn');
const importTilesBtn = document.getElementById('importTilesBtn');
const advancedRenderingToggle = document.getElementById('advancedRenderingToggle');

settingsBtn.onclick = function() {
    modal.style.display = 'block';
};

closeBtn.onclick = function() {
    modal.style.display = 'none';
};

window.onclick = function(event) {
    if (event.target == modal) {
        modal.style.display = 'none';
    }
};

darkThemeToggle.addEventListener('change', function() {
    document.body.classList.toggle('dark', this.checked);
    saveSettings();
});

showTextToggle.addEventListener('change', function() {
    document.body.classList.toggle('show-text', this.checked);
    saveSettings();
});

autoSaveToggle.addEventListener('change', function() {
    saveSettings();
});

tileSizeSelect.addEventListener('change', function() {
    updateTileSize(this.value);
    saveSettings();
});

gridColumnsRange.addEventListener('input', function() {
    columnsValue.textContent = this.value;
    updateGridColumns(this.value);
    saveSettings();
});

advancedRenderingToggle.addEventListener('change', function() {
    document.body.classList.toggle('advanced-rendering', this.checked);
    saveSettings();
});

document.getElementById('showTutorialBtn').addEventListener('click', showTutorial);

function showTutorial() {
    alert(`Welcome to Link Tiles!

1. Paste a URL in the input field and add a category if desired.
2. Click "Add Tile" to create a tile with a thumbnail.
3. Click on a tile to open the link.
4. Use the search bar to find tiles.
5. Drag and drop tiles to reorder them.
6. Use settings to customize appearance and export/import tiles.
7. On iPad, use "Install as App" to add to home screen.

Enjoy!`);
}

exportTilesBtn.addEventListener('click', exportTiles);
importTilesBtn.addEventListener('click', importTiles);
clearAllBtn.addEventListener('click', clearAllTiles);

document.getElementById('installAppBtn').addEventListener('click', function() {
    if (document.body.classList.contains('ipad')) {
        alert('To install on iPad:\n1. Open Safari\n2. Tap the share button\n3. Select "Add to Home Screen"\n4. Tap "Add"');
    } else if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('User accepted the install prompt');
            } else {
                console.log('User dismissed the install prompt');
            }
            deferredPrompt = null;
        });
    } else {
        alert('Installation not available. Try adding to home screen manually.');
    }
});

feedbackForm.addEventListener('submit', function(e) {
    e.preventDefault();
    sendFeedback();
});

shareTilesBtn.addEventListener('click', shareTiles);
addFriendBtn.addEventListener('click', addFriend);
importFriendTilesBtn.addEventListener('click', importFriendTiles);

function saveSettings() {
    const settings = {
        darkTheme: darkThemeToggle.checked,
        showText: showTextToggle.checked,
        autoSave: autoSaveToggle.checked,
        tileSize: tileSizeSelect.value,
        gridColumns: gridColumnsRange.value,
        advancedRendering: advancedRenderingToggle.checked
    };
    localStorage.setItem('linkTilesSettings', JSON.stringify(settings));
}

function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('linkTilesSettings')) || {};
    darkThemeToggle.checked = settings.darkTheme || false;
    showTextToggle.checked = settings.showText || false;
    autoSaveToggle.checked = settings.autoSave !== false;
    tileSizeSelect.value = settings.tileSize || 'medium';
    gridColumnsRange.value = settings.gridColumns || 4;
    advancedRenderingToggle.checked = settings.advancedRendering || false;
    columnsValue.textContent = gridColumnsRange.value;
    
    document.body.classList.toggle('dark', darkThemeToggle.checked);
    document.body.classList.toggle('show-text', showTextToggle.checked);
    document.body.classList.toggle('advanced-rendering', advancedRenderingToggle.checked);
    updateTileSize(tileSizeSelect.value);
    updateGridColumns(gridColumnsRange.value);
}

function updateTileSize(size) {
    const container = document.querySelector('.tiles-container');
    container.className = `tiles-container ${size}`;
}

function updateGridColumns(cols) {
    document.documentElement.style.setProperty('--grid-columns', cols);
}

// Bad words filter
const badWords = ['badword1', 'badword2', 'offensive', 'inappropriate']; // Add more bad words

function containsBadWords(text) {
    return badWords.some(word => text.toLowerCase().includes(word));
}

// Send feedback
function sendFeedback() {
    const name = document.getElementById('feedbackName').value;
    const message = document.getElementById('feedbackMessage').value;

    if (containsBadWords(name) || containsBadWords(message)) {
        alert('Your feedback contains inappropriate content. Please revise and try again.');
        return;
    }

    // For demo, just alert. In real app, use EmailJS with proper keys.
    alert(`Feedback sent!\nName: ${name}\nMessage: ${message}`);
    feedbackForm.reset();
}

function shareTiles() {
    const tiles = JSON.parse(localStorage.getItem('linkTiles')) || [];
    const userId = localStorage.getItem('userId');
    const shareData = {
        userId: userId,
        tiles: tiles
    };
    const dataStr = JSON.stringify(shareData);
    navigator.clipboard.writeText(dataStr).then(() => {
        alert('Tiles data copied to clipboard! Share it with friends.');
    });
}

function addFriend() {
    const friendId = document.getElementById('friendIdInput').value.trim();
    if (!friendId) {
        alert('Please enter a friend\'s User ID.');
        return;
    }
    const friends = JSON.parse(localStorage.getItem('friends')) || [];
    if (!friends.includes(friendId)) {
        friends.push(friendId);
        localStorage.setItem('friends', JSON.stringify(friends));
        loadFriends();
        alert('Friend added!');
    } else {
        alert('Friend already added.');
    }
    document.getElementById('friendIdInput').value = '';
}

function importFriendTiles() {
    const dataStr = document.getElementById('importFriendTiles').value.trim();
    try {
        const data = JSON.parse(dataStr);
        if (data.userId && data.tiles) {
            localStorage.setItem(`tiles_${data.userId}`, JSON.stringify(data.tiles));
            alert('Friend\'s tiles imported successfully!');
            document.getElementById('importFriendTiles').value = '';
        } else {
            alert('Invalid data format.');
        }
    } catch (error) {
        alert('Invalid JSON data.');
    }
}

function loadFriends() {
    const friends = JSON.parse(localStorage.getItem('friends')) || [];
    const friendsList = document.getElementById('friendsList');
    friendsList.innerHTML = '<h4>Your Friends:</h4>';
    friends.forEach(friendId => {
        const friendDiv = document.createElement('div');
        friendDiv.className = 'friend-item';
        friendDiv.innerHTML = `
            <span>${friendId}</span>
            <button onclick="viewFriendTiles('${friendId}')">View Tiles</button>
            <button onclick="removeFriend('${friendId}')">Remove</button>
        `;
        friendsList.appendChild(friendDiv);
    });
}

function viewFriendTiles(friendId) {
    const tiles = JSON.parse(localStorage.getItem(`tiles_${friendId}`)) || [];
    if (tiles.length === 0) {
        alert('No tiles found for this friend. Ask them to share their tiles.');
        return;
    }
    // Clear current tiles and show friend's tiles
    document.getElementById('tilesContainer').innerHTML = '';
    tiles.forEach(url => addTile(url));
    alert(`Viewing ${friendId}'s tiles. Refresh to return to your tiles.`);
}

function removeFriend(friendId) {
    const friends = JSON.parse(localStorage.getItem('friends')) || [];
    const updatedFriends = friends.filter(id => id !== friendId);
    localStorage.setItem('friends', JSON.stringify(updatedFriends));
    loadFriends();
}

function importTiles() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const tiles = JSON.parse(e.target.result);
                localStorage.setItem('linkTiles', JSON.stringify(tiles));
                loadTiles();
                alert('Tiles imported successfully!');
            } catch (error) {
                alert('Invalid file format.');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearAllTiles() {
    if (confirm('Clear all tiles?')) {
        localStorage.removeItem('tiles');
        document.getElementById('tilesContainer').innerHTML = '';
    }
}

// Add tile functionality
document.getElementById('addTileBtn').addEventListener('click', function() {
    const linkInput = document.getElementById('linkInput');
    const categoryInput = document.getElementById('categoryInput');
    const url = linkInput.value.trim();
    const category = categoryInput.value.trim();
    
    if (!url) {
        alert('Please enter a valid URL.');
        return;
    }
    
    try {
        new URL(url);
    } catch (e) {
        alert('Please enter a valid URL.');
        return;
    }
    
    addTile(url, category);
    saveTile(url, category);
    linkInput.value = '';
    categoryInput.value = '';
});

// Search functionality
document.getElementById('searchInput').addEventListener('input', function() {
    const query = this.value.toLowerCase();
    const tiles = document.querySelectorAll('.tile');
    tiles.forEach(tile => {
        const url = tile.dataset.url.toLowerCase();
        const category = tile.dataset.category.toLowerCase();
        const title = tile.querySelector('p') ? tile.querySelector('p').textContent.toLowerCase() : '';
        if (url.includes(query) || category.includes(query) || title.includes(query)) {
            tile.style.display = '';
        } else {
            tile.style.display = 'none';
        }
    });
});

// Simple tile functions
function addTile(url, category = '') {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.url = url;
    tile.dataset.category = category;
    
    const img = document.createElement('img');
    img.src = getThumbnail(url);
    img.alt = url;
    img.classList.add('loading');
    img.onload = function() {
        this.classList.remove('loading');
    };
    img.onerror = function() {
        this.classList.remove('loading');
        this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgdmlld0JveD0iMCAwIDEyOCAxMjgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiBmaWxsPSIjRjNGNEY2Ii8+Cjx0ZXh0IHg9IjY0IiB5PSI2NCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQwIiBmaWxsPSIjOUI5QkE0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iMC4zNWVtIj5OP0w8L3RleHQ+Cjwvc3ZnPgo=';
    };
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '×';
    removeBtn.onclick = function() {
        removeTile(url);
        tile.remove();
    };
    
    tile.appendChild(img);
    tile.appendChild(removeBtn);
    
    if (category) {
        const categoryLabel = document.createElement('div');
        categoryLabel.className = 'category-label';
        categoryLabel.textContent = category;
        tile.appendChild(categoryLabel);
    }
    
    tile.onclick = function() {
        if (!isDragging) {
            window.open(url, '_blank');
        }
    };
    
    tile.draggable = true;
    tile.addEventListener('dragstart', handleDragStart);
    tile.addEventListener('dragover', handleDragOver);
    tile.addEventListener('drop', handleDrop);
    tile.addEventListener('dragend', handleDragEnd);
    
    document.getElementById('tilesContainer').appendChild(tile);
}

let draggedTile = null;
let isDragging = false;

function handleDragStart(e) {
    draggedTile = this;
    isDragging = true;
    this.style.opacity = '0.5';
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    if (this !== draggedTile) {
        const container = document.getElementById('tilesContainer');
        const allTiles = Array.from(container.children);
        const draggedIndex = allTiles.indexOf(draggedTile);
        const targetIndex = allTiles.indexOf(this);
        
        if (draggedIndex < targetIndex) {
            container.insertBefore(draggedTile, this.nextSibling);
        } else {
            container.insertBefore(draggedTile, this);
        }
        
        saveTileOrder();
    }
}

function handleDragEnd(e) {
    this.style.opacity = '1';
    setTimeout(() => isDragging = false, 100);
    draggedTile = null;
}

function saveTileOrder() {
    const tiles = Array.from(document.querySelectorAll('.tile')).map(tile => ({
        url: tile.dataset.url,
        category: tile.dataset.category
    }));
    localStorage.setItem('tiles', JSON.stringify(tiles));
}

function getThumbnail(url) {
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
        return videoId ? `https://img.youtube.com/vi/${videoId}/0.jpg` : '';
    }
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

function saveTile(url, category = '') {
    const tiles = JSON.parse(localStorage.getItem('tiles') || '[]');
    tiles.push({ url, category });
    localStorage.setItem('tiles', JSON.stringify(tiles));
}

function removeTile(url) {
    const tiles = JSON.parse(localStorage.getItem('tiles') || '[]');
    const index = tiles.findIndex(tile => tile.url === url);
    if (index > -1) {
        tiles.splice(index, 1);
        localStorage.setItem('tiles', JSON.stringify(tiles));
    }
}

function loadTiles() {
    const tiles = JSON.parse(localStorage.getItem('tiles') || '[]');
    tiles.forEach(tile => addTile(tile.url, tile.category));
}

// Export/Import
function exportTiles() {
    const tiles = JSON.parse(localStorage.getItem('tiles') || '[]');
    const data = JSON.stringify(tiles, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tiles.json';
    a.click();
    URL.revokeObjectURL(url);
}

function importTiles() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const tiles = JSON.parse(e.target.result);
                localStorage.setItem('tiles', JSON.stringify(tiles));
                document.getElementById('tilesContainer').innerHTML = '';
                loadTiles();
                alert('Tiles imported!');
            } catch {
                alert('Invalid file.');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}