import { blogs, systemDesigns, initialHitCount, bioInfo } from './data.js';

// 1. STATE MANAGEMENT
let soundEnabled = true;
let zIndexCounter = 200;
let activeWindowId = null;
let maximizedWindows = new Set();
let windowPositions = {}; // Stores {top, left, width, height} prior to maximize/minimize
let currentBlogId = null;
let currentDiagramId = systemDesigns[0].id;
let activeNodeId = null;

// Initial trash list for Recycle Bin
let deletedItems = [
  { id: 'waste-cobol', label: 'Legacy_COBOL_Routine.old', description: 'Written in 1974. Scrapped because the year 2000 is coming up and we need 4-digit years.' },
  { id: 'waste-blink', label: 'Blink_Tag_Specification.doc', description: 'Proposed HTML extension to blink text forever. Netscape approved, but purists hated it.' },
  { id: 'waste-netscape', label: 'Netscape_Navigator_5_Alpha.zip', description: 'Corrupt archive. Might be worth something to collectors.' },
  { id: 'waste-load-balancer', label: 'Software_Load_Balancer_Draft_v1.txt', description: 'Draft for routing queries. Notes read: "Just use hardware routers, software is too slow."' }
];

// Audio Synthesizer (using Web Audio API to create authentic 8bit beep tones)
let audioCtx = null;
function playSound(type) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const now = audioCtx.currentTime;
    
    if (type === 'click') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'boot') {
      // Nostalgic retro boot arpeggio
      const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.06, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.3);
        
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.3);
      });
    } else if (type === 'open') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(900, now + 0.12);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'error') {
      // Low retro beep
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch (e) {
    console.error("Synthesizer error:", e);
  }
}

// 2. DESKTOP & STATE INITIALIZATION
window.addEventListener('DOMContentLoaded', () => {
  initClock();
  initHitCounter();
  initShortcutIcons();
  initWindowControls();
  initStartMenu();
  initBioContent();
  initSystemDesignContent();
  initBlogsContent();
  initDosPrompt();
  initRecycleBin();
  
  // Show welcome warning window with a slight delay
  setTimeout(() => {
    openWindow('win-under-construction');
    playSound('error');
  }, 1000);

  // Play retro boot sound on first user click anywhere (due to audio context safety)
  document.body.addEventListener('click', () => {
    if (audioCtx === null) {
      playSound('boot');
    }
  }, { once: true });
});

// Clock Updates
function initClock() {
  const clockElement = document.getElementById('clock-widget');
  const updateClock = () => {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Hour '0' should be '12'
    clockElement.textContent = `${hours}:${minutes} ${ampm}`;
  };
  updateClock();
  setInterval(updateClock, 1000);
}

// Hit Counter Incrementor
function initHitCounter() {
  const hitCounterVal = document.getElementById('hit-count-value');
  let currentHits = localStorage.getItem('retro_hit_count');
  if (!currentHits) {
    currentHits = initialHitCount;
  } else {
    currentHits = parseInt(currentHits) + 1;
  }
  localStorage.setItem('retro_hit_count', currentHits);
  
  // Pad with leading zeros
  const padded = String(currentHits).padStart(5, '0');
  hitCounterVal.textContent = padded;
}

