# Audi Test Drive Manager

## Current State
The Users page lets admins grant access by principal ID and assign roles. UserProfile stores name, email, and phone. There is no concept of a custom user ID (e.g. staff/employee ID) per user.

## Requested Changes (Diff)

### Add
- `userId` field to `UserProfile` type in the backend (optional Text)
- Admin-only UI on the Users page to assign/edit a custom User ID for any registered user
- Display the custom User ID in the registered users table alongside the principal

### Modify
- `UserProfile` type: add `userId : Text` field
- Users page: show User ID column in the registered users table; admins can set a User ID for any user via an inline edit or form
- My Profile section: show the user's own assigned User ID (read-only for non-admins)

### Remove
- Nothing removed

## Implementation Plan
1. Update `UserProfile` in backend to include `userId : Text`
2. Add backend function `setUserIdForPrincipal(user: Principal, userId: Text)` — admin only
3. Update frontend Users page to show User ID column, allow admin to set/edit user IDs
4. Show assigned User ID in My Profile section
