// Main application module with authentication and role-based access

const App = {
    currentChoreId: null,
    currentChoreDate: null,
    currentSession: null,
    choreModal: null,
    userModal: null,
    choreSidebar: null,

    // Initialize the application
    init() {
        // Check if user is logged in
        if (!Auth.requireLogin()) {
            return;
        }

        this.currentSession = Auth.getCurrentSession();
        this.setupElements();
        this.setupEventListeners();
        this.updateUIForRole();
        Calendar.init();
        this.populateTeamDropdown();
        this.updatePendingBadge();
    },

    // Setup DOM element references
    setupElements() {
        this.choreModal = document.getElementById('choreModal');
        this.userModal = document.getElementById('userModal');
        this.choreSidebar = document.getElementById('choreSidebar');
    },

    // Update UI based on user role
    updateUIForRole() {
        const session = this.currentSession;

        // Update welcome text
        document.getElementById('welcomeText').textContent = `Welcome, ${session.name}`;

        // Show/hide buttons based on role
        if (session.role === 'super_admin') {
            document.getElementById('addChoreBtn').style.display = 'inline-block';
            document.getElementById('manageUsersBtn').style.display = 'inline-flex';
        } else {
            document.getElementById('addChoreBtn').style.display = 'none';
            document.getElementById('manageUsersBtn').style.display = 'none';
        }
    },

    // Update pending users badge
    updatePendingBadge() {
        if (!Auth.isSuperAdmin()) return;

        const count = Auth.getPendingCount();
        const badge = document.getElementById('pendingBadge');

        if (count > 0) {
            badge.textContent = count;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    },

    // Setup event listeners
    setupEventListeners() {
        // View selector buttons
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                Calendar.setView(e.target.dataset.view);
            });
        });

        // Calendar navigation
        document.getElementById('prevBtn').addEventListener('click', () => Calendar.goToPrevious());
        document.getElementById('nextBtn').addEventListener('click', () => Calendar.goToNext());
        document.getElementById('todayBtn').addEventListener('click', () => Calendar.goToToday());

        // Header buttons
        const addChoreBtn = document.getElementById('addChoreBtn');
        if (addChoreBtn) {
            addChoreBtn.addEventListener('click', () => this.openChoreModal());
        }

        const manageUsersBtn = document.getElementById('manageUsersBtn');
        if (manageUsersBtn) {
            manageUsersBtn.addEventListener('click', () => this.openUserModal());
        }

        document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
        document.getElementById('notificationBtn').addEventListener('click', () => Notifications.requestPermission());

        // Chore modal
        this.setupChoreModal();

        // User modal
        this.setupUserModal();

        // Sidebar
        document.getElementById('closeSidebar').addEventListener('click', () => this.closeSidebar());
    },

    // Setup chore modal
    setupChoreModal() {
        const modal = this.choreModal;
        const form = document.getElementById('choreForm');
        const closeBtn = modal.querySelector('.close');
        const cancelBtns = modal.querySelectorAll('.cancel-btn');
        const deleteBtn = document.getElementById('deleteChoreBtn');
        const recurringCheckbox = document.getElementById('choreRecurring');
        const recurringOptions = document.getElementById('recurringOptions');
        const recurringType = document.getElementById('recurringType');

        // Close modal
        closeBtn.addEventListener('click', () => this.closeChoreModal());
        cancelBtns.forEach(btn => btn.addEventListener('click', () => this.closeChoreModal()));

        // Close on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeChoreModal();
        });

        // Toggle recurring options
        recurringCheckbox.addEventListener('change', (e) => {
            recurringOptions.style.display = e.target.checked ? 'block' : 'none';
        });

        // Toggle recurring type options
        recurringType.addEventListener('change', (e) => {
            document.getElementById('dailyOptions').style.display = e.target.value === 'daily' ? 'block' : 'none';
            document.getElementById('weeklyOptions').style.display = e.target.value === 'weekly' ? 'block' : 'none';
            document.getElementById('monthlyOptions').style.display = e.target.value === 'monthly' ? 'block' : 'none';
        });

        // Form submit
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveChore();
        });

        // Delete button
        deleteBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to delete this chore?')) {
                this.deleteChore();
            }
        });
    },

    // Setup user modal
    setupUserModal() {
        const modal = this.userModal;
        const closeBtn = modal.querySelector('.close');
        const cancelBtn = modal.querySelector('.cancel-btn');

        // Close modal
        closeBtn.addEventListener('click', () => this.closeUserModal());
        cancelBtn.addEventListener('click', () => this.closeUserModal());

        // Close on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeUserModal();
        });
    },

    // Open chore modal (super admin only)
    openChoreModal(choreId = null, defaultDate = null) {
        if (!Auth.isSuperAdmin()) {
            alert('Only super admins can add or edit chores.');
            return;
        }

        this.currentChoreId = choreId;
        const modal = this.choreModal;
        const form = document.getElementById('choreForm');
        const modalTitle = document.getElementById('modalTitle');
        const deleteBtn = document.getElementById('deleteChoreBtn');

        // Reset form
        form.reset();
        document.getElementById('recurringOptions').style.display = 'none';
        document.getElementById('dailyOptions').style.display = 'block';
        document.getElementById('weeklyOptions').style.display = 'none';
        document.getElementById('monthlyOptions').style.display = 'none';

        if (choreId) {
            // Edit mode
            modalTitle.textContent = 'Edit Chore';
            deleteBtn.style.display = 'block';

            const chore = Storage.getChore(choreId);
            if (chore) {
                document.getElementById('choreTitle').value = chore.title;
                document.getElementById('choreDescription').value = chore.description || '';
                document.getElementById('choreDate').value = chore.date;
                document.getElementById('choreTime').value = chore.time || '';
                document.getElementById('choreAssignee').value = chore.assignedTo || '';
                document.getElementById('chorePriority').value = chore.priority || 'medium';
                document.getElementById('choreStatus').value = chore.status || 'pending';

                if (chore.recurring) {
                    document.getElementById('choreRecurring').checked = true;
                    document.getElementById('recurringOptions').style.display = 'block';
                    document.getElementById('recurringType').value = chore.recurringType;
                    document.getElementById('recurringEnd').value = chore.recurringEnd || '';

                    // Set type-specific options
                    if (chore.recurringType === 'daily') {
                        document.getElementById('dailyInterval').value = chore.recurringConfig.interval || 1;
                        document.getElementById('dailyOptions').style.display = 'block';
                    } else if (chore.recurringType === 'weekly') {
                        document.getElementById('weeklyOptions').style.display = 'block';
                        const weekdays = chore.recurringConfig.weekdays || [];
                        document.querySelectorAll('#weeklyOptions input[type="checkbox"]').forEach(cb => {
                            cb.checked = weekdays.includes(parseInt(cb.value));
                        });
                    } else if (chore.recurringType === 'monthly') {
                        document.getElementById('monthlyOptions').style.display = 'block';
                        document.getElementById('monthlyDay').value = chore.recurringConfig.dayOfMonth || 1;
                    }
                }
            }
        } else {
            // Add mode
            modalTitle.textContent = 'Add Chore';
            deleteBtn.style.display = 'none';

            // Set default date if provided
            if (defaultDate) {
                const dateStr = defaultDate.toISOString().split('T')[0];
                document.getElementById('choreDate').value = dateStr;
            } else {
                // Set to today
                const today = new Date().toISOString().split('T')[0];
                document.getElementById('choreDate').value = today;
            }
        }

        modal.classList.add('active');
    },

    // Close chore modal
    closeChoreModal() {
        this.choreModal.classList.remove('active');
        this.currentChoreId = null;
    },

    // Save chore (super admin only)
    saveChore() {
        if (!Auth.isSuperAdmin()) {
            alert('Only super admins can save chores.');
            return;
        }

        const choreData = {
            title: document.getElementById('choreTitle').value,
            description: document.getElementById('choreDescription').value,
            date: document.getElementById('choreDate').value,
            time: document.getElementById('choreTime').value,
            assignedTo: document.getElementById('choreAssignee').value,
            priority: document.getElementById('chorePriority').value,
            status: document.getElementById('choreStatus').value,
            recurring: document.getElementById('choreRecurring').checked
        };

        if (choreData.recurring) {
            const recurringType = document.getElementById('recurringType').value;
            choreData.recurringType = recurringType;
            choreData.recurringEnd = document.getElementById('recurringEnd').value;

            // Get type-specific config
            if (recurringType === 'daily') {
                choreData.recurringConfig = {
                    interval: parseInt(document.getElementById('dailyInterval').value) || 1
                };
            } else if (recurringType === 'weekly') {
                const weekdays = [];
                document.querySelectorAll('#weeklyOptions input[type="checkbox"]:checked').forEach(cb => {
                    weekdays.push(parseInt(cb.value));
                });
                choreData.recurringConfig = { weekdays };
            } else if (recurringType === 'monthly') {
                choreData.recurringConfig = {
                    dayOfMonth: parseInt(document.getElementById('monthlyDay').value) || 1
                };
            }
        }

        if (this.currentChoreId) {
            // Update existing chore
            Storage.updateChore(this.currentChoreId, choreData);
        } else {
            // Add new chore
            Storage.addChore(choreData);
        }

        this.closeChoreModal();
        Calendar.render();
    },

    // Delete chore (super admin only)
    deleteChore() {
        if (!Auth.isSuperAdmin()) {
            alert('Only super admins can delete chores.');
            return;
        }

        if (this.currentChoreId) {
            Storage.deleteChore(this.currentChoreId);
            this.closeChoreModal();
            this.closeSidebar();
            Calendar.render();
        }
    },

    // Show chore details in sidebar
    showChoreDetails(choreId, displayDate = null) {
        const chore = Storage.getChore(choreId);
        if (!chore) return;

        // Store the display date for recurring task instances
        this.currentChoreDate = displayDate;

        // If this is a recurring task and we have a display date, get the instance status
        if (chore.recurring && displayDate) {
            const instance = Storage.getInstance(choreId, displayDate);
            if (instance) {
                chore.status = instance.status;
            }
        }

        const sidebar = this.choreSidebar;
        const detailsContainer = document.getElementById('choreDetails');

        // Build details HTML
        const assignee = chore.assignedTo
            ? Storage.getTeamMembers().find(m => m.id === chore.assignedTo)?.name || 'Unknown'
            : 'Unassigned';

        const dateStr = new Date(chore.date).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        let recurringStr = 'No';
        if (chore.recurring) {
            switch (chore.recurringType) {
                case 'daily':
                    recurringStr = `Every ${chore.recurringConfig.interval || 1} day(s)`;
                    break;
                case 'weekly':
                    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                    const weekdayNames = (chore.recurringConfig.weekdays || []).map(d => days[d]).join(', ');
                    recurringStr = `Weekly on ${weekdayNames}`;
                    break;
                case 'monthly':
                    recurringStr = `Monthly on day ${chore.recurringConfig.dayOfMonth || 1}`;
                    break;
            }
        }

        // Check if current user can edit this chore
        const canEdit = Auth.isSuperAdmin();
        const canToggleStatus = Auth.isSuperAdmin() || chore.assignedTo === this.currentSession.userId;

        detailsContainer.innerHTML = `
            <div class="detail-group">
                <div class="detail-label">Title</div>
                <div class="detail-value"><strong>${chore.title}</strong></div>
            </div>

            ${chore.description ? `
                <div class="detail-group">
                    <div class="detail-label">Description</div>
                    <div class="detail-value">${chore.description}</div>
                </div>
            ` : ''}

            <div class="detail-group">
                <div class="detail-label">Date</div>
                <div class="detail-value">${dateStr}</div>
            </div>

            ${chore.time ? `
                <div class="detail-group">
                    <div class="detail-label">Time</div>
                    <div class="detail-value">${chore.time}</div>
                </div>
            ` : ''}

            <div class="detail-group">
                <div class="detail-label">Assigned To</div>
                <div class="detail-value">${assignee}</div>
            </div>

            <div class="detail-group">
                <div class="detail-label">Priority</div>
                <div class="detail-value">
                    <span class="priority-badge ${chore.priority}"></span>
                    ${chore.priority.charAt(0).toUpperCase() + chore.priority.slice(1)}
                </div>
            </div>

            <div class="detail-group">
                <div class="detail-label">Status</div>
                <div class="detail-value">
                    <span class="status-badge ${chore.status}">${chore.status.replace('-', ' ')}</span>
                </div>
            </div>

            <div class="detail-group">
                <div class="detail-label">Recurring</div>
                <div class="detail-value">${recurringStr}</div>
            </div>

            ${chore.recurring && chore.recurringEnd ? `
                <div class="detail-group">
                    <div class="detail-label">Recurring Until</div>
                    <div class="detail-value">${new Date(chore.recurringEnd).toLocaleDateString('en-US')}</div>
                </div>
            ` : ''}

            <div class="sidebar-actions">
                ${canEdit ? `<button class="btn btn-primary" onclick="App.openChoreModal('${chore.id}')">Edit</button>` : ''}
                ${canEdit ? `<button class="btn btn-danger" onclick="App.deleteChoreFromSidebar('${chore.id}')">Delete</button>` : ''}
                ${canToggleStatus ? `
                    <button class="btn btn-secondary" onclick="App.toggleChoreStatus('${chore.id}')">
                        ${chore.status === 'completed' ? 'Mark Incomplete' : 'Mark Complete'}
                    </button>
                ` : ''}
            </div>
        `;

        sidebar.classList.add('active');
    },

    // Close sidebar
    closeSidebar() {
        this.choreSidebar.classList.remove('active');
    },

    // Toggle chore status (users can toggle their own chores, super admin can toggle any)
    toggleChoreStatus(choreId) {
        const chore = Storage.getChore(choreId);
        if (!chore) return;

        // Check permission
        const canToggle = Auth.isSuperAdmin() || chore.assignedTo === this.currentSession.userId;
        if (!canToggle) {
            alert('You can only change the status of chores assigned to you.');
            return;
        }

        // For recurring tasks, update the instance for the specific date
        if (chore.recurring && this.currentChoreDate) {
            const instance = Storage.getInstance(choreId, this.currentChoreDate);
            const currentStatus = instance ? instance.status : chore.status;
            const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
            Storage.updateInstance(choreId, this.currentChoreDate, { status: newStatus });
            this.showChoreDetails(choreId, this.currentChoreDate);
        } else {
            // For non-recurring tasks, update the base chore
            const newStatus = chore.status === 'completed' ? 'pending' : 'completed';
            Storage.updateChore(choreId, { status: newStatus });
            this.showChoreDetails(choreId);
        }

        Calendar.render();
    },

    // Delete chore from sidebar (super admin only)
    deleteChoreFromSidebar(choreId) {
        if (!Auth.isSuperAdmin()) {
            alert('Only super admins can delete chores.');
            return;
        }

        if (confirm('Are you sure you want to delete this chore?')) {
            Storage.deleteChore(choreId);
            this.closeSidebar();
            Calendar.render();
        }
    },

    // Open user modal (super admin only)
    openUserModal() {
        if (!Auth.isSuperAdmin()) {
            alert('Only super admins can manage users.');
            return;
        }

        this.renderUserLists();
        this.userModal.classList.add('active');
    },

    // Close user modal
    closeUserModal() {
        this.userModal.classList.remove('active');
    },

    // Render pending and approved users
    renderUserLists() {
        this.renderPendingUsers();
        this.renderApprovedUsers();
    },

    // Render pending users
    renderPendingUsers() {
        const container = document.getElementById('pendingUsersList');
        const pendingUsers = Auth.getPendingUsers();

        if (pendingUsers.length === 0) {
            container.innerHTML = '<p style="padding: 15px; text-align: center; color: #6b7280;">No pending user registrations</p>';
            return;
        }

        container.innerHTML = pendingUsers.map(user => `
            <div class="user-item pending-user-item">
                <div class="user-item-info">
                    <div class="user-item-name">${user.name}</div>
                    <div class="user-item-meta">
                        Username: ${user.username}
                        ${user.email ? ` • Email: ${user.email}` : ''}
                        • Registered: ${new Date(user.createdAt).toLocaleDateString()}
                    </div>
                </div>
                <div class="user-item-actions">
                    <button class="btn btn-primary btn-small" onclick="App.approveUser('${user.id}')">Approve</button>
                    <button class="btn btn-danger btn-small" onclick="App.rejectUser('${user.id}')">Reject</button>
                </div>
            </div>
        `).join('');
    },

    // Render approved users
    renderApprovedUsers() {
        const container = document.getElementById('approvedUsersList');
        const users = Auth.getUsers().filter(u => u.approved);

        if (users.length === 0) {
            container.innerHTML = '<li style="list-style: none; padding: 20px; text-align: center; color: #6b7280;">No approved users yet</li>';
            return;
        }

        container.innerHTML = users.map(user => `
            <li>
                <div style="flex: 1;">
                    <strong>${user.name}</strong>
                    <span class="role-badge ${user.role}">${user.role.replace('_', ' ')}</span>
                    <br>
                    <small style="color: #6b7280;">
                        Username: ${user.username}
                        ${user.email ? ` • ${user.email}` : ''}
                    </small>
                </div>
                ${user.role !== 'super_admin' ? `
                    <button class="btn btn-danger btn-small" onclick="App.deleteUser('${user.id}')">Remove</button>
                ` : '<small style="color: #6b7280;">Super Admin</small>'}
            </li>
        `).join('');
    },

    // Approve user
    approveUser(userId) {
        const result = Auth.approveUser(userId);
        if (result.success) {
            this.renderUserLists();
            this.updatePendingBadge();
            this.populateTeamDropdown();
            alert(result.message);
        } else {
            alert(result.message);
        }
    },

    // Reject user
    rejectUser(userId) {
        if (confirm('Are you sure you want to reject this user registration?')) {
            const result = Auth.rejectUser(userId);
            if (result.success) {
                this.renderUserLists();
                this.updatePendingBadge();
                alert(result.message);
            }
        }
    },

    // Delete user
    deleteUser(userId) {
        if (confirm('Are you sure you want to remove this user? This action cannot be undone.')) {
            const result = Auth.deleteUser(userId);
            if (result.success) {
                this.renderUserLists();
                this.populateTeamDropdown();
                Calendar.render();
                alert(result.message);
            } else {
                alert(result.message);
            }
        }
    },

    // Populate team dropdown in chore form
    populateTeamDropdown() {
        const select = document.getElementById('choreAssignee');
        const currentValue = select.value;
        const members = Storage.getTeamMembers();

        select.innerHTML = '<option value="">Unassigned</option>' +
            members.map(member => `<option value="${member.id}">${member.name}</option>`).join('');

        // Restore previous value if it still exists
        if (currentValue && members.find(m => m.id === currentValue)) {
            select.value = currentValue;
        }
    }
};

// Initialize app when DOM is ready
if (typeof window !== 'undefined') {
    window.App = App;
    window.addEventListener('DOMContentLoaded', () => {
        App.init();
    });
}
