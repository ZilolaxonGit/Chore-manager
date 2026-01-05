// Storage module for managing chores and team members in localStorage

const Storage = {
    // Keys for localStorage
    CHORES_KEY: 'office_chores',
    TEAM_KEY: 'office_team_members',
    INSTANCES_KEY: 'office_chore_instances',

    // Get all chores from localStorage
    getChores() {
        const chores = localStorage.getItem(this.CHORES_KEY);
        return chores ? JSON.parse(chores) : [];
    },

    // Save chores to localStorage
    saveChores(chores) {
        localStorage.setItem(this.CHORES_KEY, JSON.stringify(chores));
    },

    // Get a single chore by ID
    getChore(id) {
        const chores = this.getChores();
        return chores.find(chore => chore.id === id);
    },

    // Add a new chore
    addChore(choreData) {
        const chores = this.getChores();
        const newChore = {
            id: this.generateId(),
            ...choreData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        chores.push(newChore);
        this.saveChores(chores);
        return newChore;
    },

    // Update an existing chore
    updateChore(id, updates) {
        const chores = this.getChores();
        const index = chores.findIndex(chore => chore.id === id);
        if (index !== -1) {
            chores[index] = {
                ...chores[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            this.saveChores(chores);
            return chores[index];
        }
        return null;
    },

    // Delete a chore
    deleteChore(id) {
        const chores = this.getChores();
        const filtered = chores.filter(chore => chore.id !== id);
        this.saveChores(filtered);

        // Also delete all instances of this chore
        const instances = this.getInstances();
        const filteredInstances = instances.filter(inst => inst.choreId !== id);
        this.saveInstances(filteredInstances);

        return true;
    },

    // Recurring task instance management
    getInstances() {
        const instances = localStorage.getItem(this.INSTANCES_KEY);
        return instances ? JSON.parse(instances) : [];
    },

    saveInstances(instances) {
        localStorage.setItem(this.INSTANCES_KEY, JSON.stringify(instances));
    },

    // Get or create instance for a recurring chore on a specific date
    getOrCreateInstance(choreId, date) {
        const instances = this.getInstances();
        const dateStr = new Date(date).toISOString().split('T')[0];

        let instance = instances.find(inst =>
            inst.choreId === choreId && inst.date === dateStr
        );

        if (!instance) {
            const chore = this.getChore(choreId);
            if (!chore) return null;

            instance = {
                id: this.generateId(),
                choreId: choreId,
                date: dateStr,
                status: chore.status || 'pending',
                createdAt: new Date().toISOString()
            };
            instances.push(instance);
            this.saveInstances(instances);
        }

        return instance;
    },

    // Update instance status
    updateInstance(choreId, date, updates) {
        const instances = this.getInstances();
        const dateStr = new Date(date).toISOString().split('T')[0];

        let instance = instances.find(inst =>
            inst.choreId === choreId && inst.date === dateStr
        );

        if (!instance) {
            // Create new instance
            instance = {
                id: this.generateId(),
                choreId: choreId,
                date: dateStr,
                ...updates,
                createdAt: new Date().toISOString()
            };
            instances.push(instance);
        } else {
            // Update existing instance
            Object.assign(instance, updates);
            instance.updatedAt = new Date().toISOString();
        }

        this.saveInstances(instances);
        return instance;
    },

    // Get instance for a specific chore and date
    getInstance(choreId, date) {
        const instances = this.getInstances();
        const dateStr = new Date(date).toISOString().split('T')[0];
        return instances.find(inst =>
            inst.choreId === choreId && inst.date === dateStr
        );
    },

    // Get chores for a specific date
    getChoresForDate(date) {
        const chores = this.getChores();
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);

        const result = chores.filter(chore => {
            // Check if it's a one-time chore
            if (!chore.recurring) {
                const choreDate = new Date(chore.date);
                choreDate.setHours(0, 0, 0, 0);
                return choreDate.getTime() === targetDate.getTime();
            }

            // Check if recurring chore should appear on this date
            return this.shouldRecurringChoreAppear(chore, targetDate);
        });

        // Apply instance overrides for recurring chores
        return result.map(chore => {
            if (chore.recurring) {
                const instance = this.getInstance(chore.id, targetDate);
                // ALWAYS include displayDate for recurring tasks so we know which instance to update
                return {
                    ...chore,
                    displayDate: new Date(targetDate),
                    status: instance ? instance.status : chore.status,
                    instanceId: instance ? instance.id : null,
                    instanceDate: instance ? instance.date : null
                };
            }
            return chore;
        });
    },

    // Get chores for a date range
    getChoresForDateRange(startDate, endDate) {
        const chores = this.getChores();
        const start = new Date(startDate);
        const end = new Date(endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);

        const result = [];

        chores.forEach(chore => {
            if (!chore.recurring) {
                const choreDate = new Date(chore.date);
                if (choreDate >= start && choreDate <= end) {
                    result.push(chore);
                }
            } else {
                // For recurring chores, check each day in the range
                const current = new Date(start);
                while (current <= end) {
                    if (this.shouldRecurringChoreAppear(chore, current)) {
                        // Create a copy with the specific date
                        const displayDate = new Date(current);
                        const instance = this.getInstance(chore.id, displayDate);

                        result.push({
                            ...chore,
                            displayDate: displayDate,
                            status: instance ? instance.status : chore.status,
                            instanceId: instance ? instance.id : null,
                            instanceDate: instance ? instance.date : null
                        });
                    }
                    current.setDate(current.getDate() + 1);
                }
            }
        });

        return result;
    },

    // Check if a recurring chore should appear on a specific date
    shouldRecurringChoreAppear(chore, targetDate) {
        if (!chore.recurring) return false;

        const choreDate = new Date(chore.date);
        choreDate.setHours(0, 0, 0, 0);
        const target = new Date(targetDate);
        target.setHours(0, 0, 0, 0);

        // Check if target date is before chore start date
        if (target < choreDate) return false;

        // Check if target date is after recurring end date
        if (chore.recurringEnd) {
            const endDate = new Date(chore.recurringEnd);
            endDate.setHours(23, 59, 59, 999);
            if (target > endDate) return false;
        }

        const { recurringType, recurringConfig } = chore;

        switch (recurringType) {
            case 'daily':
                const daysDiff = Math.floor((target - choreDate) / (1000 * 60 * 60 * 24));
                const interval = recurringConfig.interval || 1;
                return daysDiff % interval === 0;

            case 'weekly':
                const weekdays = recurringConfig.weekdays || [];
                const targetDay = target.getDay();
                return weekdays.includes(targetDay);

            case 'monthly':
                const dayOfMonth = recurringConfig.dayOfMonth || choreDate.getDate();
                return target.getDate() === dayOfMonth;

            default:
                return false;
        }
    },

    // Team Members Management (now synced with Auth users)
    getTeamMembers() {
        // Team members are now approved users from the Auth system
        if (typeof Auth !== 'undefined') {
            return Auth.getUsers().filter(u => u.approved).map(u => ({
                id: u.id,
                name: u.name,
                username: u.username,
                email: u.email,
                role: u.role
            }));
        }
        return [];
    },

    saveTeamMembers(members) {
        // No longer used - team members are managed through Auth system
    },

    addTeamMember(name) {
        // No longer used - use Auth.register() and Auth.approveUser() instead
        // This is kept for backwards compatibility with old code
        return { id: this.generateId(), name: name };
    },

    deleteTeamMember(id) {
        // No longer used - use Auth.deleteUser() instead
        if (typeof Auth !== 'undefined') {
            return Auth.deleteUser(id);
        }
        return true;
    },

    // Utility function to generate unique IDs
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Initialize with sample data if empty (requires Auth system)
    initializeSampleData() {
        // Sample data initialization is now handled by super admin after login
        // This prevents conflicts with the new auth system
    }
};

// Initialize sample data on first load
if (typeof window !== 'undefined') {
    Storage.initializeSampleData();
}
