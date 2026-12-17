CREATE TABLE IF NOT EXISTS jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    status ENUM('draft', 'published', 'closed', 'archived') DEFAULT 'published',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    candidate_id INT NOT NULL,
    stage ENUM('Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected') DEFAULT 'Applied',
    offer_status ENUM('none', 'draft', 'issued', 'accepted', 'declined') DEFAULT 'none',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hired_at TIMESTAMP NULL,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

INSERT INTO jobs (id, title, department, status) VALUES
(1, 'Frontend Developer', 'Engineering', 'published'),
(2, 'Backend Engineer', 'Engineering', 'published'),
(3, 'HR Coordinator', 'People Ops', 'closed')
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO applications (job_id, candidate_id, stage, offer_status, applied_at, hired_at) VALUES
(1, 101, 'Applied',   'none',     '2026-10-01 09:00:00', NULL),
(1, 102, 'Screening', 'none',     '2026-10-02 10:30:00', NULL),
(1, 103, 'Interview', 'none',     '2026-10-03 11:00:00', NULL),
(1, 104, 'Selected',  'issued',   '2026-10-04 14:00:00', NULL),
(1, 105, 'Offered',   'accepted', '2026-10-01 08:00:00', '2026-10-15 16:00:00'),
(2, 106, 'Offered',   'accepted', '2026-10-05 09:00:00', '2026-10-25 12:00:00'),
(2, 107, 'Offered',   'declined', '2026-10-06 10:00:00', NULL),
(2, 108, 'Screening', 'none',     '2026-10-10 15:00:00', NULL),
(3, 109, 'Interview', 'none',     '2026-10-12 13:00:00', NULL);