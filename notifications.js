// Notifications module for browser notifications

const Notifications = {
    permission: 'default',
    checkInterval: null,

    // Initialize notifications
    init() {
        this.permission = Notification.permission;
        this.updateNotificationButton();

        // Check for due chores every minute
        if (this.permission === 'granted') {
            this.startChecking();
        }
    },

    // Request notification permission
    async requestPermission() {
        if (!('Notification' in window)) {
            alert('This browser does not support notifications');
            return false;
        }

        try {
            const permission = await Notification.requestPermission();
            this.permission = permission;
            this.updateNotificationButton();

            if (permission === 'granted') {
                this.showTestNotification();
                this.startChecking();
                return true;
            } else {
                alert('Notification permission denied. You can enable it in your browser settings.');
                return false;
            }
        } catch (error) {
            console.error('Error requesting notification permission:', error);
            return false;
        }
    },

    // Update notification button text
    updateNotificationButton() {
        const btn = document.getElementById('notificationBtn');
        if (!btn) return;

        switch (this.permission) {
            case 'granted':
                btn.textContent = 'Notifications Enabled';
                btn.classList.remove('btn-secondary');
                btn.classList.add('btn-primary');
                btn.disabled = true;
                break;
            case 'denied':
                btn.textContent = 'Notifications Blocked';
                btn.disabled = true;
                break;
            default:
                btn.textContent = 'Enable Notifications';
                break;
        }
    },

    // Show a test notification
    showTestNotification() {
        this.sendNotification(
            'Notifications Enabled!',
            'You will now receive reminders for upcoming chores.',
            null
        );
    },

    // Send a notification
    sendNotification(title, body, choreId) {
        if (this.permission !== 'granted') return;

        const notification = new Notification(title, {
            body: body,
            icon: this.getNotificationIcon(),
            badge: this.getNotificationIcon(),
            tag: choreId || 'general',
            requireInteraction: false,
            silent: false
        });

        notification.onclick = () => {
            window.focus();
            if (choreId) {
                window.App.showChoreDetails(choreId);
            }
            notification.close();
        };

        // Auto close after 10 seconds
        setTimeout(() => notification.close(), 10000);
    },

    // Get notification icon (using a data URL for a simple icon)
    getNotificationIcon() {
        // Simple SVG icon as data URL
        return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8Y2lyY2xlIGN4PSIzMiIgY3k9IjMyIiByPSIzMiIgZmlsbD0iIzRmNDZlNSIvPgogIDxwYXRoIGQ9Ik0yMCAyOGg4di04aDh2OGg4djhoLTh2OGgtOHYtOGgtOHYtOHoiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=';
    },

    // Start checking for due chores
    startChecking() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
        }

        // Check immediately
        this.checkDueChores();

        // Then check every minute
        this.checkInterval = setInterval(() => {
            this.checkDueChores();
        }, 60000); // 60 seconds
    },

    // Stop checking for due chores
    stopChecking() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    },

    // Check for chores that are due soon
    checkDueChores() {
        if (this.permission !== 'granted') return;

        // Get current user session
        const session = typeof Auth !== 'undefined' ? Auth.getCurrentSession() : null;
        if (!session) return; // Not logged in

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const chores = Storage.getChoresForDate(today);

        chores.forEach(chore => {
            // Only notify for chores assigned to the current user
            if (chore.assignedTo !== session.userId) return;
            // Skip completed chores
            if (chore.status === 'completed') return;

            // Check if chore has a time
            if (!chore.time) return;

            // Parse chore time
            const [hours, minutes] = chore.time.split(':').map(Number);
            const choreTime = new Date(today);
            choreTime.setHours(hours, minutes, 0, 0);

            // Check if chore is due in the next 15 minutes
            const timeDiff = choreTime - now;
            const minutesDiff = Math.floor(timeDiff / 60000);

            // Notify if due in 15 minutes (and not already notified)
            if (minutesDiff === 15) {
                const notifiedKey = `notified_${chore.id}_${today.toISOString().split('T')[0]}`;
                if (!sessionStorage.getItem(notifiedKey)) {
                    const assignee = chore.assignedTo
                        ? Storage.getTeamMembers().find(m => m.id === chore.assignedTo)?.name
                        : 'Someone';

                    this.sendNotification(
                        `Chore Due Soon: ${chore.title}`,
                        `${assignee} should complete this chore at ${chore.time}`,
                        chore.id
                    );

                    sessionStorage.setItem(notifiedKey, 'true');
                }
            }

            // Notify if overdue (and not already notified)
            if (minutesDiff < 0 && minutesDiff > -60) {
                const overdueKey = `overdue_${chore.id}_${today.toISOString().split('T')[0]}`;
                if (!sessionStorage.getItem(overdueKey)) {
                    const assignee = chore.assignedTo
                        ? Storage.getTeamMembers().find(m => m.id === chore.assignedTo)?.name
                        : 'Someone';

                    this.sendNotification(
                        `Overdue Chore: ${chore.title}`,
                        `${assignee} should have completed this chore at ${chore.time}`,
                        chore.id
                    );

                    sessionStorage.setItem(overdueKey, 'true');
                }
            }
        });
    }
};

// Initialize notifications when page loads
if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        Notifications.init();
    });
}
