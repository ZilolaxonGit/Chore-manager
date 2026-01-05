# Office Chore Manager

## What This Project Is

A client-side web application for managing office chores with role-based access control, calendar views, recurring tasks, and browser notifications. Built with vanilla JavaScript, HTML, and CSS - no frameworks or build tools required.

**Tech Stack:**
- Vanilla JavaScript (ES6+)
- HTML5
- CSS3 (with CSS Grid and Flexbox)
- Browser APIs: localStorage, Notification API

## Project Purpose

Enables office teams to:
- Track and assign chores with calendar visualization
- Implement role-based permissions (super admin vs. regular users)
- Schedule recurring tasks (daily, weekly, monthly)
- Receive browser notifications for assigned tasks
- Manage user registrations with approval workflow

## Project Structure

```
/
├── login.html              # Authentication entry point
├── index.html              # Main application interface
├── auth.js                 # Authentication & user management module
├── storage.js              # Data persistence layer (localStorage)
├── calendar.js             # Calendar rendering engine (Month/Week/Day/List views)
├── notifications.js        # Browser notification system
├── app.js                  # Main application logic & event handling
├── styles.css              # Responsive styling
└── README.md               # End-user documentation
```

## Key Architecture Points

**Module Organization:**
- Each JS file exports a singleton object (Auth, Storage, Calendar, Notifications, App)
- Modules communicate via global window object and direct function calls
- No bundler or module system - scripts loaded via `<script>` tags in order

**Data Flow:**
- All data persists in browser localStorage (auth.js:11-14, storage.js:4-6)
- Auth module manages users and sessions (auth.js:61-82)
- Storage module manages chores and syncs team members from Auth (storage.js:159-171)
- App module orchestrates UI and enforces permissions (app.js:11-23)

**Key Directories/Concepts:**
- **Authentication**: login.html + auth.js handle user login, registration, approval
- **Calendar Views**: calendar.js renders Month (calendar.js:70-151), Week (calendar.js:184-234), Day (calendar.js:237-286), List (calendar.js:289-381)
- **Permissions**: Role checks via Auth.isSuperAdmin() (auth.js:97-100) control UI/actions
- **Modals**: Chore form (index.html:129-170), User management (index.html:174-201)

## Running the Application

**Development:**
```bash
# No build step required - open directly in browser
open login.html
# or
python -m http.server 8000  # If CORS issues occur
```

**Testing:**
- No automated tests currently
- Manual testing via browser
- Default credentials: username `admin`, password `admin123`

**Production:**
- Deploy HTML/CSS/JS files to any static host
- No server-side components required
- All data stored in user's browser localStorage

## Essential File References

**Permission Enforcement:**
- Auth role checks: auth.js:97-100, auth.js:102-110
- UI role updates: app.js:34-48
- Super admin only operations: app.js:168-172, app.js:250-254, app.js:303-307

**Data Models:**
- User object: auth.js:48-57
- Chore object: storage.js:28-36
- Session object: auth.js:75-80

**Modal/Sidebar Patterns:**
- Chore modal setup: app.js:106-149
- User modal setup: app.js:152-165
- Sidebar details: app.js:318-426

**Recurring Task Logic:**
- Date matching: storage.js:118-156
- Schedule patterns: storage.js:138-155

## Additional Documentation

When working on specific features, refer to:
- `.claude/docs/architectural_patterns.md` - Module pattern, RBAC, data flow, UI patterns
- `README.md` - End-user documentation, setup instructions, permissions reference

## Common Tasks

**Add a new user role:**
1. Update Auth module to support new role (auth.js:48-57)
2. Add permission checks (auth.js:97-110)
3. Update UI visibility logic (app.js:34-48)
4. Add role-specific badge styling (styles.css:781-798)

**Add a new calendar view:**
1. Create render method in Calendar module (calendar.js:70+)
2. Add view button to HTML (index.html:31-36)
3. Update view switch logic (calendar.js:17-30)
4. Add view-specific styles (styles.css:169-414)

**Extend notification triggers:**
1. Modify checkDueChores() logic (notifications.js:130-184)
2. Add sessionStorage keys to prevent duplicates (notifications.js:159-162)
3. Test notification timing and filtering

## Key Constraints

- **Client-side only**: No backend server, all data in localStorage
- **Single-browser limitation**: Data not synced across browsers/devices
- **No real authentication**: Simple hash, not production-secure (auth.js:240-249)
- **Browser notifications**: Require tab to be open, user permission
- **Shared localStorage**: All users on same browser share same data
