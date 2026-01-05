// Authentication and user management module

const Auth = {
    USERS_KEY: 'office_users',
    PENDING_USERS_KEY: 'office_pending_users',
    CURRENT_USER_KEY: 'office_current_user',
    SESSION_KEY: 'office_session',

    // Initialize authentication system
    init() {
        this.initializeSuperAdmin();
    },

    // Create default super admin if no users exist
    initializeSuperAdmin() {
        const users = this.getUsers();
        if (users.length === 0) {
            const superAdmin = {
                id: this.generateId(),
                username: 'admin',
                password: this.hashPassword('admin123'),
                role: 'super_admin',
                name: 'Super Administrator',
                email: '',
                approved: true,
                createdAt: new Date().toISOString()
            };
            users.push(superAdmin);
            this.saveUsers(users);
            console.log('Super admin created - Username: admin, Password: admin123');
        }
    },

    // Get all users
    getUsers() {
        const users = localStorage.getItem(this.USERS_KEY);
        return users ? JSON.parse(users) : [];
    },

    // Save users
    saveUsers(users) {
        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    },

    // Get pending users (awaiting approval)
    getPendingUsers() {
        const pending = localStorage.getItem(this.PENDING_USERS_KEY);
        return pending ? JSON.parse(pending) : [];
    },

    // Save pending users
    savePendingUsers(users) {
        localStorage.setItem(this.PENDING_USERS_KEY, JSON.stringify(users));
    },

    // Register a new user (goes to pending)
    register(username, password, name, email) {
        // Validate inputs
        if (!username || !password || !name) {
            return { success: false, message: 'Username, password, and name are required' };
        }

        // Check if username already exists (in users or pending)
        const users = this.getUsers();
        const pendingUsers = this.getPendingUsers();

        if (users.find(u => u.username === username)) {
            return { success: false, message: 'Username already exists' };
        }

        if (pendingUsers.find(u => u.username === username)) {
            return { success: false, message: 'Username already pending approval' };
        }

        // Create pending user
        const newUser = {
            id: this.generateId(),
            username: username.trim(),
            password: this.hashPassword(password),
            role: 'user',
            name: name.trim(),
            email: email ? email.trim() : '',
            approved: false,
            createdAt: new Date().toISOString()
        };

        pendingUsers.push(newUser);
        this.savePendingUsers(pendingUsers);

        return { success: true, message: 'Registration submitted. Please wait for admin approval.' };
    },

    // Login
    login(username, password) {
        const users = this.getUsers();
        const user = users.find(u => u.username === username);

        if (!user) {
            return { success: false, message: 'Invalid username or password' };
        }

        if (this.hashPassword(password) !== user.password) {
            return { success: false, message: 'Invalid username or password' };
        }

        if (!user.approved) {
            return { success: false, message: 'Account pending approval' };
        }

        // Create session
        const session = {
            userId: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            loginTime: new Date().toISOString()
        };

        localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
        return { success: true, user: session };
    },

    // Logout
    logout() {
        localStorage.removeItem(this.SESSION_KEY);
        window.location.href = 'login.html';
    },

    // Get current session
    getCurrentSession() {
        const session = localStorage.getItem(this.SESSION_KEY);
        return session ? JSON.parse(session) : null;
    },

    // Get current user full details
    getCurrentUser() {
        const session = this.getCurrentSession();
        if (!session) return null;

        const users = this.getUsers();
        return users.find(u => u.id === session.userId);
    },

    // Check if user is logged in
    isLoggedIn() {
        return this.getCurrentSession() !== null;
    },

    // Check if current user is super admin
    isSuperAdmin() {
        const session = this.getCurrentSession();
        return session && session.role === 'super_admin';
    },

    // Require login (redirect if not logged in)
    requireLogin() {
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    },

    // Require super admin (redirect if not super admin)
    requireSuperAdmin() {
        if (!this.isSuperAdmin()) {
            alert('Access denied. Super admin privileges required.');
            return false;
        }
        return true;
    },

    // Approve pending user
    approveUser(userId) {
        const pendingUsers = this.getPendingUsers();
        const userIndex = pendingUsers.findIndex(u => u.id === userId);

        if (userIndex === -1) {
            return { success: false, message: 'User not found' };
        }

        const user = pendingUsers[userIndex];
        user.approved = true;
        user.approvedAt = new Date().toISOString();

        // Move to approved users
        const users = this.getUsers();
        users.push(user);
        this.saveUsers(users);

        // Remove from pending
        pendingUsers.splice(userIndex, 1);
        this.savePendingUsers(pendingUsers);

        return { success: true, message: 'User approved successfully' };
    },

    // Reject pending user
    rejectUser(userId) {
        const pendingUsers = this.getPendingUsers();
        const filtered = pendingUsers.filter(u => u.id !== userId);
        this.savePendingUsers(filtered);
        return { success: true, message: 'User registration rejected' };
    },

    // Delete user (super admin only)
    deleteUser(userId) {
        const session = this.getCurrentSession();
        if (session && session.userId === userId) {
            return { success: false, message: 'Cannot delete your own account' };
        }

        const users = this.getUsers();
        const filtered = users.filter(u => u.id !== userId);
        this.saveUsers(filtered);
        return { success: true, message: 'User deleted successfully' };
    },

    // Update user
    updateUser(userId, updates) {
        const users = this.getUsers();
        const index = users.findIndex(u => u.id === userId);

        if (index !== -1) {
            // Don't allow changing role or approval status through this method
            delete updates.role;
            delete updates.approved;

            users[index] = {
                ...users[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            this.saveUsers(users);
            return { success: true, message: 'User updated successfully' };
        }

        return { success: false, message: 'User not found' };
    },

    // Change password
    changePassword(userId, oldPassword, newPassword) {
        const users = this.getUsers();
        const user = users.find(u => u.id === userId);

        if (!user) {
            return { success: false, message: 'User not found' };
        }

        if (this.hashPassword(oldPassword) !== user.password) {
            return { success: false, message: 'Current password is incorrect' };
        }

        user.password = this.hashPassword(newPassword);
        this.saveUsers(users);
        return { success: true, message: 'Password changed successfully' };
    },

    // Simple password hashing (for demo - in production use proper hashing)
    hashPassword(password) {
        // Simple hash - in production, use bcrypt or similar
        let hash = 0;
        const str = password + 'office_salt_key';
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    },

    // Generate unique ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Get pending users count (for badge)
    getPendingCount() {
        return this.getPendingUsers().length;
    },

    // Sync team members with users (when user is approved, they become a team member)
    syncUsersToTeamMembers() {
        // This is called when the system needs to ensure users and team members are synced
        // Since we merged them, we don't need separate team member storage
        // The team members are now just approved users
    }
};

// Initialize auth system
if (typeof window !== 'undefined') {
    Auth.init();
}
