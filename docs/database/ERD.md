# Database ERD

```mermaid
erDiagram
    USERS ||--o{ ENROLLMENTS : has
    USERS ||--o{ QUIZ_ATTEMPTS : takes
    USERS ||--o{ CONVERSATIONS : starts
    USERS ||--o{ USER_BADGES : earns
    BADGES ||--o{ USER_BADGES : awarded_as

    ADMINS ||--o{ INSTRUCTORS : approves
    ADMINS ||--o{ COURSES : reviews
    INSTRUCTORS ||--o{ COURSES : creates
    INSTRUCTORS ||--o{ COMMISSIONS : receives
    INSTRUCTORS ||--o{ CONVERSATIONS : participates
    INSTRUCTORS }o--o{ CATEGORIES : specializes

    CATEGORIES ||--o{ COURSES : groups
    CATEGORY_INSTRUCTOR {
        bigint instructor_id
        bigint category_id
    }
    INSTRUCTORS ||--o{ INSTRUCTOR_CATEGORIES : has
    CATEGORIES ||--o{ INSTRUCTOR_CATEGORIES : contains

    COURSES ||--o{ LESSONS : includes
    COURSES ||--o{ ENROLLMENTS : receives
    LESSONS ||--o{ LESSON_MATERIALS : has
    LESSONS ||--o{ QUIZZES : has
    LESSONS ||--o{ LESSON_PROGRESS : tracks

    ENROLLMENTS ||--o{ PAYMENTS : attempts
    ENROLLMENTS ||--o| COMMISSIONS : generates
    ENROLLMENTS ||--o| REVIEWS : receives
    ENROLLMENTS ||--o| INSTRUCTOR_REVIEWS : receives
    ENROLLMENTS ||--o| CERTIFICATES : earns
    ENROLLMENTS ||--o{ LESSON_PROGRESS : records

    QUIZZES ||--o{ QUESTIONS : contains
    QUIZZES ||--o{ QUIZ_ATTEMPTS : receives
    QUESTIONS ||--o{ QUESTION_OPTIONS : offers
    QUESTIONS ||--o{ QUIZ_ANSWERS : answered_by
    QUIZ_ATTEMPTS ||--o{ QUIZ_ANSWERS : contains
    QUESTION_OPTIONS ||--o{ QUIZ_ANSWERS : selected_by

    CONVERSATIONS ||--o{ MESSAGES : contains

    USERS {
        bigint id PK
        string name
        string email UK
        smallint age
        string password
        string phone
        string profile_image
        string status
        timestamp email_verified_at
    }
    INSTRUCTORS {
        bigint id PK
        string name
        string email UK
        bigint approved_by_admin_id FK
        string approval_status
        string status
    }
    ADMINS {
        bigint id PK
        string name
        string email UK
        string status
    }
    CATEGORIES {
        bigint id PK
        string slug UK
        string category_type
        string name_ar
        string name_en
    }
    COURSES {
        bigint id PK
        bigint instructor_id FK
        bigint category_id FK
        bigint reviewed_by_admin_id FK
        string status
        string source_locale
        string translation_status
        boolean is_featured
        timestamp submitted_at
        timestamp reviewed_at
    }
    LESSONS {
        bigint id PK
        bigint course_id FK
        string source_locale
        string translation_status
        string title_ar
        string title_en
    }
```
