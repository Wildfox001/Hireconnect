# QA & Bug Report — Smart Recruitment & ATS

**Tester:** Prasanna K  
**Module:** `resume-analytics-testing`

| Bug ID | Module | Severity | Summary | Steps to Reproduce | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| BUG-001 | Auth / Pipeline | High | Candidate can access HR endpoint | Send GET to `/api/analytics/hiring` with Candidate JWT | HTTP 403 Forbidden | *(Record result)* | Open |
| BUG-002 | Resume Upload | Medium | Large file (>5MB) lacks UI message | Select 6MB PDF in `ResumeUpload` | Inline error before upload | *(Record result)* | Open |