// Speakers / Mute Button
const volumeBtn = document.getElementById('volume-toggle-btn');
const volumeIcon = document.getElementById('volume-icon');
volumeBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    volumeIcon.innerHTML = `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    playSound('click');
  } else {
    // Sound muted icon
    volumeIcon.innerHTML = `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`;
  }
});

// 3. ICON SELECTION & INTERACTION
function initShortcutIcons() {
  const icons = document.querySelectorAll('.desktop-icon');
  icons.forEach(icon => {
    // Click selects the icon
    icon.addEventListener('click', (e) => {
      e.stopPropagation();
      deselectAllIcons();
      icon.classList.add('selected');
    });

    // Double-click opens the window
    icon.addEventListener('dblclick', () => {
      const id = icon.id.replace('shortcut-', 'win-');
      openWindow(id);
    });

    // Add support for touch devices double click simulation
    let lastTap = 0;
    icon.addEventListener('touchend', (e) => {
      const currentTime = new Date().getTime();
      const tapLength = currentTime - lastTap;
      if (tapLength < 300 && tapLength > 0) {
        const id = icon.id.replace('shortcut-', 'win-');
        openWindow(id);
        e.preventDefault();
      }
      lastTap = currentTime;
    });
  });

  // Clicking desktop deselects icons and closes start menu
  document.getElementById('desktop-icons').addEventListener('click', () => {
    deselectAllIcons();
    document.getElementById('start-menu').classList.remove('active');
  });
}

function deselectAllIcons() {
  document.querySelectorAll('.desktop-icon').forEach(icon => {
    icon.classList.remove('selected');
  });
}

// 4. WINDOW OPERATIONS & MANAGER
function initWindowControls() {
  const windows = document.querySelectorAll('.win95-window');

  windows.forEach(win => {
    const id = win.id;
    const titlebar = win.querySelector('.window-titlebar');
    const closeBtn = win.querySelector('.btn-close');
    const minBtn = win.querySelector('.btn-minimize');
    const maxBtn = win.querySelector('.btn-maximize');
    const resizeHandle = win.querySelector('.window-resize-handle');

    // Focus on click
    win.addEventListener('mousedown', () => focusWindow(id));
    win.addEventListener('touchstart', () => focusWindow(id), { passive: true });

    // Close button
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeWindow(id);
      });
    }

    // Minimize button
    if (minBtn) {
      minBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        minimizeWindow(id);
      });
    }

    // Maximize button
    if (maxBtn) {
      maxBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMaximizeWindow(id);
      });
      // Double click titlebar to maximize
      titlebar.addEventListener('dblclick', () => {
        toggleMaximizeWindow(id);
      });
    }

    // Window Dragging Setup
    makeDraggable(win, titlebar);

    // Window Resizing Setup
    if (resizeHandle) {
      makeResizable(win, resizeHandle);
    }
  });

  // Handle OK button inside construction warning
  const closeConstBtn = document.getElementById('close-construction-btn');
  if (closeConstBtn) {
    closeConstBtn.addEventListener('click', () => {
      closeWindow('win-under-construction');
    });
  }
}

export function openWindow(id) {
  const win = document.getElementById(id);
  if (!win) return;

  if (win.style.display === 'none') {
    playSound('open');
    win.style.display = 'flex';
    // Position windows near center if opened for the first time
    if (!windowPositions[id]) {
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      const w = parseInt(win.style.width) || 400;
      const topOffset = 60 + (zIndexCounter % 15) * 10;
      const leftOffset = 40 + (zIndexCounter % 15) * 15;
      
      win.style.top = `${topOffset}px`;
      win.style.left = `${leftOffset}px`;
      
      windowPositions[id] = {
        top: win.style.top,
        left: win.style.left,
        width: win.style.width,
        height: win.style.height || 'auto'
      };
    }
  }

  // Restore if minimized
  win.classList.remove('minimized');
  
  focusWindow(id);
  updateTaskbarIndicator(id, 'active');
  
  // Re-calculate diagram connectors if network neighborhood opens
  if (id === 'win-network-neighborhood') {
    setTimeout(drawConnections, 50);
  }
}

function closeWindow(id) {
  const win = document.getElementById(id);
  if (!win) return;

  playSound('click');
  win.style.display = 'none';
  win.classList.remove('active');
  
  removeTaskbarIndicator(id);
}

function minimizeWindow(id) {
  const win = document.getElementById(id);
  if (!win) return;

  playSound('click');
  win.classList.add('minimized');
  win.classList.remove('active');
  
  updateTaskbarIndicator(id, 'minimized');
}

function toggleMaximizeWindow(id) {
  const win = document.getElementById(id);
  if (!win) return;

  playSound('click');
  if (maximizedWindows.has(id)) {
    // Restore
    win.style.top = windowPositions[id].top;
    win.style.left = windowPositions[id].left;
    win.style.width = windowPositions[id].width;
    win.style.height = windowPositions[id].height;
    maximizedWindows.delete(id);
    win.querySelector('.btn-maximize').textContent = '⧠';
  } else {
    // Save current positions first
    windowPositions[id] = {
      top: win.style.top,
      left: win.style.left,
      width: win.style.width,
      height: win.style.height
    };
    // Maximize (leave taskbar 40px clear)
    win.style.top = '0px';
    win.style.left = '0px';
    win.style.width = '100vw';
    win.style.height = 'calc(100vh - 40px)';
    maximizedWindows.add(id);
    win.querySelector('.btn-maximize').textContent = '❐';
  }
  
  if (id === 'win-network-neighborhood') {
    setTimeout(drawConnections, 100);
  }
}

function focusWindow(id) {
  const win = document.getElementById(id);
  if (!win || win.classList.contains('active')) return;

  // Set inactive on previous active window
  if (activeWindowId) {
    const prevWin = document.getElementById(activeWindowId);
    if (prevWin) {
      prevWin.classList.remove('active');
      prevWin.classList.add('inactive');
      updateTaskbarIndicator(activeWindowId, 'inactive');
    }
  }

  zIndexCounter += 1;
  win.style.zIndex = zIndexCounter;
  win.classList.add('active');
  win.classList.remove('inactive');
  activeWindowId = id;

  updateTaskbarIndicator(id, 'active');
}

// 5. DRAG & RESIZE IMPLEMENTATION
function makeDraggable(win, handle) {
  let posX = 0, posY = 0, mouseX = 0, mouseY = 0;

  handle.addEventListener('mousedown', dragMouseDown);
  handle.addEventListener('touchstart', dragTouchStart, { passive: false });

  function dragMouseDown(e) {
    if (maximizedWindows.has(win.id)) return; // No dragging while maximized
    e.preventDefault();
    mouseX = e.clientX;
    mouseY = e.clientY;
    document.addEventListener('mouseup', closeDragElement);
    document.addEventListener('mousemove', elementDrag);
    focusWindow(win.id);
  }

  function dragTouchStart(e) {
    if (maximizedWindows.has(win.id)) return;
    if (e.touches.length === 1) {
      mouseX = e.touches[0].clientX;
      mouseY = e.touches[0].clientY;
      document.addEventListener('touchend', closeDragElement);
      document.addEventListener('touchmove', elementTouchDrag, { passive: false });
      focusWindow(win.id);
    }
  }

  function elementDrag(e) {
    e.preventDefault();
    posX = mouseX - e.clientX;
    posY = mouseY - e.clientY;
    mouseX = e.clientX;
    mouseY = e.clientY;

    const newTop = win.offsetTop - posY;
    const newLeft = win.offsetLeft - posX;

    // Viewport restrictions (keep titlebar readable)
    if (newTop >= 0 && newTop < window.innerHeight - 80) {
      win.style.top = `${newTop}px`;
    }
    win.style.left = `${newLeft}px`;

    // Save placement
    windowPositions[win.id] = {
      top: win.style.top,
      left: win.style.left,
      width: win.style.width,
      height: win.style.height
    };
  }

  function elementTouchDrag(e) {
    if (e.touches.length === 1) {
      e.preventDefault();
      posX = mouseX - e.touches[0].clientX;
      posY = mouseY - e.touches[0].clientY;
      mouseX = e.touches[0].clientX;
      mouseY = e.touches[0].clientY;

      const newTop = win.offsetTop - posY;
      const newLeft = win.offsetLeft - posX;

      if (newTop >= 0 && newTop < window.innerHeight - 80) {
        win.style.top = `${newTop}px`;
      }
      win.style.left = `${newLeft}px`;

      windowPositions[win.id] = {
        top: win.style.top,
        left: win.style.left,
        width: win.style.width,
        height: win.style.height
      };
    }
  }

  function closeDragElement() {
    document.removeEventListener('mouseup', closeDragElement);
    document.removeEventListener('mousemove', elementDrag);
    document.removeEventListener('touchend', closeDragElement);
    document.removeEventListener('touchmove', elementTouchDrag);
    
    if (win.id === 'win-network-neighborhood') {
      drawConnections();
    }
  }
}

function makeResizable(win, handle) {
  handle.addEventListener('mousedown', initResize);
  handle.addEventListener('touchstart', initTouchResize, { passive: false });

  function initResize(e) {
    if (maximizedWindows.has(win.id)) return;
    e.preventDefault();
    window.addEventListener('mousemove', startResize);
    window.addEventListener('mouseup', stopResize);
  }

  function initTouchResize(e) {
    if (maximizedWindows.has(win.id)) return;
    e.preventDefault();
    window.addEventListener('touchmove', startTouchResize, { passive: false });
    window.addEventListener('touchend', stopResize);
  }

  function startResize(e) {
    const width = e.clientX - win.offsetLeft;
    const height = e.clientY - win.offsetTop;
    
    if (width > 280) win.style.width = `${width}px`;
    if (height > 200) win.style.height = `${height}px`;

    windowPositions[win.id] = {
      top: win.style.top,
      left: win.style.left,
      width: win.style.width,
      height: win.style.height
    };
    
    if (win.id === 'win-network-neighborhood') {
      drawConnections();
    }
  }

  function startTouchResize(e) {
    if (e.touches.length === 1) {
      const width = e.touches[0].clientX - win.offsetLeft;
      const height = e.touches[0].clientY - win.offsetTop;

      if (width > 280) win.style.width = `${width}px`;
      if (height > 200) win.style.height = `${height}px`;

      windowPositions[win.id] = {
        top: win.style.top,
        left: win.style.left,
        width: win.style.width,
        height: win.style.height
      };
      
      if (win.id === 'win-network-neighborhood') {
        drawConnections();
      }
    }
  }

  function stopResize() {
    window.removeEventListener('mousemove', startResize);
    window.removeEventListener('mouseup', stopResize);
    window.removeEventListener('touchmove', startTouchResize);
    window.removeEventListener('touchend', stopResize);
  }
}

// 6. TASKBAR INDICATORS
const taskbarAppsContainer = document.getElementById('taskbar-apps-container');

function updateTaskbarIndicator(winId, state) {
  const win = document.getElementById(winId);
  const title = win.querySelector('.window-title').textContent;
  let btn = document.getElementById(`task-btn-${winId}`);

  if (!btn) {
    btn = document.createElement('button');
    btn.id = `task-btn-${winId}`;
    btn.className = 'win95-btn taskbar-app-btn';
    btn.innerHTML = `
      <svg viewBox="0 0 16 16" fill="currentColor" style="width:14px; height:14px;">
        <rect x="2" y="2" width="12" height="12" fill="none" stroke="currentColor"/>
      </svg>
      <span>${title}</span>
    `;
    
    btn.addEventListener('click', () => {
      if (win.classList.contains('active') && !win.classList.contains('minimized')) {
        minimizeWindow(winId);
      } else {
        openWindow(winId);
      }
    });
    taskbarAppsContainer.appendChild(btn);
  }

  if (state === 'active') {
    btn.classList.add('pressed');
  } else {
    btn.classList.remove('pressed');
  }
}

function removeTaskbarIndicator(winId) {
  const btn = document.getElementById(`task-btn-${winId}`);
  if (btn) {
    taskbarAppsContainer.removeChild(btn);
  }
}

// 7. START MENU OVERLAYS
function initStartMenu() {
  const startBtn = document.getElementById('start-btn');
  const startMenu = document.getElementById('start-menu');

  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playSound('click');
    startMenu.classList.toggle('active');
  });

  // Start Menu selections
  const menuItems = startMenu.querySelectorAll('.start-menu-item');
  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      const winId = item.getAttribute('data-open');
      if (winId) {
        openWindow(winId);
      }
      startMenu.classList.remove('active');
    });
  });

  // Shut Down button triggers funny dialog
  const shutdownBtn = document.getElementById('shutdown-btn');
  shutdownBtn.addEventListener('click', () => {
    startMenu.classList.remove('active');
    playSound('error');
    if (confirm("It is now safe to turn off your computer.\n\nWould you like to restart the Desktop environment?")) {
      window.location.reload();
    }
  });
}

// 8. POPULATE BIO (My Computer)
function initBioContent() {
  document.getElementById('bio-name').textContent = bioInfo.name;
  document.getElementById('bio-tagline').textContent = bioInfo.tagline;
  document.getElementById('bio-description').textContent = bioInfo.bio;

  const skillsContainer = document.getElementById('bio-skills');
  bioInfo.skills.forEach(skill => {
    const li = document.createElement('li');
    li.textContent = skill;
    skillsContainer.appendChild(li);
  });

  const linksContainer = document.getElementById('bio-links');
  bioInfo.links.forEach(link => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.textContent = link.label;
    a.href = link.url;
    if (link.url === '#dos-prompt') {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        openWindow('win-dos-prompt');
      });
    }
    li.appendChild(a);
    linksContainer.appendChild(li);
  });
}

// 9. SYSTEM DESIGN SHOWCASE (Network Neighborhood)
function initSystemDesignContent() {
  const selectors = document.getElementById('diagram-selectors');
  
  systemDesigns.forEach((design, i) => {
    const btn = document.createElement('button');
    btn.className = `win95-btn ${i === 0 ? 'pressed' : ''}`;
    btn.textContent = design.title;
    btn.id = `btn-diagram-${design.id}`;
    btn.addEventListener('click', () => {
      playSound('click');
      // Set pressed state
      selectors.querySelectorAll('button').forEach(b => b.classList.remove('pressed'));
      btn.classList.add('pressed');
      currentDiagramId = design.id;
      renderDiagram(design.id);
    });
    selectors.appendChild(btn);
  });

  renderDiagram(currentDiagramId);
  window.addEventListener('resize', drawConnections);
}

function renderDiagram(id) {
  const design = systemDesigns.find(d => d.id === id);
  if (!design) return;

  document.getElementById('diagram-description').textContent = design.description;
  const canvas = document.getElementById('diagram-canvas');
  const detailsBody = document.getElementById('diagram-details-body');
  
  // Clear old nodes
  canvas.querySelectorAll('.diagram-node').forEach(node => canvas.removeChild(node));
  detailsBody.innerHTML = `<p style="color: var(--muted-color); font-style: italic;">Click any hardware/software node in the diagram to inspect its parameters and retro characteristics.</p>`;
  activeNodeId = null;

  // Insert Nodes
  design.nodes.forEach(node => {
    const div = document.createElement('div');
    div.id = `node-${node.id}`;
    div.className = `diagram-node win95-outset diagram-node-${node.type}`;
    div.style.left = `${node.x}%`;
    div.style.top = `${node.y}%`;
    
    // Icon mapping (different outlines for databases, servers)
    let iconSvg = '';
    if (node.type === 'client') {
      iconSvg = `<svg class="diagram-node-icon" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="9" stroke="currentColor" stroke-width="1.5"/><line x1="5" y1="13" x2="11" y2="13" stroke="currentColor" stroke-width="1.5"/><line x1="8" y1="11" x2="8" y2="13" stroke="currentColor"/></svg>`;
    } else if (node.type === 'database') {
      iconSvg = `<svg class="diagram-node-icon" viewBox="0 0 16 16" fill="none"><ellipse cx="8" cy="4" rx="5" ry="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 4v4c0 1.38 2.24 2.5 5 2.5s5-1.12 5-2.5V4" stroke="currentColor" stroke-width="1.5"/><path d="M3 8v4c0 1.38 2.24 2.5 5 2.5s5-1.12 5-2.5V8" stroke="currentColor" stroke-width="1.5"/></svg>`;
    } else if (node.type === 'cache') {
      iconSvg = `<svg class="diagram-node-icon" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="3" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="7" width="12" height="3" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="11" width="12" height="3" stroke="currentColor" stroke-width="1.5"/></svg>`;
    } else {
      iconSvg = `<svg class="diagram-node-icon" viewBox="0 0 16 16" fill="none"><rect x="3" y="1" width="10" height="14" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="12" r="1.5" fill="currentColor"/></svg>`;
    }

    div.innerHTML = `
      ${iconSvg}
      <span>${node.label}</span>
    `;

    div.addEventListener('click', (e) => {
      e.stopPropagation();
      playSound('click');
      selectNode(node);
    });

    canvas.appendChild(div);
  });

  // Trigger link connection drawing after nodes exist
  setTimeout(drawConnections, 40);
}

function selectNode(node) {
  // Highlight
  document.querySelectorAll('.diagram-node').forEach(n => n.classList.remove('active-node'));
  const currentElem = document.getElementById(`node-${node.id}`);
  if (currentElem) {
    currentElem.classList.add('active-node');
  }

  activeNodeId = node.id;

  // Show Details
  const detailsBody = document.getElementById('diagram-details-body');
  detailsBody.innerHTML = `
    <h4 style="font-family:'Arial Black', sans-serif; font-size:13px; color:var(--titlebar-start); margin-bottom:6px;">${node.label.toUpperCase()}</h4>
    <p style="font-size:10px; font-weight:bold; color:var(--muted-color); font-family:monospace; margin-bottom:8px;">TYPE: ${node.type.toUpperCase()}</p>
    <p style="line-height:1.4;">${node.details}</p>
  `;
}

function drawConnections() {
  const design = systemDesigns.find(d => d.id === currentDiagramId);
  const svg = document.getElementById('diagram-links-svg');
  const canvas = document.getElementById('diagram-canvas');
  
  if (!design || !svg || !canvas) return;

  // Reset lines
  svg.innerHTML = '';

  const canvasRect = canvas.getBoundingClientRect();

  design.connections.forEach(conn => {
    const fromNode = document.getElementById(`node-${conn.from}`);
    const toNode = document.getElementById(`node-${conn.to}`);

    if (fromNode && toNode) {
      const fromRect = fromNode.getBoundingClientRect();
      const toRect = toNode.getBoundingClientRect();

      // Find center coordinate relative to canvas
      const x1 = fromRect.left - canvasRect.left + fromRect.width / 2;
      const y1 = fromRect.top - canvasRect.top + fromRect.height / 2;
      const x2 = toRect.left - canvasRect.left + toRect.width / 2;
      const y2 = toRect.top - canvasRect.top + toRect.height / 2;

      // Draw dashed line
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
      svg.appendChild(line);

      // Label at middle point
      if (conn.label) {
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', (x1 + x2) / 2);
        text.setAttribute('y', (y1 + y2) / 2 - 6);
        text.setAttribute('text-anchor', 'middle');
        text.textContent = conn.label;
        svg.appendChild(text);
      }
    }
  });
}

// 10. BLOGS INTEGRATION (Internet Explorer)
function initBlogsContent() {
  renderBlogList();
}

function renderBlogList() {
  currentBlogId = null;
  document.getElementById('ie-address-suffix').textContent = '';

  const area = document.getElementById('blog-content-area');
  area.className = 'window-content'; // Reset pad styling
  
  let html = `
    <div class="blog-list">
      <h2 style="font-family:'Arial Black', Impact, sans-serif; font-size: 24px; border-bottom: 3px double var(--border-dark); padding-bottom: 4px; margin-bottom: 12px;" class="text-rainbow">
        SYSTEM_ARCHITECT_95 BLOG INDEX
      </h2>
      <p style="font-size: 12px; margin-bottom: 16px; color: var(--muted-color); font-weight: bold;">
        Published articles discussing core hardware constraints, distributed topology scaling, and algorithms.
      </p>
  `;

  blogs.forEach(post => {
    html += `
      <div class="blog-summary-card win95-outset" data-post="${post.id}">
        <div class="blog-meta-header">
          <span>DATE: ${post.date}</span>
          <span class="blog-category-badge">${post.category}</span>
        </div>
        <h3 style="font-family:'Arial Black', sans-serif; font-size:16px; margin: 4px 0 6px 0;">${post.title}</h3>
        <p style="font-size:12px; line-height:1.4; color:#333;">${post.summary}</p>
        <span class="unvisited-link" style="color:var(--accent-blue); text-decoration:underline; font-size:11px; font-weight:bold; display:block; margin-top:8px;">Read Article...</span>
      </div>
    `;
  });

  html += `</div>`;
  area.innerHTML = html;

  // Bind click handlers to summary cards
  area.querySelectorAll('.blog-summary-card').forEach(card => {
    card.addEventListener('click', () => {
      const postId = card.getAttribute('data-post');
      playSound('click');
      renderBlogPost(postId);
    });
  });
}

function renderBlogPost(id) {
  const post = blogs.find(b => b.id === id);
  if (!post) return;

  currentBlogId = id;
  document.getElementById('ie-address-suffix').textContent = `${id}.html`;

  const area = document.getElementById('blog-content-area');
  area.className = 'window-content content-yellow-pad'; // Notepad feel

  // simple markdown parser for bold, headers, code, bullet lists
  let parsedContent = post.content
    .replace(/\n\n/g, '</p><p>')
    .replace(/###\s+(.*)/g, '<h3>$1</h3>')
    .replace(/\*\s+\*\*(.*?)\*\*:\s*(.*)/g, '<li><strong>$1</strong>: $2</li>')
    .replace(/\*\s+(.*)/g, '<li>$1</li>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/```\n([\s\S]*?)```/g, '<pre>$1</pre>');

  // Wrap lists in ul
  parsedContent = parsedContent.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');

  let html = `
    <div class="blog-detail-view">
      <button class="win95-btn blog-back-btn" id="blog-back-btn">&larr; Back to Index</button>
      <div class="blog-meta-header" style="border-bottom: 1.5px solid var(--border-dark); padding-bottom: 6px;">
        <span>AUTHOR: ${post.author} | DATE: ${post.date}</span>
        <span class="blog-category-badge">${post.category}</span>
      </div>
      <h1 style="font-family:'Arial Black', Impact, sans-serif; font-size:22px; line-height:1.2; margin: 8px 0;">${post.title}</h1>
      <div class="blog-body-text">
        <p>${parsedContent}</p>
      </div>
    </div>
  `;

  area.innerHTML = html;

  // Bind back button
  document.getElementById('blog-back-btn').addEventListener('click', () => {
    playSound('click');
    renderBlogList();
  });
}

// 11. MS-DOS PROMPT SHELL EMULATOR
function initDosPrompt() {
  const dosInput = document.getElementById('dos-input');
  const dosContainer = document.getElementById('dos-container');
  const dosHistory = document.getElementById('dos-history');

  // Focus input when clicking anywhere inside console box
  dosContainer.addEventListener('click', () => {
    dosInput.focus();
  });

  dosInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = dosInput.value.trim();
      const tokens = val.split(' ');
      const cmd = tokens[0].toLowerCase();
      const args = tokens.slice(1);

      // Log entered command
      printDosLine(`C:\\WINDOWS&gt;${val}`, 'input');

      if (cmd) {
        processDosCommand(cmd, args);
      }

      dosInput.value = '';
      dosContainer.scrollTop = dosContainer.scrollHeight;
    }
  });

  function printDosLine(text, type = 'output') {
    const div = document.createElement('div');
    div.className = `dos-line ${type === 'input' ? '' : 'dos-output'}`;
    div.innerHTML = text;
    dosHistory.appendChild(div);
  }

  function processDosCommand(cmd, args) {
    switch (cmd) {
      case 'help':
        printDosLine('Available commands:');
        printDosLine('  HELP             Display this information.');
        printDosLine('  DIR / LS         List files in directories.');
        printDosLine('  TYPE / CAT <f>   Read files (e.g. CAT SCALING.TXT).');
        printDosLine('  ABOUT            Show bio system information.');
        printDosLine('  WIN              Launch/Restore Windows 95 Desktop.');
        printDosLine('  COLOR <c>        Change text color (GREEN, AMBER, WHITE).');
        printDosLine('  CLS / CLEAR      Clear console screen.');
        printDosLine('  VER              Display DOS version info.');
        break;
      case 'ver':
        printDosLine('Microsoft MS-DOS [Version 6.22]');
        break;
      case 'cls':
      case 'clear':
        dosHistory.innerHTML = '';
        break;
      case 'about':
        printDosLine(`NAME: ${bioInfo.name}`);
        printDosLine(`TAGLINE: ${bioInfo.tagline}`);
        printDosLine(`SUMMARY: ${bioInfo.bio}`);
        printDosLine('SKILLS:');
        bioInfo.skills.forEach(s => printDosLine(` - ${s}`));
        break;
      case 'dir':
      case 'ls':
        printDosLine(' Directory of C:\\WINDOWS');
        printDosLine('');
        printDosLine('10/15/1997  05:30p       &lt;DIR&gt;          .');
        printDosLine('10/15/1997  05:30p       &lt;DIR&gt;          ..');
        blogs.forEach(b => {
          const filename = b.id.replace(/-/g, '_').substring(0, 8).toUpperCase() + '.TXT';
          printDosLine(`10/15/1997  06:00p                4,096 ${filename}`);
        });
        systemDesigns.forEach(d => {
          const filename = d.id.replace(/-/g, '_').substring(0, 8).toUpperCase() + '.CFG';
          printDosLine(`10/15/1997  06:00p                2,048 ${filename}`);
        });
        printDosLine('               5 File(s)         30,720 bytes');
        break;
      case 'cat':
      case 'type':
        if (!args[0]) {
          printDosLine('Required parameter missing. Format: TYPE <FILENAME>');
          playSound('error');
          break;
        }
        const fileTarget = args[0].toUpperCase();
        
        // Find matching blog or design config
        let matchedContent = null;
        
        blogs.forEach(b => {
          const fn = b.id.replace(/-/g, '_').substring(0, 8).toUpperCase() + '.TXT';
          if (fileTarget === fn) {
            matchedContent = b.content;
          }
        });

        systemDesigns.forEach(d => {
          const fn = d.id.replace(/-/g, '_').substring(0, 8).toUpperCase() + '.CFG';
          if (fileTarget === fn) {
            matchedContent = `ARCHITECTURE CONFIG:\n--------------------\nTITLE: ${d.title}\nDESCRIPTION: ${d.description}\n\nNODES:\n` + 
              d.nodes.map(n => ` - [${n.id}] ${n.label}: ${n.details}`).join('\n');
          }
        });

        if (matchedContent) {
          // Replace newlines with html breaks
          const printed = matchedContent.replace(/\n/g, '<br>');
          printDosLine(printed);
        } else {
          printDosLine(`File not found - ${fileTarget}`);
          playSound('error');
        }
        break;
      case 'color':
        if (!args[0]) {
          printDosLine('Specify color: COLOR GREEN, COLOR AMBER, or COLOR WHITE');
          break;
        }
        const col = args[0].toLowerCase();
        dosContainer.classList.remove('theme-amber', 'theme-white');
        
        if (col === 'amber') {
          dosContainer.classList.add('theme-amber');
          printDosLine('Color changed to Amber.');
        } else if (col === 'white') {
          dosContainer.classList.add('theme-white');
          printDosLine('Color changed to White.');
        } else if (col === 'green') {
          printDosLine('Color changed to Green.');
        } else {
          printDosLine(`Unknown color parameter - ${args[0]}`);
          playSound('error');
        }
        break;
      case 'win':
        printDosLine('Launching Windows 95 Desktop GUI...');
        playSound('boot');
        closeWindow('win-dos-prompt');
        // Flash desktop open effects on My Computer
        openWindow('win-my-computer');
        break;
      default:
        printDosLine(`Bad command or file name - '${cmd}'`);
        playSound('error');
        break;
    }
  }
}

// 12. RECYCLE BIN FUN & EASTER EGGS
function initRecycleBin() {
  renderRecycleBin();
  
  const emptyBtn = document.getElementById('empty-bin-btn');
  if (emptyBtn) {
    emptyBtn.addEventListener('click', () => {
      if (deletedItems.length === 0) {
        playSound('error');
        alert("The Recycle Bin is already empty.");
        return;
      }
      if (confirm("Are you sure you want to permanently delete these 90s concepts?")) {
        playSound('click');
        deletedItems = [];
        renderRecycleBin();
      }
    });
  }
}

function renderRecycleBin() {
  const container = document.getElementById('recycle-bin-items');
  container.innerHTML = '';

  if (deletedItems.length === 0) {
    container.innerHTML = `<p style="font-size:11px; color:var(--muted-color); font-style:italic; grid-column: 1/-1;">Recycle Bin is empty.</p>`;
    return;
  }

  deletedItems.forEach(item => {
    const div = document.createElement('div');
    div.className = 'deleted-item';
    div.innerHTML = `
      <svg viewBox="0 0 32 32" fill="none"><rect x="6" y="8" width="20" height="20" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="12" x2="12" y2="24" stroke="currentColor"/><line x1="20" y1="12" x2="20" y2="24" stroke="currentColor"/></svg>
      <span>${item.label}</span>
    `;

    div.addEventListener('click', () => {
      playSound('click');
      alert(`ITEM: ${item.label}\n\nREASON DELETED:\n${item.description}`);
    });

    container.appendChild(div);
  });
}
