// Calendar rendering module

const Calendar = {
    currentDate: new Date(),
    currentView: 'month',

    // Initialize the calendar
    init() {
        this.render();
    },

    // Render the current view
    render() {
        const container = document.getElementById('calendarContainer');
        container.innerHTML = '';

        switch (this.currentView) {
            case 'month':
                this.renderMonthView(container);
                break;
            case 'week':
                this.renderWeekView(container);
                break;
            case 'day':
                this.renderDayView(container);
                break;
            case 'list':
                this.renderListView(container);
                break;
        }

        this.updatePeriodLabel();
    },

    // Update the period label (e.g., "January 2024")
    updatePeriodLabel() {
        const label = document.getElementById('currentPeriod');
        const options = { year: 'numeric', month: 'long' };

        switch (this.currentView) {
            case 'month':
                label.textContent = this.currentDate.toLocaleDateString('en-US', options);
                break;
            case 'week':
                const weekStart = this.getWeekStart(this.currentDate);
                const weekEnd = this.getWeekEnd(this.currentDate);
                label.textContent = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                break;
            case 'day':
                label.textContent = this.currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                break;
            case 'list':
                label.textContent = 'Upcoming Chores';
                break;
        }
    },

    // Render Month View
    renderMonthView(container) {
        const monthView = document.createElement('div');
        monthView.className = 'month-view';

        // Weekday headers
        const weekdayHeader = document.createElement('div');
        weekdayHeader.className = 'weekday-header';
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        weekdays.forEach(day => {
            const dayDiv = document.createElement('div');
            dayDiv.textContent = day;
            weekdayHeader.appendChild(dayDiv);
        });
        monthView.appendChild(weekdayHeader);

        // Days grid
        const daysGrid = document.createElement('div');
        daysGrid.className = 'days-grid';

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startingDayOfWeek = firstDay.getDay();
        const monthLength = lastDay.getDate();

        // Previous month days
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startingDayOfWeek - 1; i >= 0; i--) {
            const dayNum = prevMonthLastDay - i;
            const date = new Date(year, month - 1, dayNum);
            daysGrid.appendChild(this.createDayCell(dayNum, date, true));
        }

        // Current month days
        for (let day = 1; day <= monthLength; day++) {
            const date = new Date(year, month, day);
            daysGrid.appendChild(this.createDayCell(day, date, false));
        }

        // Next month days
        const remainingCells = 42 - daysGrid.children.length; // 6 rows * 7 days
        for (let day = 1; day <= remainingCells; day++) {
            const date = new Date(year, month + 1, day);
            daysGrid.appendChild(this.createDayCell(day, date, true));
        }

        monthView.appendChild(daysGrid);
        container.appendChild(monthView);
    },

    // Create a day cell for month view
    createDayCell(dayNum, date, isOtherMonth) {
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        if (isOtherMonth) cell.classList.add('other-month');
        if (this.isToday(date)) cell.classList.add('today');

        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = dayNum;
        cell.appendChild(dayNumber);

        const dayChores = document.createElement('div');
        dayChores.className = 'day-chores';

        const chores = Storage.getChoresForDate(date);
        chores.slice(0, 3).forEach(chore => { // Show max 3 chores per day
            const choreItem = this.createChoreItem(chore);
            dayChores.appendChild(choreItem);
        });

        if (chores.length > 3) {
            const moreItem = document.createElement('div');
            moreItem.className = 'chore-item';
            moreItem.textContent = `+${chores.length - 3} more`;
            moreItem.style.cursor = 'pointer';
            dayChores.appendChild(moreItem);
        }

        cell.appendChild(dayChores);

        // Click to add chore on this day (super admin only)
        cell.addEventListener('click', (e) => {
            if (!e.target.closest('.chore-item')) {
                if (typeof Auth !== 'undefined' && Auth.isSuperAdmin()) {
                    window.App.openChoreModal(null, date);
                }
            }
        });

        return cell;
    },

    // Create a chore item element
    createChoreItem(chore) {
        const item = document.createElement('div');
        item.className = `chore-item priority-${chore.priority}`;
        if (chore.status === 'completed') item.classList.add('completed');

        const time = chore.time ? chore.time.substring(0, 5) + ' ' : '';
        item.textContent = time + chore.title;
        item.title = chore.description || chore.title;

        item.addEventListener('click', (e) => {
            e.stopPropagation();
            // Pass the chore object which may contain displayDate for recurring tasks
            window.App.showChoreDetails(chore.id, chore.displayDate || chore.instanceDate || null);
        });

        return item;
    },

    // Render Week View
    renderWeekView(container) {
        const weekView = document.createElement('div');
        weekView.className = 'week-view';

        const weekStart = this.getWeekStart(this.currentDate);
        const days = [];
        for (let i = 0; i < 7; i++) {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + i);
            days.push(day);
        }

        // Week header
        const weekHeader = document.createElement('div');
        weekHeader.className = 'week-header';
        weekHeader.innerHTML = '<div></div>'; // Time column
        days.forEach(day => {
            const headerCell = document.createElement('div');
            headerCell.innerHTML = `${day.toLocaleDateString('en-US', { weekday: 'short' })}<br>${day.getDate()}`;
            if (this.isToday(day)) headerCell.style.fontWeight = 'bold';
            weekHeader.appendChild(headerCell);
        });
        weekView.appendChild(weekHeader);

        // Week grid with time slots
        const weekGrid = document.createElement('div');
        weekGrid.className = 'week-grid';

        const hours = Array.from({ length: 24 }, (_, i) => i);
        hours.forEach(hour => {
            // Time label
            const timeSlot = document.createElement('div');
            timeSlot.className = 'time-slot';
            timeSlot.textContent = `${hour.toString().padStart(2, '0')}:00`;
            weekGrid.appendChild(timeSlot);

            // Day cells for this hour
            days.forEach(day => {
                const dayCell = document.createElement('div');
                dayCell.className = 'week-day-cell';

                const chores = Storage.getChoresForDate(day).filter(chore => {
                    if (chore.time) {
                        const choreHour = parseInt(chore.time.split(':')[0]);
                        return choreHour === hour;
                    }
                    return hour === 9; // Default to 9am if no time
                });

                chores.forEach(chore => {
                    const choreItem = this.createChoreItem(chore);
                    dayCell.appendChild(choreItem);
                });

                weekGrid.appendChild(dayCell);
            });
        });

        weekView.appendChild(weekGrid);
        container.appendChild(weekView);
    },

    // Render Day View
    renderDayView(container) {
        const dayView = document.createElement('div');
        dayView.className = 'day-view';

        const dayViewHeader = document.createElement('div');
        dayViewHeader.className = 'day-view-header';
        dayViewHeader.textContent = this.currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        dayView.appendChild(dayViewHeader);

        const dayTimeline = document.createElement('div');
        dayTimeline.className = 'day-timeline';

        const hours = Array.from({ length: 24 }, (_, i) => i);
        const chores = Storage.getChoresForDate(this.currentDate);

        hours.forEach(hour => {
            const timeLabel = document.createElement('div');
            timeLabel.className = 'time-label';
            timeLabel.textContent = `${hour.toString().padStart(2, '0')}:00`;
            dayTimeline.appendChild(timeLabel);

            const timeBlock = document.createElement('div');
            timeBlock.className = 'time-block';

            const hourChores = chores.filter(chore => {
                if (chore.time) {
                    const choreHour = parseInt(chore.time.split(':')[0]);
                    return choreHour === hour;
                }
                return hour === 9; // Default to 9am if no time
            });

            hourChores.forEach(chore => {
                const choreItem = this.createChoreItem(chore);
                timeBlock.appendChild(choreItem);
            });

            dayTimeline.appendChild(timeBlock);
        });

        dayView.appendChild(dayTimeline);
        container.appendChild(dayView);
    },

    // Render List View
    renderListView(container) {
        const listView = document.createElement('div');
        listView.className = 'list-view';

        // Get all chores and group by date
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 30); // Next 30 days

        const chores = Storage.getChoresForDateRange(startDate, endDate);

        if (chores.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.innerHTML = '<h3>No upcoming chores</h3><p>Click "Add Chore" to get started!</p>';
            listView.appendChild(emptyState);
            container.appendChild(listView);
            return;
        }

        // Group chores by date
        const choresByDate = {};
        chores.forEach(chore => {
            const dateKey = chore.displayDate
                ? chore.displayDate.toISOString().split('T')[0]
                : chore.date;
            if (!choresByDate[dateKey]) {
                choresByDate[dateKey] = [];
            }
            choresByDate[dateKey].push(chore);
        });

        // Sort dates
        const sortedDates = Object.keys(choresByDate).sort();

        sortedDates.forEach(dateKey => {
            const dateGroup = document.createElement('div');
            dateGroup.className = 'list-date-group';

            const dateHeader = document.createElement('div');
            dateHeader.className = 'list-date-header';
            const date = new Date(dateKey);
            dateHeader.textContent = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            dateGroup.appendChild(dateHeader);

            choresByDate[dateKey]
                .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
                .forEach(chore => {
                    const listItem = this.createListChoreItem(chore);
                    dateGroup.appendChild(listItem);
                });

            listView.appendChild(dateGroup);
        });

        container.appendChild(listView);
    },

    // Create a list chore item
    createListChoreItem(chore) {
        const item = document.createElement('div');
        item.className = 'list-chore-item';

        const info = document.createElement('div');
        info.className = 'list-chore-info';

        const title = document.createElement('div');
        title.className = 'list-chore-title';
        title.textContent = chore.title;

        const meta = document.createElement('div');
        meta.className = 'list-chore-meta';
        const timeStr = chore.time ? chore.time.substring(0, 5) : 'All day';
        const assignee = chore.assignedTo ? Storage.getTeamMembers().find(m => m.id === chore.assignedTo)?.name : 'Unassigned';
        meta.innerHTML = `${timeStr} &bull; ${assignee}`;
        if (chore.description) {
            meta.innerHTML += ` &bull; ${chore.description}`;
        }

        info.appendChild(title);
        info.appendChild(meta);

        const status = document.createElement('div');
        status.className = 'list-chore-status';

        const priorityBadge = document.createElement('div');
        priorityBadge.className = `priority-badge ${chore.priority}`;
        priorityBadge.title = `Priority: ${chore.priority}`;

        const statusBadge = document.createElement('div');
        statusBadge.className = `status-badge ${chore.status}`;
        statusBadge.textContent = chore.status.replace('-', ' ');

        status.appendChild(priorityBadge);
        status.appendChild(statusBadge);

        item.appendChild(info);
        item.appendChild(status);

        item.addEventListener('click', () => {
            window.App.showChoreDetails(chore.id, chore.displayDate || chore.instanceDate || null);
        });

        return item;
    },

    // Navigation methods
    goToToday() {
        this.currentDate = new Date();
        this.render();
    },

    goToPrevious() {
        switch (this.currentView) {
            case 'month':
                this.currentDate.setMonth(this.currentDate.getMonth() - 1);
                break;
            case 'week':
                this.currentDate.setDate(this.currentDate.getDate() - 7);
                break;
            case 'day':
                this.currentDate.setDate(this.currentDate.getDate() - 1);
                break;
            case 'list':
                // No navigation for list view
                return;
        }
        this.render();
    },

    goToNext() {
        switch (this.currentView) {
            case 'month':
                this.currentDate.setMonth(this.currentDate.getMonth() + 1);
                break;
            case 'week':
                this.currentDate.setDate(this.currentDate.getDate() + 7);
                break;
            case 'day':
                this.currentDate.setDate(this.currentDate.getDate() + 1);
                break;
            case 'list':
                // No navigation for list view
                return;
        }
        this.render();
    },

    setView(view) {
        this.currentView = view;
        this.render();
    },

    // Utility methods
    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day;
        return new Date(d.setDate(diff));
    },

    getWeekEnd(date) {
        const start = this.getWeekStart(date);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        return end;
    },

    isToday(date) {
        const today = new Date();
        return date.getDate() === today.getDate() &&
               date.getMonth() === today.getMonth() &&
               date.getFullYear() === today.getFullYear();
    }
};
