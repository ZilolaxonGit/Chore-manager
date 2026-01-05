# Architectural Patterns

This document describes the architectural patterns, design decisions, and conventions used across the codebase.

## Module Pattern (Singleton Objects)

Each JavaScript file exports a singleton object with public methods. No constructor pattern or classes used.

**Pattern Structure:**
```javascript
const ModuleName = {
    // Private-ish properties (not truly private, but treated as such)
    propertyName: value,

    // Public methods
    init() { ... },
    publicMethod() { ... }
};
```

**Implementations:**
- `Auth` module: auth.js:9-253
- `Storage` module: storage.js:3-201
- `Calendar` module: calendar.js:3-398
- `Notifications` module: notifications.js:3-187
- `App` module: app.js:3-591

**Communication:**
- Modules reference each other via global window object
- Example: `Storage.getTeamMembers()` calls `Auth.getUsers()` (storage.js:161-162)
- Example: `App.init()` calls `Auth.requireLogin()` (app.js:13)

## Role-Based Access Control (RBAC)

Permission system with two roles: `super_admin` and `user`.

**Permission Check Pattern:**
1. Check role via `Auth.isSuperAdmin()` (auth.js:97-100)
2. Return early or show alert if unauthorized
3. Proceed with action if authorized

**Implementations:**
- Chore modal open: app.js:168-172
- Chore save: app.js:250-254
- Chore delete: app.js:303-307
- User management: app.js:452-456
- Status toggle: app.js:439-443

**UI Adaptation:**
- Hide/show buttons based on role: app.js:41-47
- Conditionally render action buttons in sidebar: app.js:416-421
- Disable features via event listener guards: calendar.js:144-146

## LocalStorage as Database

All data persistence through browser localStorage with key-based separation.

**Storage Keys:**
- `office_users`: Approved users (auth.js:11)
- `office_pending_users`: Pending registrations (auth.js:12)
- `office_session`: Current session (auth.js:14)
- `office_chores`: All chores (storage.js:5)

**CRUD Pattern:**
```javascript
// Read
getItems() {
    const items = localStorage.getItem(this.KEY);
    return items ? JSON.parse(items) : [];
}

// Write
saveItems(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
}
```

**Implementations:**
- User CRUD: auth.js:25-33, auth.js:35-38
- Chore CRUD: storage.js:9-61
- Session management: auth.js:61-82

**Data Syncing:**
- Team members derived from approved users: storage.js:159-171
- No separate team member storage, uses Auth module as source of truth

## Event-Driven UI Updates

DOM events trigger state changes, which trigger re-renders.

**Event → State → Render Flow:**
1. User action triggers event listener
2. Event handler updates data via Storage/Auth module
3. Handler calls render method to update UI

**Examples:**
- Form submit → saveChore() → Calendar.render(): app.js:138-140, app.js:299
- User approval → approveUser() → renderUserLists(): app.js:530-540
- Status toggle → updateChore() → showChoreDetails() + Calendar.render(): app.js:446-448

**Modal Pattern:**
- Open: Add `active` class, populate form (app.js:168-241)
- Close: Remove `active` class, reset state (app.js:244-247)
- Submit: Save data, close modal, refresh view (app.js:249-300)

## Template Literal Rendering

HTML generated via template literals and injected with innerHTML.

**Pattern:**
```javascript
container.innerHTML = items.map(item => `
    <div class="item">
        <span>${item.name}</span>
        <button onclick="handleClick('${item.id}')">Action</button>
    </div>
`).join('');
```

**Implementations:**
- Calendar day cells: calendar.js:154-165
- List view items: calendar.js:310-371
- User management lists: app.js:483-499, app.js:511-527
- Chore detail sidebar: app.js:358-423

**Event Handling in Templates:**
- Inline onclick with global function references
- Example: `onclick="App.approveUser('${user.id}')"` (app.js:494)
- App object exposed globally: app.js:587

## Session Management

Session state stored in localStorage, checked on page load.

**Session Flow:**
1. Login success → create session object → save to localStorage: auth.js:75-80
2. Page load → check session → redirect if missing: auth.js:84-91, app.js:13
3. Logout → remove session → redirect to login: auth.js:93-95

**Session Object Structure:**
```javascript
{
    userId: string,
    username: string,
    role: string,
    name: string,
    loginTime: string (ISO 8601)
}
```

**Session Checks:**
- Require login: auth.js:84-91
- Get current user: auth.js:93-100
- Check super admin: auth.js:102-110

## Notification Filtering

Users only receive notifications for their own assigned tasks.

**Filter Pattern:**
1. Get current session to identify user: notifications.js:134-135
2. Loop through chores for the day: notifications.js:141-143
3. Skip if not assigned to current user: notifications.js:143
4. Check due time and send notification: notifications.js:159-176

**Implementation:**
- Notification check: notifications.js:130-184
- Session-based filtering: notifications.js:134-135, notifications.js:143
- Deduplication via sessionStorage: notifications.js:159-162, notifications.js:172-175

## Recurring Task Pattern

Chores can repeat on daily, weekly, or monthly schedules.

**Recurrence Data Model:**
```javascript
{
    recurring: boolean,
    recurringType: 'daily' | 'weekly' | 'monthly',
    recurringConfig: {
        // For daily: { interval: number }
        // For weekly: { weekdays: number[] }  // 0=Sun, 6=Sat
        // For monthly: { dayOfMonth: number }
    },
    recurringEnd: string (optional, ISO date)
}
```

**Pattern Matching Logic:**
- Daily: Check if days since start is divisible by interval (storage.js:139-142)
- Weekly: Check if target day is in weekdays array (storage.js:144-147)
- Monthly: Check if target date matches dayOfMonth (storage.js:149-151)

**Implementation:**
- Recurrence check: storage.js:118-156
- Date range expansion: storage.js:83-115
- Form input handling: app.js:267-287

## Modal State Management

Modals track current editing state via component properties.

**Pattern:**
- Store current ID in module property: app.js:4 (`currentChoreId`)
- On open, set ID and populate form: app.js:174, app.js:192-223
- On save, check if ID exists (edit vs create): app.js:290-296
- On close, clear ID: app.js:246

**Implementations:**
- Chore modal: app.js:168-247, currentChoreId tracking
- User modal: app.js:452-465, no ID tracking (list-based)
- Sidebar: app.js:318-426, displays read-only details

## Error Handling Convention

Simple alert-based error handling, no global error boundary.

**Pattern:**
- Operations return success/failure objects: auth.js:45-50, auth.js:61-82
- UI shows alerts for errors: app.js:169-172, app.js:440-443
- Confirmations before destructive actions: app.js:145-147, app.js:543-551

**Result Object Pattern:**
```javascript
{ success: boolean, message: string, data?: any }
```

**Implementations:**
- Auth operations: auth.js:45-50, auth.js:127-147
- User approval: auth.js:127-147
- Validation: login.html:181-191

## Responsive Design Strategy

Mobile-first CSS with breakpoint-based adaptations.

**Breakpoints:**
- Desktop: Default styles
- Tablet: `@media (max-width: 768px)` (styles.css:809-874)
- Mobile: `@media (max-width: 480px)` (styles.css:876-899)

**Adaptation Patterns:**
- Flexbox → Stack: Change flex-direction or grid columns
- Hide/Show: Display none for secondary features
- Font/Padding: Reduce sizes progressively
- Full-width modals: Sidebar becomes full-screen on mobile (styles.css:838-840)

**Examples:**
- Header stacking: styles.css:814-831
- Calendar grid simplification: styles.css:851-869
- Form row stacking: styles.css:864-866
