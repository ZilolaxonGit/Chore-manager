# Office Chore Manager

A web-based chore management application with role-based access control for organizing and tracking office chores with calendar views, recurring tasks, team assignments, and browser notifications.

## Features

### User Management & Authentication
- **Login System**: Secure username and password authentication
- **Self-Registration**: Users can register and await super admin approval
- **Role-Based Access Control**:
  - **Super Admin**: Full control - create, edit, delete chores and manage users
  - **Regular Users**: View all chores, receive notifications for assigned tasks, can only mark their own tasks as complete
- **User Approval System**: Super admin must approve new user registrations

### Chore Management
- **Multiple Calendar Views**: Month, Week, Day, and List views (like Outlook)
- **Full CRUD Operations** (Super Admin only): Add, edit, delete chores
- **Recurring Chores**: Support for daily, weekly, and monthly recurring patterns
- **Team Assignments**: Assign chores to team members
- **Priority Levels**: Set high, medium, or low priority for chores
- **Status Tracking**: Track chores as pending, in-progress, or completed
- **Status Updates** (All Users): Users can mark their assigned chores as complete

### Notifications & Alerts
- **Browser Notifications**: Get reminded 15 minutes before assigned chores are due
- **Filtered Notifications**: Users only receive notifications for their own assigned tasks
- **Overdue Alerts**: Automatic alerts for overdue tasks

### Technical Features
- **Mobile Responsive**: Works on desktop, tablet, and mobile devices
- **Local Storage**: All data stored locally in your browser
- **Vanilla JavaScript**: No external dependencies required

## Getting Started

### First Time Setup

1. **Open the Login Page**: Open `login.html` in a modern web browser

2. **Login as Super Admin**:
   - Username: `admin`
   - Password: `admin123`
   - **IMPORTANT**: Change these credentials immediately after first login!

3. **Approve Users** (Super Admin):
   - When users register, they appear in the "Pending Approvals" section
   - Click "Manage Users" to see pending registrations
   - Approve or reject user registrations

### For Regular Users

1. **Register an Account**:
   - Click the "Register" tab on the login page
   - Fill in your full name, username, and password
   - Optional: Add your email address
   - Click "Register"
   - Wait for super admin approval

2. **After Approval**:
   - Login with your username and password
   - You will see all office chores in the calendar
   - You can only mark chores assigned to you as complete
   - You'll receive notifications only for your assigned tasks

### For Super Admins

1. **Manage Users**:
   - Click "Manage Users" button
   - See pending registration requests with a red badge indicator
   - Approve or reject new user registrations
   - Remove users if needed (cannot remove yourself)

2. **Manage Chores**:
   - Click "+ Add Chore" to create new chores
   - Click on any day in the Month view to quick-add a chore
   - Click on chores to view details and edit/delete
   - Assign chores to team members
   - Set up recurring patterns for regular tasks

## User Permissions

### Super Admin Can:
- Create, edit, and delete chores
- Assign chores to any team member
- Approve or reject user registrations
- Remove users from the system
- Change status of any chore
- View all chores and notifications

### Regular Users Can:
- View all office chores in calendar
- Click on chores to see full details
- Mark their assigned chores as complete/incomplete
- Receive notifications for their own assigned tasks only
- Update personal account information

### Regular Users Cannot:
- Create new chores
- Edit chore details (title, description, date, assignee, etc.)
- Delete chores
- Assign chores to others
- Manage other users

## Using the Calendar

- **Switch Views**: Use the Month/Week/Day/List buttons to change views
- **Navigate**: Use Prev/Next buttons or click "Today" to go to current date
- **View Chore Details**: Click on any chore to see full details in the sidebar
- **Mark Complete**: Click on your assigned chores and select "Mark Complete"
- **Quick Add** (Super Admin Only): In Month view, click on any day to create a chore for that date

## Recurring Chore Patterns

- **Daily**: Repeat every N days (e.g., every day, every 2 days)
- **Weekly**: Repeat on specific days of the week (e.g., Monday and Friday)
- **Monthly**: Repeat on a specific day of the month (e.g., 1st of every month)
- **End Date**: Optionally set an end date for recurring chores

## Notifications

Browser notifications will alert you:
- **15 minutes before** your assigned chore is due
- When your assigned chore becomes **overdue**
- **Only for chores assigned to you**

Note:
- Click "Enable Notifications" and grant permission when prompted
- Notifications only work when the browser tab is open
- You will only receive notifications for tasks assigned to you

## Security Notes

- **Change Default Password**: The default super admin credentials (admin/admin123) should be changed immediately
- **Passwords**: User passwords are hashed before storage (simple hash for demo - use proper hashing in production)
- **Local Storage**: All data is stored in browser localStorage
- **No Server**: This is a client-side only application with no backend server

## Data Storage

All data is stored locally in your browser's localStorage:
- User accounts and passwords
- Pending user registrations
- All chore data
- Team member information

**Important**:
- Data persists between sessions
- Data is private to your browser
- Clearing browser data will delete all chores and user accounts
- Each user on the same computer shares the same data (localStorage is per-browser, not per-user)

## Technical Details

### Files
- `login.html` - Login and registration page
- `index.html` - Main application interface
- `auth.js` - Authentication and user management
- `storage.js` - Data persistence layer
- `calendar.js` - Calendar rendering engine
- `notifications.js` - Browser notification system
- `app.js` - Main application logic with role-based access
- `styles.css` - Responsive styling

### Browser Requirements
- Modern browser with localStorage support (Chrome, Firefox, Safari, Edge)
- JavaScript must be enabled
- For notifications: Latest browser versions

## Tips

- **For Super Admins**:
  - Check the pending users badge regularly for new registrations
  - Use recurring chores for regular office maintenance tasks
  - Set priorities to highlight important chores
  - Assign chores fairly among team members

- **For All Users**:
  - Enable notifications to stay on top of your assigned tasks
  - Mark tasks as "In Progress" when you start working on them
  - Complete chores promptly to keep the office running smoothly
  - Use the List view to see all upcoming chores at a glance

## Troubleshooting

**Can't login?**
- Ensure you're using the correct username and password
- If you just registered, wait for super admin approval
- Default super admin: username `admin`, password `admin123`

**Not receiving notifications?**
- Click "Enable Notifications" and grant browser permission
- Check that the chore is assigned to you
- Ensure the browser tab is open
- Notifications appear 15 minutes before due time

**Can't edit or delete chores?**
- Only super admins can edit/delete chores
- Regular users can only mark their assigned chores as complete

**Pending users badge not showing?**
- The badge only appears for super admins when there are pending registrations
- Regular users don't see this badge
