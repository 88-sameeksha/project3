/* ==========================================================================
   EcoPulse Application Engine - Authentication, Student & Teacher Portals
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Global State
  const state = {
    currentUser: null, // { _id, name, email, role, ecoPoints, level, ... }
    activeRole: 'Student', // 'Student' or 'Teacher'
    activeTab: 'overview',
    stats: {},
    events: [],
    trees: [],
    wasteCampaigns: [],
    donations: [],
    leaderboard: [],
    certificates: [],
    arcade: {
      active: false,
      score: 0,
      timer: 30,
      timerId: null,
      itemsSorted: 0,
      currentItem: null
    }
  };

  // Waste Arcade Item Bank
  const arcadeItems = [
    { name: 'Plastic Soda Bottle', type: 'Plastic', emoji: '🍾' },
    { name: 'Banana Peel', type: 'Organic', emoji: '🍌' },
    { name: 'Old Circuit Board', type: 'E-Waste', emoji: '🔌' },
    { name: 'Cardboard Delivery Box', type: 'Paper', emoji: '📦' },
    { name: 'Disposable Coffee Cup Lid', type: 'Plastic', emoji: '🥤' },
    { name: 'Apple Core', type: 'Organic', emoji: '🍎' },
    { name: 'Dead AA Batteries', type: 'E-Waste', emoji: '🔋' },
    { name: 'Notebook Scrap Paper', type: 'Paper', emoji: '📄' },
    { name: 'Empty Shampoo Bottle', type: 'Plastic', emoji: '🧴' },
    { name: 'Vegetable Trimmings', type: 'Organic', emoji: '🥦' },
    { name: 'Broken Headphones', type: 'E-Waste', emoji: '🎧' },
    { name: 'Newspaper Print', type: 'Paper', emoji: '📰' }
  ];

  // Initialize App & Auth Check
  initParticleBackground();
  initAuthEventListeners();
  initEventListeners();
  checkSession();

  // ==========================================
  // 1. AUTHENTICATION & SESSION MANAGEMENT
  // ==========================================
  function checkSession() {
    const savedUser = localStorage.getItem('ecopulse_user');
    if (savedUser) {
      try {
        state.currentUser = JSON.parse(savedUser);
        showAppShell();
        fetchInitialData();
      } catch (e) {
        showAuthScreen();
      }
    } else {
      showAuthScreen();
    }
  }

  function showAuthScreen() {
    document.getElementById('authScreen').classList.remove('hidden');
    document.getElementById('appShell').classList.add('hidden');
  }

  function showAppShell() {
    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');

    const u = state.currentUser;
    const isTeacher = u && u.role === 'Teacher';

    // Role-based Navbar & Tab switching
    if (isTeacher) {
      document.getElementById('studentNavTabs').classList.add('hidden');
      document.getElementById('teacherNavTabs').classList.remove('hidden');
      document.getElementById('navRoleSub').textContent = 'Teacher Administrative Control Panel';
      document.getElementById('navPointsContainer').classList.add('hidden');
      document.getElementById('navLevelPill').textContent = 'TEACHER ADMIN';
      document.getElementById('navLevelPill').style.background = 'linear-gradient(135deg, #06b6d4, #0284c7)';
      switchTab('teacherControl');
    } else {
      document.getElementById('studentNavTabs').classList.remove('hidden');
      document.getElementById('teacherNavTabs').classList.add('hidden');
      document.getElementById('navRoleSub').textContent = 'Student Environment & Welfare Hub';
      document.getElementById('navPointsContainer').classList.remove('hidden');
      document.getElementById('navLevelPill').textContent = u.level ? u.level.split(' ')[1] || 'Seedling' : 'Seedling';
      switchTab('overview');
    }

    document.getElementById('navStudentName').textContent = u.name;
    document.getElementById('navAvatar').textContent = u.avatar || (isTeacher ? '👨‍🏫' : '🌱');
    if (!isTeacher) document.getElementById('navPoints').textContent = u.ecoPoints || 0;
  }

  function initAuthEventListeners() {
    // Role selector buttons (Student vs Teacher)
    document.querySelectorAll('.role-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        state.activeRole = e.currentTarget.dataset.role;

        document.getElementById('loginRole').value = state.activeRole;
        document.getElementById('registerRole').value = state.activeRole;

        if (state.activeRole === 'Teacher') {
          document.getElementById('gradeGroup').classList.add('hidden');
          document.getElementById('deptGroup').classList.remove('hidden');
          document.getElementById('loginEmail').placeholder = 'teacher@school.edu';
        } else {
          document.getElementById('gradeGroup').classList.remove('hidden');
          document.getElementById('deptGroup').classList.add('hidden');
          document.getElementById('loginEmail').placeholder = 'student@school.edu';
        }
      });
    });

    // Auth Mode Tabs (Login vs Register)
    const loginTabBtn = document.getElementById('authLoginTabBtn');
    const regTabBtn = document.getElementById('authRegisterTabBtn');
    const loginForm = document.getElementById('loginForm');
    const regForm = document.getElementById('registerForm');

    loginTabBtn.addEventListener('click', () => {
      loginTabBtn.classList.add('active');
      regTabBtn.classList.remove('active');
      loginForm.classList.remove('hidden');
      regForm.classList.add('hidden');
    });

    regTabBtn.addEventListener('click', () => {
      regTabBtn.classList.add('active');
      loginTabBtn.classList.remove('active');
      regForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
    });

    // Submit Login
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const role = document.getElementById('loginRole').value;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role })
        });
        const data = await res.json();

        if (!res.ok) {
          return showToast(data.error || 'Login failed', 'warning');
        }

        state.currentUser = data.user;
        localStorage.setItem('ecopulse_user', JSON.stringify(data.user));
        showToast(`Welcome back, ${data.user.name}!`, 'success');
        showAppShell();
        fetchInitialData();
      } catch (err) {
        showToast('Server error during login', 'warning');
      }
    });

    // Submit Register
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value;
      const email = document.getElementById('regEmail').value;
      const password = document.getElementById('regPassword').value;
      const role = document.getElementById('registerRole').value;
      const gradeClass = document.getElementById('regGrade').value;
      const department = document.getElementById('regDept').value;

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role, gradeClass, department })
        });
        const data = await res.json();

        if (!res.ok) {
          return showToast(data.error || 'Registration failed', 'warning');
        }

        state.currentUser = data.user;
        localStorage.setItem('ecopulse_user', JSON.stringify(data.user));
        showToast(`Account created successfully! Welcome ${data.user.name}`, 'success');
        showAppShell();
        fetchInitialData();
      } catch (err) {
        showToast('Server error during registration', 'warning');
      }
    });

    // Logout Button
    document.getElementById('logoutBtn').addEventListener('click', () => {
      localStorage.removeItem('ecopulse_user');
      state.currentUser = null;
      showToast('Logged out successfully', 'info');
      showAuthScreen();
    });
  }

  // ==========================================
  // 2. DATA FETCHING FROM REST API
  // ==========================================
  async function fetchInitialData() {
    try {
      const [statsRes, studentsRes, eventsRes, treesRes, wasteRes, donRes, certsRes] = await Promise.all([
        fetch('/api/stats').then(r => r.json()),
        fetch('/api/students').then(r => r.json()),
        fetch('/api/events').then(r => r.json()),
        fetch('/api/trees').then(r => r.json()),
        fetch('/api/waste').then(r => r.json()),
        fetch('/api/donations').then(r => r.json()),
        fetch('/api/certificates').then(r => r.json())
      ]);

      state.stats = statsRes;
      state.leaderboard = studentsRes;
      if (state.currentUser && state.currentUser.role === 'Student') {
        const updatedSelf = studentsRes.find(s => s._id === state.currentUser._id || s.email === state.currentUser.email);
        if (updatedSelf) {
          state.currentUser = updatedSelf;
          localStorage.setItem('ecopulse_user', JSON.stringify(updatedSelf));
        }
      }
      state.events = eventsRes;
      state.trees = treesRes;
      state.wasteCampaigns = wasteRes;
      state.donations = donRes;
      state.certificates = certsRes;

      renderAllViews();
    } catch (err) {
      console.warn('API Sync notice:', err);
    }
  }

  // ==========================================
  // 3. UI RENDERING PIPELINE
  // ==========================================
  function renderAllViews() {
    renderHeaderNav();
    renderHeroStats();
    renderStudentDashboard();
    renderWasteCampaigns();
    renderTreeGrid();
    renderDonationsList();
    renderEventsGrid();
    renderLeaderboardView();
    renderCertificateCanvas();
    if (state.currentUser && state.currentUser.role === 'Teacher') {
      renderTeacherControlPanel();
    }
  }

  function renderHeaderNav() {
    if (!state.currentUser) return;
    const u = state.currentUser;
    document.getElementById('navStudentName').textContent = u.name;
    document.getElementById('navAvatar').textContent = u.avatar || (u.role === 'Teacher' ? '👨‍🏫' : '🌱');
    if (u.role === 'Student') {
      document.getElementById('navPoints').textContent = u.ecoPoints || 0;
      document.getElementById('navLevelPill').textContent = u.level ? u.level.split(' ')[1] || 'Seedling' : 'Seedling';
    }
  }

  function renderHeroStats() {
    if (!state.stats) return;
    document.getElementById('statTrees').textContent = (state.stats.treesPlanted || 0).toLocaleString();
    document.getElementById('statWaste').innerHTML = `${(state.stats.wasteRecycledKg || 0).toLocaleString()} <small>kg</small>`;
    document.getElementById('statDonations').textContent = (state.stats.itemsDonated || 0).toLocaleString();
    document.getElementById('statHours').textContent = (state.stats.volunteerHours || 0).toLocaleString();
  }

  function renderStudentDashboard() {
    if (!state.currentUser) return;
    const s = state.currentUser;
    document.getElementById('profileName').textContent = s.name;
    document.getElementById('profileGrade').textContent = s.gradeClass || s.department || 'Grade 10';
    document.getElementById('profileLevel').textContent = s.level || (s.role === 'Teacher' ? 'Teacher Admin' : 'Eco Seedling');
    document.getElementById('profilePoints').textContent = s.ecoPoints || 0;
    document.getElementById('profileHours').textContent = s.volunteerHours || 0;
    document.getElementById('profileTrees').textContent = s.treesPlanted || 0;
    document.getElementById('profileAvatar').textContent = s.avatar || (s.role === 'Teacher' ? '👨‍🏫' : '🌱');

    // Progress percentage
    const pct = Math.min(100, Math.floor(((s.ecoPoints || 0) / 200) * 100));
    document.getElementById('levelProgressFill').style.width = `${pct}%`;
    document.getElementById('progressPercent').textContent = `${pct}% to Apprentice`;

    // Activity Log Timeline
    const timeline = document.getElementById('activityTimeline');
    if (s.activityLog && s.activityLog.length > 0) {
      timeline.innerHTML = s.activityLog.slice(0, 5).map(act => `
        <li>
          <div class="act-icon"><i class="fa-solid fa-leaf"></i></div>
          <div class="act-details">
            <p>${escapeHtml(act.action)}</p>
            <span>${new Date(act.date).toLocaleDateString()}</span>
          </div>
          <span class="act-pts">+${act.points} Pts</span>
        </li>
      `).join('');
    } else {
      timeline.innerHTML = '<li><div class="act-details"><p class="text-muted">No activity logged yet. Participate in drives or play the Waste Arcade to earn Eco-Points!</p></div></li>';
    }

    // Spotlight Slider
    const spotlight = document.getElementById('spotlightContainer');
    if (state.events && state.events.length > 0) {
      const topEvent = state.events[0];
      spotlight.innerHTML = `
        <div class="spotlight-card">
          <h4>${escapeHtml(topEvent.title)}</h4>
          <p><i class="fa-solid fa-location-dot"></i> ${escapeHtml(topEvent.location)} | <i class="fa-solid fa-clock"></i> ${escapeHtml(topEvent.date)}</p>
          <button class="btn btn-sm btn-primary mt-2" onclick="openVolunteerModal('${topEvent._id}')">Register Shift (+${topEvent.pointsReward} Pts)</button>
        </div>
      `;
    } else {
      spotlight.innerHTML = `
        <div class="empty-spotlight">
          <p class="text-muted" style="font-size:13px;"><i class="fa-solid fa-calendar-plus text-gold"></i> No spotlight events scheduled yet. Create an event in the <strong>Events & Vol.</strong> tab!</p>
        </div>
      `;
    }
  }

  // ==========================================
  // 4. TEACHER ADMINISTRATIVE CONTROL PANEL
  // ==========================================
  function renderTeacherControlPanel() {
    // 1. Render Program Events in Admin Table
    const eventsBody = document.getElementById('teacherEventsBody');
    if (state.events && state.events.length > 0) {
      eventsBody.innerHTML = state.events.map(e => `
        <tr>
          <td><strong>${escapeHtml(e.title)}</strong></td>
          <td><span class="type-tag">${escapeHtml(e.category)}</span></td>
          <td>${escapeHtml(e.date)}</td>
          <td>${e.registeredVolunteers ? e.registeredVolunteers.length : 0} / ${e.capacity}</td>
          <td>
            <div class="btn-group">
              <button class="btn btn-sm btn-warning" onclick="editEventProgram('${e._id}')" title="Edit Program"><i class="fa-solid fa-pen"></i></button>
              <button class="btn btn-sm btn-danger" onclick="deleteEventProgram('${e._id}')" title="Delete Program"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>
      `).join('');
    } else {
      eventsBody.innerHTML = '<tr><td colspan="5" class="text-muted" style="text-align:center;">No event programs found. Click "Add Event Program" above to create one.</td></tr>';
    }

    // 2. Render Waste Schemes & Saplings
    const schemesContainer = document.getElementById('teacherSchemesContainer');
    let schemesHtml = '<h4 class="sub-header" style="margin-top:10px;"><i class="fa-solid fa-recycle text-teal"></i> Active Recycling Schemes</h4>';
    if (state.wasteCampaigns && state.wasteCampaigns.length > 0) {
      schemesHtml += state.wasteCampaigns.map(w => `
        <div class="campaign-item" style="margin-bottom:10px;">
          <div class="campaign-header">
            <h4>${escapeHtml(w.title)}</h4>
            <button class="btn btn-sm btn-danger" onclick="deleteWasteScheme('${w._id}')"><i class="fa-solid fa-trash"></i> Delete Scheme</button>
          </div>
          <p class="text-muted" style="font-size:12px;">Type: ${escapeHtml(w.type)} | Target: ${w.targetKg} kg | Collected: ${w.collectedKg} kg</p>
        </div>
      `).join('');
    } else {
      schemesHtml += '<p class="text-muted" style="font-size:13px; margin-bottom:16px;">No waste schemes added yet.</p>';
    }

    schemesHtml += '<h4 class="sub-header" style="margin-top:16px;"><i class="fa-solid fa-tree text-green"></i> Registered Saplings</h4>';
    if (state.trees && state.trees.length > 0) {
      schemesHtml += state.trees.map(t => `
        <div class="campaign-item" style="margin-bottom:10px;">
          <div class="campaign-header">
            <h4>${t.treeTag} - ${escapeHtml(t.species)}</h4>
            <button class="btn btn-sm btn-danger" onclick="deleteTreeRegistry('${t._id || t.treeTag}')"><i class="fa-solid fa-trash"></i> Delete</button>
          </div>
          <p class="text-muted" style="font-size:12px;">Location: ${escapeHtml(t.location)} | Adopted By: ${escapeHtml(t.adoptedBy || 'Unadopted')}</p>
        </div>
      `).join('');
    } else {
      schemesHtml += '<p class="text-muted" style="font-size:13px;">No saplings registered yet.</p>';
    }
    schemesContainer.innerHTML = schemesHtml;

    // 3. Populate Student Select for Commendation Form
    const studentSelect = document.getElementById('awardStudentSelect');
    if (state.leaderboard && state.leaderboard.length > 0) {
      studentSelect.innerHTML = state.leaderboard.map(s => `
        <option value="${s._id}">${escapeHtml(s.name)} (${s.gradeClass || 'Grade 10'}) - ${s.ecoPoints || 0} Pts</option>
      `).join('');
    } else {
      studentSelect.innerHTML = '<option value="">No registered students found</option>';
    }

    // 4. Render Donation Verifications Table
    const donBody = document.getElementById('teacherDonationsBody');
    if (state.donations && state.donations.length > 0) {
      donBody.innerHTML = state.donations.map(d => `
        <tr>
          <td><strong>${escapeHtml(d.donorName)}</strong></td>
          <td>${escapeHtml(d.itemType)}</td>
          <td><span class="type-tag">${escapeHtml(d.status || 'Pledged')}</span></td>
          <td>
            <div class="btn-group">
              ${d.status !== 'Received' ? `<button class="btn btn-sm btn-success" onclick="updateDonationStatus('${d._id}', 'Received')"><i class="fa-solid fa-check"></i> Receive</button>` : ''}
              ${d.status !== 'Distributed' ? `<button class="btn btn-sm btn-info" onclick="updateDonationStatus('${d._id}', 'Distributed')"><i class="fa-solid fa-box-open"></i> Distribute</button>` : ''}
            </div>
          </td>
        </tr>
      `).join('');
    } else {
      donBody.innerHTML = '<tr><td colspan="4" class="text-muted" style="text-align:center;">No donation pledges to verify.</td></tr>';
    }
  }

  // Teacher Administrative Actions
  window.editEventProgram = function(eventId) {
    const event = state.events.find(e => e._id === eventId);
    if (!event) return;

    document.getElementById('editEventId').value = eventId;
    document.getElementById('eventTitle').value = event.title;
    document.getElementById('eventCategory').value = event.category;
    document.getElementById('eventPoints').value = event.pointsReward;
    document.getElementById('eventDate').value = event.date;
    document.getElementById('eventTime').value = event.time;
    document.getElementById('eventLocation').value = event.location;
    document.getElementById('eventDesc').value = event.description;
    document.getElementById('saveEventSubmitBtn').innerHTML = '<i class="fa-solid fa-check"></i> Update Event Program';

    document.getElementById('createEventModal').showModal();
  };

  window.deleteEventProgram = async function(eventId) {
    if (!confirm('Are you sure you want to delete this event program?')) return;
    try {
      await fetch(`/api/events/${eventId}`, { method: 'DELETE' });
      showToast('🗑️ Event program deleted.', 'info');
      fetchInitialData();
    } catch (e) { console.error(e); }
  };

  window.deleteWasteScheme = async function(schemeId) {
    if (!confirm('Are you sure you want to delete this waste recycling scheme?')) return;
    try {
      await fetch(`/api/waste/${schemeId}`, { method: 'DELETE' });
      showToast('🗑️ Waste scheme deleted.', 'info');
      fetchInitialData();
    } catch (e) { console.error(e); }
  };

  window.deleteTreeRegistry = async function(treeId) {
    if (!confirm('Are you sure you want to remove this sapling from registry?')) return;
    try {
      await fetch(`/api/trees/${treeId}`, { method: 'DELETE' });
      showToast('🗑️ Sapling registry deleted.', 'info');
      fetchInitialData();
    } catch (e) { console.error(e); }
  };

  window.updateDonationStatus = async function(donationId, newStatus) {
    try {
      await fetch(`/api/donations/${donationId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      showToast(`🎁 Donation status updated to "${newStatus}"!`, 'success');
      fetchInitialData();
    } catch (e) { console.error(e); }
  };

  // Submit Teacher Award Commendation Form
  const teacherAwardForm = document.getElementById('teacherAwardForm');
  if (teacherAwardForm) {
    teacherAwardForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const studentId = document.getElementById('awardStudentSelect').value;
      const bonusPoints = document.getElementById('awardBonusPts').value;
      const newBadge = document.getElementById('awardBadgeSelect').value;
      const teacherNote = document.getElementById('awardTeacherNote').value;

      if (!studentId) return showToast('Please select a student', 'warning');

      try {
        await fetch(`/api/students/${studentId}/award`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bonusPoints, newBadge, teacherNote })
        });
        showToast('🎖️ Commendation & Bonus Points awarded successfully!', 'success');
        e.target.reset();
        fetchInitialData();
      } catch (err) { console.error(err); }
    });
  }

  // ==========================================
  // 5. STANDARD PROGRAM RENDERING & ACTIONS
  // ==========================================
  function renderWasteCampaigns() {
    const list = document.getElementById('wasteCampaignsList');
    if (!state.wasteCampaigns || state.wasteCampaigns.length === 0) {
      list.innerHTML = `
        <div class="empty-state-box">
          <i class="fa-solid fa-recycle text-teal" style="font-size:36px; margin-bottom:10px;"></i>
          <h4>No Active Waste Campaigns</h4>
          <p class="text-muted" style="font-size:13px;">Click <strong>Create Campaign</strong> above to add a plastic or e-waste drive, or play the Waste Arcade on the right!</p>
        </div>
      `;
      return;
    }

    list.innerHTML = state.wasteCampaigns.map(c => {
      const pct = Math.min(100, Math.floor((c.collectedKg / c.targetKg) * 100));
      return `
        <div class="campaign-item">
          <div class="campaign-header">
            <h4>${escapeHtml(c.title)}</h4>
            <span class="type-tag">${escapeHtml(c.type)}</span>
          </div>
          <p class="text-muted" style="font-size:12px;">Collected: <strong>${c.collectedKg} kg</strong> / ${c.targetKg} kg Target</p>
          <div class="campaign-progress">
            <div class="progress-bar-track">
              <div class="progress-bar-fill gradient-fill" style="width: ${pct}%;"></div>
            </div>
            <span style="font-size:12px; font-weight:700;">${pct}%</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderTreeGrid() {
    const grid = document.getElementById('treeGrid');
    if (!state.trees || state.trees.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-box glass-card" style="grid-column: 1 / -1; text-align:center; padding:40px;">
          <i class="fa-solid fa-seedling text-green" style="font-size:48px; margin-bottom:14px;"></i>
          <h3>No Campus Saplings Planted Yet</h3>
          <p class="text-muted" style="margin-bottom:20px;">Be the first to plant a sapling on school grounds!</p>
          <button class="btn btn-primary glow-btn" onclick="document.getElementById('plantTreeModal').showModal()"><i class="fa-solid fa-plus"></i> Plant First Sapling (+30 Pts)</button>
        </div>
      `;
      return;
    }

    grid.innerHTML = state.trees.map(t => {
      const isAdopted = t.adoptedBy && t.adoptedBy !== 'Unadopted';
      return `
        <div class="tree-card glass-card">
          <div class="tree-header">
            <span class="tree-tag">${t.treeTag}</span>
            <span class="tree-stage"><i class="fa-solid fa-seedling text-green"></i> ${t.growthStage}</span>
          </div>
          <h3 class="tree-species">${escapeHtml(t.species)}</h3>
          <p class="tree-location"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(t.location)}</p>

          <div class="water-status-bar">
            <div class="water-info">
              <span>Soil Hydration Status</span>
              <span><strong>${t.waterLevel}%</strong></span>
            </div>
            <div class="water-track">
              <div class="water-fill" style="width: ${t.waterLevel}%;"></div>
            </div>
          </div>

          <div class="tree-footer">
            <span class="adopted-by"><i class="fa-solid fa-user"></i> ${escapeHtml(t.adoptedBy || 'Unadopted')}</span>
            <div class="btn-group">
              <button class="btn btn-sm btn-secondary" onclick="waterTree('${t.treeTag}')" title="Water Sapling"><i class="fa-solid fa-droplet text-cyan"></i> Water (+15 Pts)</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDonationsList() {
    const list = document.getElementById('donationsList');
    if (!state.donations || state.donations.length === 0) {
      list.innerHTML = `
        <div class="empty-state-box" style="text-align:center; padding:30px;">
          <i class="fa-solid fa-box-open text-purple" style="font-size:36px; margin-bottom:10px;"></i>
          <h4>No Donation Pledges Yet</h4>
          <p class="text-muted" style="font-size:13px;">Pledge gently used textbooks, uniforms, or sports gear using the form on the left to earn Eco Points!</p>
        </div>
      `;
      return;
    }

    list.innerHTML = state.donations.map(d => `
      <div class="donation-item">
        <div class="donor-info">
          <h4>${escapeHtml(d.donorName)} pledged ${d.quantity} item(s)</h4>
          <p>${escapeHtml(d.itemType)} • Drop-off: ${escapeHtml(d.dropOffLocation)}</p>
        </div>
        <span class="receipt-tag">${d.receiptCode}</span>
      </div>
    `).join('');
  }

  function renderEventsGrid(filterCategory = 'all') {
    const grid = document.getElementById('eventsGrid');
    if (!state.events || state.events.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-box glass-card" style="grid-column: 1 / -1; text-align:center; padding:40px;">
          <i class="fa-solid fa-calendar-xmark text-gold" style="font-size:48px; margin-bottom:14px;"></i>
          <h3>No Upcoming Initiative Events</h3>
          <p class="text-muted" style="margin-bottom:20px;">Create a new tree plantation drive, waste cleanup, or welfare campaign!</p>
          <button class="btn btn-primary glow-btn" onclick="document.getElementById('createEventModal').showModal()"><i class="fa-solid fa-plus"></i> Create New Event</button>
        </div>
      `;
      return;
    }

    const filtered = filterCategory === 'all' ? state.events : state.events.filter(e => e.category === filterCategory);

    grid.innerHTML = filtered.map(e => `
      <div class="event-card glass-card">
        <div>
          <span class="event-cat-tag">${escapeHtml(e.category)}</span>
          <h3>${escapeHtml(e.title)}</h3>
          <p>${escapeHtml(e.description)}</p>
          <div class="event-details-meta">
            <span><i class="fa-solid fa-calendar"></i> ${escapeHtml(e.date)} at ${escapeHtml(e.time)}</span>
            <span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(e.location)}</span>
            <span><i class="fa-solid fa-users"></i> Volunteers: ${e.registeredVolunteers ? e.registeredVolunteers.length : 0} / ${e.capacity}</span>
          </div>
        </div>
        <div class="event-footer">
          <span class="text-gold" style="font-weight:800; font-size:14px;"><i class="fa-solid fa-bolt"></i> +${e.pointsReward} Pts</span>
          <button class="btn btn-sm btn-primary glow-btn" onclick="openVolunteerModal('${e._id}')"><i class="fa-solid fa-user-plus"></i> Volunteer</button>
        </div>
      </div>
    `).join('');
  }

  function renderLeaderboardView() {
    const list = state.leaderboard;

    const podium = document.getElementById('podiumContainer');
    if (list && list.length >= 3 && list[0].ecoPoints > 0) {
      podium.innerHTML = `
        <div class="podium-place second">
          <span class="podium-avatar">${list[1].avatar || '🌿'}</span>
          <span class="podium-name">${escapeHtml(list[1].name)}</span>
          <div class="podium-block"><span>2nd</span><small>${list[1].ecoPoints} Pts</small></div>
        </div>
        <div class="podium-place first">
          <span class="podium-avatar">${list[0].avatar || '🌱'}</span>
          <span class="podium-name">${escapeHtml(list[0].name)}</span>
          <div class="podium-block"><span>1st 🥇</span><small>${list[0].ecoPoints} Pts</small></div>
        </div>
        <div class="podium-place third">
          <span class="podium-avatar">${list[2].avatar || '🍁'}</span>
          <span class="podium-name">${escapeHtml(list[2].name)}</span>
          <div class="podium-block"><span>3rd</span><small>${list[2].ecoPoints} Pts</small></div>
        </div>
      `;
    } else {
      podium.innerHTML = `<p class="text-muted" style="text-align:center; margin:20px 0;"><i class="fa-solid fa-trophy text-gold"></i> Participate in drives or play the Waste Arcade to claim the top podium!</p>`;
    }

    const tbody = document.getElementById('leaderboardBody');
    if (list && list.length > 0) {
      tbody.innerHTML = list.map((s, idx) => `
        <tr>
          <td><strong>#${idx + 1}</strong></td>
          <td><span style="font-size:18px; margin-right:6px;">${s.avatar || '🌱'}</span> <strong>${escapeHtml(s.name)}</strong></td>
          <td>${escapeHtml(s.gradeClass || 'Grade 10')}</td>
          <td>${(s.badges || ['Eco Seedling']).map(b => `<span class="type-tag" style="margin-right:4px;">${b}</span>`).join('')}</td>
          <td><strong class="text-gold"><i class="fa-solid fa-bolt"></i> ${s.ecoPoints || 0}</strong></td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;" class="text-muted">No student rankings recorded yet.</td></tr>';
    }

    const classStandings = document.getElementById('classStandings');
    classStandings.innerHTML = `
      <div class="class-row">
        <div><strong>🥇 Grade 10-A Champions</strong><br><span class="text-muted" style="font-size:11px;">0 Total Eco Points</span></div>
        <span class="rank-badge">1st Place</span>
      </div>
      <div class="class-row">
        <div><strong>🥈 Grade 11-B Eco Warriors</strong><br><span class="text-muted" style="font-size:11px;">0 Total Eco Points</span></div>
        <span class="type-tag">2nd Place</span>
      </div>
      <div class="class-row">
        <div><strong>🥉 Grade 9-C Seedlings</strong><br><span class="text-muted" style="font-size:11px;">0 Total Eco Points</span></div>
        <span class="type-tag">3rd Place</span>
      </div>
    `;

    const badgesGrid = document.getElementById('badgesGrid');
    const availableBadges = [
      { name: 'Green Thumb', icon: '🌱', desc: 'Watered saplings' },
      { name: 'Zero Waste Hero', icon: '♻️', desc: 'Sorted waste items' },
      { name: 'Generous Heart', icon: '🎁', desc: 'Donated textbooks' },
      { name: 'Tree Warden', icon: '🌳', desc: 'Planted a sapling' },
      { name: 'Planet Champion', icon: '🌎', desc: 'Reached 500+ Pts' }
    ];
    badgesGrid.innerHTML = availableBadges.map(b => `
      <div class="badge-item" title="${b.desc}">
        <div class="badge-icon">${b.icon}</div>
        <div class="badge-name">${b.name}</div>
      </div>
    `).join('');
  }

  // ==========================================
  // 6. WASTE SORTING ARCADE MINI GAME
  // ==========================================
  const startArcadeBtn = document.getElementById('arcadeStartBtn');
  const mainArcadeBtn = document.getElementById('startArcadeBtn');
  if (startArcadeBtn) startArcadeBtn.addEventListener('click', startWasteArcade);
  if (mainArcadeBtn) mainArcadeBtn.addEventListener('click', () => {
    switchTab('waste');
    startWasteArcade();
  });

  function startWasteArcade() {
    state.arcade.active = true;
    state.arcade.score = 0;
    state.arcade.itemsSorted = 0;
    state.arcade.timer = 30;

    document.getElementById('arcadeScore').textContent = '0';
    document.getElementById('arcadeTimer').textContent = '30';
    if (startArcadeBtn) startArcadeBtn.disabled = true;

    nextArcadeItem();

    clearInterval(state.arcade.timerId);
    state.arcade.timerId = setInterval(() => {
      state.arcade.timer--;
      document.getElementById('arcadeTimer').textContent = state.arcade.timer;
      if (state.arcade.timer <= 0) {
        endWasteArcade();
      }
    }, 1000);
  }

  function nextArcadeItem() {
    const randomItem = arcadeItems[Math.floor(Math.random() * arcadeItems.length)];
    state.arcade.currentItem = randomItem;
    document.getElementById('currentItemEmoji').textContent = randomItem.emoji;
    document.getElementById('currentItemName').textContent = randomItem.name;

    const box = document.getElementById('currentItemBox');
    box.style.animation = 'none';
    void box.offsetHeight;
    box.style.animation = 'bounceIn 0.4s ease';
  }

  document.querySelectorAll('.bin-card').forEach(bin => {
    bin.addEventListener('click', () => {
      if (!state.arcade.active || !state.arcade.currentItem) return;

      const selectedType = bin.dataset.type;
      if (selectedType === state.arcade.currentItem.type) {
        state.arcade.score += 10;
        state.arcade.itemsSorted += 1;
        document.getElementById('arcadeScore').textContent = state.arcade.score;
        showToast(`Correct! +10 Score (${state.arcade.currentItem.name})`, 'success');
      } else {
        showToast(`Oops! ${state.arcade.currentItem.name} is ${state.arcade.currentItem.type}`, 'warning');
      }
      nextArcadeItem();
    });
  });

  async function endWasteArcade() {
    clearInterval(state.arcade.timerId);
    state.arcade.active = false;
    if (startArcadeBtn) startArcadeBtn.disabled = false;

    const pointsEarned = Math.floor(state.arcade.score / 2);
    showToast(`🏆 Game Over! Score: ${state.arcade.score} | Earned +${pointsEarned} Eco Points!`, 'success');

    try {
      await fetch('/api/waste/sort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: state.currentUser ? state.currentUser._id : 'STU-101', itemsSorted: state.arcade.itemsSorted, score: state.arcade.score })
      });
      fetchInitialData();
    } catch (e) {
      console.error(e);
    }
  }

  // ==========================================
  // 7. ACTIONS & MODAL FORMS
  // ==========================================
  window.waterTree = async function(treeTag) {
    try {
      await fetch('/api/trees/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ treeTag, studentId: state.currentUser ? state.currentUser._id : 'STU-101' })
      });

      showToast(`💧 Watered ${treeTag}! +15 Eco Points Awarded.`, 'success');

      await fetch('/api/students/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: state.currentUser ? state.currentUser._id : 'STU-101', action: `Watered Sapling ${treeTag}`, points: 15 })
      });

      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  };

  const plantTreeModal = document.getElementById('plantTreeModal');
  if (document.getElementById('plantNewTreeBtn')) {
    document.getElementById('plantNewTreeBtn').addEventListener('click', () => plantTreeModal.showModal());
  }
  if (document.getElementById('closePlantTreeModalBtn')) {
    document.getElementById('closePlantTreeModalBtn').addEventListener('click', () => plantTreeModal.close());
  }

  document.getElementById('plantTreeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const species = document.getElementById('plantTreeSpecies').value;
    const location = document.getElementById('plantTreeLocation').value;

    try {
      await fetch('/api/trees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ species, location })
      });

      await fetch('/api/students/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: state.currentUser ? state.currentUser._id : 'STU-101', action: `Planted Sapling ${species}`, points: 30 })
      });

      showToast(`🌱 Registered new sapling: ${species}! (+30 Pts)`, 'success');
      plantTreeModal.close();
      e.target.reset();
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  });

  const campaignModal = document.getElementById('createCampaignModal');
  if (document.getElementById('openCreateCampaignBtn')) {
    document.getElementById('openCreateCampaignBtn').addEventListener('click', () => campaignModal.showModal());
  }
  if (document.getElementById('closeCampaignModalBtn')) {
    document.getElementById('closeCampaignModalBtn').addEventListener('click', () => campaignModal.close());
  }

  document.getElementById('createCampaignForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('campaignTitle').value;
    const type = document.getElementById('campaignType').value;
    const targetKg = document.getElementById('campaignTarget').value;
    const endDate = document.getElementById('campaignEndDate').value;

    try {
      await fetch('/api/waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, type, targetKg, endDate })
      });

      showToast(`♻️ Published Waste Campaign: ${title}!`, 'success');
      campaignModal.close();
      e.target.reset();
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  });

  document.getElementById('donationForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const itemType = document.getElementById('donateItemType').value;
    const description = document.getElementById('donateDescription').value;
    const targetDrive = document.getElementById('donateDrive').value;
    const dropOffLocation = document.getElementById('donateLocation').value;

    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: state.currentUser ? state.currentUser._id : 'STU-101',
          donorName: state.currentUser ? state.currentUser.name : 'Student Leader',
          itemType: `${itemType} (${description})`,
          quantity: 1,
          targetDrive,
          dropOffLocation
        })
      }).then(r => r.json());

      showToast(`🎁 Donation Pledged! Receipt Code: ${res.receiptCode || 'DON-SUCCESS'} (+10 Pts)`, 'success');
      e.target.reset();
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  });

  const eventModal = document.getElementById('createEventModal');
  const volunteerModal = document.getElementById('volunteerModal');

  document.getElementById('openCreateEventModalBtn').addEventListener('click', () => {
    document.getElementById('editEventId').value = '';
    document.getElementById('createEventForm').reset();
    document.getElementById('saveEventSubmitBtn').innerHTML = '<i class="fa-solid fa-check"></i> Publish Event Program';
    eventModal.showModal();
  });
  document.getElementById('closeEventModalBtn').addEventListener('click', () => eventModal.close());
  document.getElementById('closeVolunteerModalBtn').addEventListener('click', () => volunteerModal.close());

  document.getElementById('createEventForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('editEventId').value;
    const newEvent = {
      title: document.getElementById('eventTitle').value,
      category: document.getElementById('eventCategory').value,
      date: document.getElementById('eventDate').value,
      time: document.getElementById('eventTime').value,
      location: document.getElementById('eventLocation').value,
      description: document.getElementById('eventDesc').value,
      pointsReward: Number(document.getElementById('eventPoints').value) || 50
    };

    try {
      if (editId) {
        // Teacher Edit Mode
        await fetch(`/api/events/${editId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newEvent)
        });
        showToast('🎉 Event Program Updated Successfully!', 'success');
      } else {
        // Create Mode
        await fetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newEvent)
        });
        showToast('🎉 New Event Program Published Successfully!', 'success');
      }

      eventModal.close();
      e.target.reset();
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  });

  window.openVolunteerModal = function(eventId) {
    const event = state.events.find(e => e._id === eventId);
    if (!event) return;

    document.getElementById('volunteerEventId').value = eventId;
    document.getElementById('volunteerEventSummary').innerHTML = `
      <h4>${escapeHtml(event.title)}</h4>
      <p style="font-size:12px; color:var(--text-muted);"><i class="fa-solid fa-calendar"></i> ${escapeHtml(event.date)} | <i class="fa-solid fa-location-dot"></i> ${escapeHtml(event.location)}</p>
    `;
    volunteerModal.showModal();
  };

  document.getElementById('volunteerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const eventId = document.getElementById('volunteerEventId').value;
    const studentName = document.getElementById('volunteerStudentName').value;
    const role = document.getElementById('volunteerRole').value;

    try {
      await fetch(`/api/events/${eventId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: state.currentUser ? state.currentUser._id : 'STU-101', studentName, role })
      });

      await fetch('/api/students/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: state.currentUser ? state.currentUser._id : 'STU-101', action: `Registered for Event Volunteer Shift`, points: 50 })
      });

      showToast(`🎟️ Volunteer Registration Confirmed for ${role}! (+50 Pts)`, 'success');
      volunteerModal.close();
      fetchInitialData();
    } catch (err) {
      console.error(err);
    }
  });

  document.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      e.target.classList.add('active');
      renderEventsGrid(e.target.dataset.filter);
    });
  });

  // ==========================================
  // 8. CANVAS CERTIFICATE GENERATOR
  // ==========================================
  const canvas = document.getElementById('certCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  document.getElementById('updateCertBtn').addEventListener('click', renderCertificateCanvas);

  function renderCertificateCanvas() {
    if (!ctx) return;

    const name = document.getElementById('certStudentName').value || (state.currentUser ? state.currentUser.name : 'Student Leader');
    const title = document.getElementById('certEventTitle').value || 'School Eco Welfare Drive';
    const role = document.getElementById('certRole').value || 'Eco Volunteer Participant';
    const points = document.getElementById('certPoints').value || '50';
    const date = document.getElementById('certDate').value || '2026-08-09';

    ctx.clearRect(0, 0, 900, 630);

    const bgGradient = ctx.createLinearGradient(0, 0, 900, 630);
    bgGradient.addColorStop(0, '#0f172a');
    bgGradient.addColorStop(1, '#064e3b');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, 900, 630);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 860, 590);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 836, 566);

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(450, 315, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ECOPULSE SCHOOL ENVIRONMENTAL & WELFARE COUNCIL', 450, 90);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 36px Outfit, sans-serif';
    ctx.fillText('CERTIFICATE OF ECO-EXCELLENCE', 450, 145);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px Plus Jakarta Sans, sans-serif';
    ctx.fillText('This certificate is proudly awarded to', 450, 195);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px Outfit, sans-serif';
    ctx.fillText(name.toUpperCase(), 450, 255);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(250, 275);
    ctx.lineTo(650, 275);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`for active participation as`, 450, 320);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText(role, 450, 360);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px Plus Jakarta Sans, sans-serif';
    ctx.fillText(`in the initiative "${title}" earning +${points} Eco Points.`, 450, 400);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Issued Date: ${date}`, 70, 520);
    ctx.fillText(`Serial: CERT-2026-${Math.floor(1000 + Math.random() * 9000)}`, 70, 545);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.font = '42px sans-serif';
    ctx.fillText('🎖️', 450, 530);
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('OFFICIAL SEAL', 450, 560);
    ctx.restore();

    ctx.textAlign = 'right';
    ctx.fillText('Dr. Elena Vance', 830, 520);
    ctx.fillText('Director, School Welfare Board', 830, 545);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(680, 500);
    ctx.lineTo(830, 500);
    ctx.stroke();
  }

  document.getElementById('downloadCertBtn').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `EcoPulse_Certificate_${(state.currentUser ? state.currentUser.name : 'Student').replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('💾 Certificate PNG downloaded successfully!', 'success');
  });

  document.getElementById('printCertBtn').addEventListener('click', () => {
    const dataUrl = canvas.toDataURL('image/png');
    const win = window.open('');
    win.document.write(`<img src="${dataUrl}" style="width:100%; border:0;" onload="window.print();window.close();"/>`);
    win.document.close();
  });

  // ==========================================
  // 9. NAVIGATION, PARTICLES & THEME
  // ==========================================
  function initEventListeners() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.dataset.tab;
        switchTab(targetTab);
      });
    });

    const themeBtn = document.getElementById('themeToggleBtn');
    themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      const isLight = document.body.classList.contains('light-theme');
      themeBtn.innerHTML = isLight ? '<i class="fa-solid fa-sun text-gold"></i>' : '<i class="fa-solid fa-moon"></i>';
    });

    document.getElementById('resetDataBtn').addEventListener('click', async () => {
      if (confirm('Are you sure you want to clear all initiatives data and reset the portal?')) {
        try {
          await fetch('/api/reset', { method: 'DELETE' });
          showToast('🗑️ Portal initiatives reset!', 'info');
          fetchInitialData();
        } catch (e) { console.error(e); }
      }
    });

    document.getElementById('refreshActivityBtn').addEventListener('click', fetchInitialData);
  }

  function switchTab(tabId) {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

    const btn = document.querySelector(`.nav-btn[data-tab="${tabId}"]`);
    const pane = document.getElementById(tabId);

    if (btn && pane) {
      btn.classList.add('active');
      pane.classList.add('active');
      state.activeTab = tabId;
      if (tabId === 'certificates') renderCertificateCanvas();
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid fa-circle-check text-green"></i> <span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideInRight 0.3s reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function initParticleBackground() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = Array.from({ length: 40 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 3 + 1,
      speedX: (Math.random() - 0.5) * 0.4,
      speedY: -Math.random() * 0.6 - 0.2,
      opacity: Math.random() * 0.5 + 0.2
    }));

    function animate() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y < 0) p.y = height;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        ctx.fillStyle = `rgba(16, 185, 129, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(animate);
    }
    animate();
  }
});
