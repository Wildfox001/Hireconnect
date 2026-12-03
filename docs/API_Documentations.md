# HireConnect – Backend API Documentation

## 1. Base URL

```text
http://localhost:5000
```

All API requests use this base URL.

## 2. Authentication APIs

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| POST | `/api/auth/register` | Candidate registration | Not required |
| POST | `/api/auth/login` | Login for all users | Not required |
| GET | `/api/auth/me` | Get logged-in user details | Bearer Token |
| POST | `/api/auth/accept-hr-invitation` | Accept HR invitation and create account | Invitation token |

### Candidate registration

**POST**
```text
/api/auth/register
```

Request body:
```json
{
  "fullName": "Test Candidate",
  "email": "candidate@example.com",
  "password": "<strong-password>"
}
```

`name` is also accepted for compatibility. Passwords must be 8–72 UTF-8
bytes and include uppercase, lowercase and numeric characters. A successful
registration creates a Candidate account with `pending` status.

Successful response (`201`):

```json
{
  "success": true,
  "message": "Candidate registered successfully",
  "user": {
    "id": 123,
    "full_name": "Test Candidate",
    "email": "candidate@example.com",
    "role_id": 3,
    "status": "pending",
    "email_verified": false
  }
}
```

### Login

**POST**
```text
/api/auth/login
```

Request body:
```json
{
  "email": "candidate@example.com",
  "password": "<strong-password>"
}
```

The response provides a JWT token.

Successful response (`200`):

```json
{
  "success": true,
  "message": "Login successful",
  "token": "<JWT omitted>",
  "user": {
    "id": 123,
    "full_name": "Test Candidate",
    "email": "candidate@example.com",
    "role": "candidate",
    "company_id": null,
    "status": "active",
    "email_verified": false
  }
}
```

Use the returned token only in an `Authorization: Bearer <JWT>` header. The
server verifies the signature, expiration and user subject, then loads the
current role and account status from PostgreSQL.

### Accept HR invitation

**POST**
```text
/api/auth/accept-hr-invitation
```

Request body:
```json
{
  "token": "YOUR_INVITATION_TOKEN",
  "fullName": "Test HR",
  "password": "<strong-password>"
}
```

## 3. Admin APIs

All Admin APIs require an Admin JWT token.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/users` | View HR and Candidate users |
| GET | `/api/admin/companies` | View companies |
| PATCH | `/api/admin/users/:id/status` | Activate, suspend or update user status |
| POST | `/api/admin/hr-invitations` | Create HR invitation |
| GET | `/api/admin/hr-invitations` | View all HR invitations |
| PATCH | `/api/admin/hr-invitations/:id/revoke` | Revoke pending invitation |

### Update user status

**PATCH**
```text
/api/admin/users/1/status
```

Request body:
```json
{
  "status": "active"
}
```

Allowed status values:
- `pending`
- `active`
- `suspended`

### Create HR invitation

**POST**
```text
/api/admin/hr-invitations
```

Request body:
```json
{
  "companyId": 1,
  "email": "hr@example.com"
}
```

The response returns an invitation URL containing the token.

### View HR invitations

**GET**
```text
/api/admin/hr-invitations
```

### Revoke HR invitation

**PATCH**
```text
/api/admin/hr-invitations/1/revoke
```

Replace `1` with the invitation ID.

## 4. HR APIs

All HR APIs require a valid JWT for an active HR user. The authenticated HR
user must have a company association. Company scope is taken from the database
user record; request parameters cannot select another company.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/hr/jobs` | View jobs belonging to the authenticated HR user's company |

## 5. Authentication and validation errors

| Code | Meaning |
|---|---|
| 400 | Invalid request fields, password or invitation token |
| 401 | Missing, malformed, invalid or expired JWT; invalid login credentials |
| 403 | Inactive account, incorrect role or missing company access |
| 409 | Duplicate email or existing account |
| 410 | Expired HR invitation |
| 415 | Request is not JSON |
| 429 | Authentication rate limit exceeded |

## 6. General / Health APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Check whether backend is running |
| GET | `/api/health/db` | Check PostgreSQL connection |

## 7. How to Use JWT Authentication in Postman

For protected APIs:

1. Open the request in Postman.
2. Select the Authorization tab.
3. Select Bearer Token.
4. Paste your JWT token.
5. Send the request.

Do not share your JWT token or password.

## 8. Important HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid token |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Conflict, such as an existing account |
| 410 | Invitation expired |
| 500 | Internal server error |

## 9. Important HireConnect Rules

- Candidates can register themselves.
- HR accounts can only be created through Admin invitations.
- Admin accounts are created through the secure seed process.
- Each HR account belongs to one company.
- Invitation tokens are single-use and expire after 48 hours.
- Only the token hash is stored in the database.
- Protected requests check the user's current account status.

## 10. Current Development Status

This document lists the APIs implemented so far. Update it whenever a new endpoint is added or an existing endpoint changes.
