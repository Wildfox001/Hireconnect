# HireConnect database ERD

This diagram reflects the base PostgreSQL schema in `hireconnect _schema.sql`
plus `database/002_hr_invitations.sql`. `database/003_auth_integrity.sql`
adds the role/company, candidate-profile, and invitation-inviter integrity
triggers and supporting indexes; it does not add tables.

```mermaid
erDiagram
    roles ||--o{ users : "has role"
    companies ||--o{ users : "employs HR"
    users ||--o| candidate_profiles : "owns"
    companies ||--o{ jobs : owns
    users ||--o{ jobs : creates
    candidate_profiles ||--o{ resumes : has
    candidate_profiles ||--o{ applications : submits
    jobs ||--o{ applications : receives
    resumes ||--o{ applications : supports
    applications ||--o{ application_status_history : tracks
    users ||--o{ application_status_history : changes
    applications ||--o{ interviews : schedules
    interviews ||--o{ interview_participants : includes
    users ||--o{ interview_participants : participates
    interview_participants ||--o{ interview_feedback : receives
    users ||--o{ interview_feedback : submits
    interviews ||--o{ interview_schedule_history : changes
    users ||--o{ interview_schedule_history : changes
    applications ||--o{ notifications : triggers
    users ||--o{ notifications : receives
    companies ||--o{ offer_templates : owns
    users ||--o{ offer_templates : creates
    users ||--o{ offer_templates : approves
    applications ||--o| offers : receives
    offer_templates ||--o{ offers : uses
    users ||--o{ offers : creates
    users ||--o{ offers : approves
    offers ||--o{ onboarding_tasks : contains
    users ||--o{ onboarding_tasks : assigned
    companies ||--o{ hr_invitations : receives
    users ||--o{ hr_invitations : creates

    roles {
        bigint id PK
        varchar role_name UK
    }
    companies {
        bigint id PK
        varchar company_name
    }
    users {
        bigint id PK
        bigint role_id FK
        bigint company_id FK
        varchar email UK
        user_status status
    }
    candidate_profiles {
        bigint id PK
        bigint user_id FK,UK
    }
    jobs {
        bigint id PK
        bigint company_id FK
        bigint created_by FK
    }
    resumes {
        bigint id PK
        bigint candidate_profile_id FK
    }
    applications {
        bigint id PK
        bigint candidate_profile_id FK
        bigint job_id FK
        bigint resume_id FK
    }
    interviews {
        bigint id PK
        bigint application_id FK
    }
    interview_participants {
        bigint id PK
        bigint interview_id FK
        bigint user_id FK
    }
    interview_feedback {
        bigint id PK
        bigint interview_id FK
        bigint interviewer_user_id FK
    }
    application_status_history {
        bigint id PK
        bigint application_id FK
        bigint changed_by FK
    }
    interview_schedule_history {
        bigint id PK
        bigint interview_id FK
        bigint changed_by FK
    }
    notifications {
        bigint id PK
        bigint recipient_user_id FK
        bigint application_id FK
    }
    offer_templates {
        bigint id PK
        bigint company_id FK
        bigint created_by FK
        bigint approved_by FK
    }
    offers {
        bigint id PK
        bigint application_id FK,UK
        bigint template_id FK
        bigint created_by FK
        bigint approved_by FK
    }
    onboarding_tasks {
        bigint id PK
        bigint offer_id FK
        bigint assigned_to FK
    }
    hr_invitations {
        bigint id PK
        bigint company_id FK
        bigint invited_by FK
        char token_hash UK
        varchar status
    }
```

Existing foreign keys use PostgreSQL's default `NO ACTION` behavior in the
base dump. The invitation migration explicitly uses `ON DELETE RESTRICT` for
the company and inviter references, preserving audit history. No `ON UPDATE`
actions are needed because all referenced keys are identity primary keys.
