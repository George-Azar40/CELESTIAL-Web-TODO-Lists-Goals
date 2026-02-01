const API_URL = 'https://localhost:7190/api';
let authToken = localStorage.getItem('celestial_token');
let userData = JSON.parse(localStorage.getItem('celestial_user') || '{}');

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    updateAuthStateUI();
    if (authToken) {
        refreshData();
    } else {
        showSection('dashboard');
        // If not logged in, we could redirect to landing or show locked state
    }
    setupEventListeners();
}

async function apiFetch(endpoint, options = {}) {
    options.headers = options.headers || {};
    if (authToken) {
        options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    if (options.body && typeof options.body === 'object') {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${API_URL}/${endpoint}`, options);

    if (response.status === 401) {
        handleLogout();
        new bootstrap.Modal(document.getElementById('loginModal')).show();
        throw new Error('Unauthorized');
    }

    return response;
}

function updateAuthStateUI() {
    const authButtons = document.getElementById('auth-buttons');
    const logoutBtn = document.getElementById('btn-logout');
    const dashboardSection = document.getElementById('dashboard-section');
    const protectedLinks = document.querySelectorAll('.protected-link');

    if (authToken) {
        if (authButtons) authButtons.style.setProperty('display', 'none', 'important');
        if (logoutBtn) {
            logoutBtn.style.setProperty('display', 'block', 'important');
            if (userData.username) {
                logoutBtn.innerText = `Exit (${userData.username})`;
            }
        }
        protectedLinks.forEach(link => link.classList.remove('d-none'));
        if (dashboardSection) dashboardSection.classList.remove('d-none');
    } else {
        if (authButtons) authButtons.style.setProperty('display', 'flex', 'important');
        if (logoutBtn) logoutBtn.style.setProperty('display', 'none', 'important');

        protectedLinks.forEach(link => link.classList.add('d-none'));
        if (dashboardSection) dashboardSection.classList.add('d-none');

        // Clear data if not logged in
        const taskCount = document.getElementById('task-count');
        const goalCount = document.getElementById('goal-count');
        const rate = document.getElementById('completion-rate');
        if (taskCount) taskCount.innerText = '--';
        if (goalCount) goalCount.innerText = '--';
        if (rate) rate.innerText = '--%';
    }
}

function showSignal(message, type = 'info') {
    const container = document.getElementById('star-signals');
    const signal = document.createElement('div');
    signal.className = `star-signal ${type}`;

    let icon = 'bi-info-circle';
    if (type === 'success') icon = 'bi-check-circle';
    if (type === 'warning') icon = 'bi-exclamation-triangle';
    if (type === 'error') icon = 'bi-x-circle';

    signal.innerHTML = `<i class="bi ${icon}"></i> <span>${message}</span>`;
    container.appendChild(signal);

    setTimeout(() => {
        signal.style.opacity = '0';
        setTimeout(() => signal.remove(), 300);
    }, 4000);
}

function handleLogout() {
    authToken = null;
    userData = {};
    localStorage.removeItem('celestial_token');
    localStorage.removeItem('celestial_user');
    updateAuthStateUI();
    location.reload(); // Quickest way to reset state
}

function setupEventListeners() {
    setupNavigation();
    setupForms();
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.id.replace('nav-', '');
            showSection(section);

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

function showSection(sectionId) {
    const sections = ['dashboard', 'goals', 'tasks', 'mission-control', 'profile'];
    sections.forEach(s => {
        const el = document.getElementById(`${s}-section`);
        if (s === sectionId) {
            el.classList.remove('d-none');
            el.classList.add('section-active');
        } else {
            if (el) {
                el.classList.add('d-none');
                el.classList.remove('section-active');
            }
        }
    });
}

async function refreshData() {
    try {
        const [tasksRes, goalsRes] = await Promise.all([
            apiFetch('Tasks'),
            apiFetch('Goals')
        ]);

        const tasks = await tasksRes.json();
        const goals = await goalsRes.json();

        updateDashboard(tasks, goals);
        updateStarChart(tasks);
        renderTasks(tasks);
        renderGoals(goals);
        updateGoalSelects(goals);
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

function updateDashboard(tasks, goals) {
    document.getElementById('goal-count').textContent = goals.length;
    document.getElementById('task-count').textContent = tasks.length;

    const completedTasks = tasks.filter(t => t.isCompleted).length;
    const rate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
    document.getElementById('completion-rate').textContent = `${rate}%`;

    // Recent tasks
    const recentList = document.getElementById('recent-tasks-list');
    recentList.innerHTML = tasks.slice(0, 5).map(task => `
        <div class="task-item">
            <input type="checkbox" class="form-check-input me-3" ${task.isCompleted ? 'checked' : ''} onchange="toggleTask(${task.id})">
            <span class="${task.isCompleted ? 'completed' : ''}">${task.title}</span>
            <span class="ms-auto priority-badge priority-${task.priority}">${task.priority}</span>
        </div>
    `).join('');

    // Featured Goal
    const featuredEl = document.getElementById('featured-goal');
    if (goals.length > 0) {
        const goal = goals[0];
        featuredEl.innerHTML = `
            <h5>${goal.title}</h5>
            <p class="small text-muted">${goal.description}</p>
            <div class="progress bg-dark mb-2" style="height: 10px;">
                <div class="progress-bar bg-primary" style="width: ${goal.tasks.length > 0 ? (goal.tasks.filter(t => t.isCompleted).length / goal.tasks.length) * 100 : 0}%"></div>
            </div>
            <small class="text-info">${new Date(goal.targetDate).toLocaleDateString()}</small>
        `;
    } else {
        featuredEl.innerHTML = '<p class="text-muted">No goals established yet.</p>';
    }
}

function updateStarChart(tasks) {
    const container = document.getElementById('star-chart');
    const counts = {
        High: tasks.filter(t => t.priority === 'High').length,
        Medium: tasks.filter(t => t.priority === 'Medium').length,
        Low: tasks.filter(t => t.priority === 'Low').length
    };

    const max = Math.max(...Object.values(counts), 1);

    container.innerHTML = Object.keys(counts).map(key => `
        <div class="chart-bar" style="height: ${(counts[key] / max) * 100}%;" data-value="${counts[key]}"></div>
    `).join('');
}

function renderTasks(tasks) {
    const tbody = document.getElementById('tasks-table-body');
    tbody.innerHTML = tasks.map(task => `
        <tr>
            <td>
                <input type="checkbox" class="form-check-input" ${task.isCompleted ? 'checked' : ''} onchange="toggleTask(${task.id})">
            </td>
            <td>
                <div class="fw-bold ${task.isCompleted ? 'completed' : ''}">${task.title}</div>
                <small class="text-muted">${task.description || ''}</small>
            </td>
            <td><span class="priority-badge priority-${task.priority}">${task.priority}</span></td>
            <td>${task.goal ? task.goal.title : '<span class="text-muted">None</span>'}</td>
            <td class="text-end">
                <button class="btn btn-sm text-danger" onclick="deleteTask(${task.id})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderGoals(goals) {
    const list = document.getElementById('goals-list');
    list.innerHTML = goals.map(goal => `
        <div class="col-md-6 col-lg-4">
            <div class="glass-card p-4">
                <div class="d-flex justify-content-between">
                    <h5>${goal.title}</h5>
                    <button class="btn btn-sm text-danger" onclick="deleteGoal(${goal.id})"><i class="bi bi-trash"></i></button>
                </div>
                <p class="small text-muted mb-3">${goal.description}</p>
                <div class="d-flex justify-content-between small mb-1">
                    <span>Progress</span>
                    <span>${goal.tasks.length} Missions</span>
                </div>
                <div class="progress bg-dark mb-3" style="height: 6px;">
                    <div class="progress-bar bg-primary" style="width: ${goal.tasks.length > 0 ? (goal.tasks.filter(t => t.isCompleted).length / goal.tasks.length) * 100 : 0}%"></div>
                </div>
                <p class="small text-info mb-0"><i class="bi bi-calendar-event me-2"></i>${new Date(goal.targetDate).toLocaleDateString()}</p>
            </div>
        </div>
    `).join('');
}

function updateGoalSelects(goals) {
    const select = document.getElementById('taskGoalId');
    if (select) {
        select.innerHTML = '<option value="">None</option>' + goals.map(g => `
            <option value="${g.id}">${g.title}</option>
        `).join('');
    }
}

async function toggleTask(id) {
    const response = await apiFetch(`Tasks/${id}`);
    const task = await response.json();
    task.isCompleted = !task.isCompleted;

    await apiFetch(`Tasks/${id}`, {
        method: 'PUT',
        body: task
    });
    refreshData();
}

async function deleteTask(id) {
    if (confirm('Decommission this mission?')) {
        await apiFetch(`Tasks/${id}`, { method: 'DELETE' });
        refreshData();
    }
}

async function deleteGoal(id) {
    if (confirm('Relinquish this goal and all associated missions?')) {
        await apiFetch(`Goals/${id}`, { method: 'DELETE' });
        refreshData();
    }
}

function setupForms() {
    document.getElementById('goalForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!authToken) {
            showSignal('You must sign in to establish goals.', 'warning');
            const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
            loginModal.show();
            return;
        }

        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.targetDate = new Date(data.targetDate).toISOString();
        data.isAchieved = false;

        try {
            const res = await apiFetch('Goals', {
                method: 'POST',
                body: data
            });

            if (res.ok) {
                showSignal('New celestial goal established.', 'success');
                const modalEl = document.getElementById('goalModal');
                bootstrap.Modal.getInstance(modalEl).hide();
                e.target.reset();
                await refreshData();
            } else {
                showSignal('Mission failed: Unauthorized access.', 'error');
            }
        } catch (err) {
            console.error(err);
            showSignal('Mission failed: Could not create goal.', 'error');
        }
    });

    document.getElementById('taskForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!authToken) {
            showSignal('Sign in required to deploy missions.', 'warning');
            const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
            loginModal.show();
            return;
        }

        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        data.isCompleted = false;
        if (data.goalId === "") data.goalId = null;
        else data.goalId = parseInt(data.goalId);

        try {
            const res = await apiFetch('Tasks', {
                method: 'POST',
                body: data
            });

            if (res.ok) {
                showSignal('Mission deployed successfully.', 'success');
                const modalEl = document.getElementById('taskModal');
                bootstrap.Modal.getInstance(modalEl).hide();
                e.target.reset();
                await refreshData();
            } else {
                showSignal('Deployment failed: Server rejected mission.', 'error');
            }
        } catch (err) {
            console.error(err);
            showSignal('Deployment failed: Check your parameters.', 'error');
        }
    });

    // Auth Event Listeners
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        const res = await fetch(`${API_URL}/Auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            const result = await res.json();
            authToken = result.token;
            userData = { username: result.username, fullName: result.fullName };
            localStorage.setItem('celestial_token', authToken);
            localStorage.setItem('celestial_user', JSON.stringify(userData));

            showSignal(`Welcome back, Commander ${result.username}`, 'success');
            bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
            e.target.reset();
            initApp();
        } else {
            showSignal('Authentication failed. Sequence invalid.', 'error');
        }
    });

    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());

        const res = await fetch(`${API_URL}/Auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            showSignal('Astronaut profile created. You may now sign in.', 'success');
            bootstrap.Modal.getInstance(document.getElementById('registerModal')).hide();
            e.target.reset();
        } else {
            showSignal('Profile creation failed. Callsign may be taken.', 'error');
        }
    });

    document.getElementById('contactForm').addEventListener('submit', (e) => {
        e.preventDefault();
        showSignal('Signal received by the Commander.', 'info');
        e.target.reset();
    });

    document.getElementById('reportForm').addEventListener('submit', (e) => {
        e.preventDefault();
        showSignal('Anomaly logged. Engineering team notified.', 'warning');
        e.target.reset();
    });
}
