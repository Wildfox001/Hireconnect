import { announceChange } from './liveRefresh';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status}).`);
  }
  if (options.method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method.toUpperCase())) {
    announceChange();
  }
  return data;
}

function authHeaders(token, extra = {}) {
  return {
    Authorization: `Bearer ${token}`,
    ...extra,
  };
}

export function getHealth() {
  return requestJson('/api/health');
}

export function registerUser(payload) {
  return requestJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(token) {
  return requestJson('/api/auth/me', {
    headers: authHeaders(token),
  });
}

export function saveUsername(username, token) {
  return requestJson('/api/auth/username', {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ username }),
  });
}

export function changePassword(currentPassword, newPassword, token) {
  return requestJson('/api/auth/change-password', {
    method: 'POST', headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function deleteAccount(currentPassword, confirmation, token) {
  return requestJson('/api/auth/account', {
    method: 'DELETE', headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ currentPassword, confirmation }),
  });
}

export function listCandidates(token) {
  return requestJson('/api/auth/candidates', {
    headers: authHeaders(token),
  }).then((d) => d.candidates);
}

export function listJobs(token) {
  return requestJson('/api/jobs', {
    headers: authHeaders(token),
  }).then((d) => d.jobs);
}

export function createJob(payload, token) {
  return requestJson('/api/jobs', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((d) => d.job);
}

export function updateJob(id, payload, token) {
  return requestJson(`/api/jobs/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((d) => d.job);
}

export function deleteJob(id, token) {
  return requestJson(`/api/jobs/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export function listApplications(token, filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  ).toString();
  return requestJson(`/api/applications${query ? `?${query}` : ''}`, {
    headers: authHeaders(token),
  }).then((d) => d.applications);
}

export function applyToJob(payload, token) {
  return requestJson('/api/applications', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((d) => d.application);
}

export function updateApplication(id, payload, token) {
  return requestJson(`/api/applications/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((d) => d.application);
}

export function respondToOffer(id, decision, token) {
  return requestJson(`/api/applications/${id}/offer-response`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ decision }),
  }).then((d) => d.application);
}

export function listResumes(token) {
  return requestJson('/api/resumes', {
    headers: authHeaders(token),
  }).then((d) => d.resumes);
}

export function uploadResumeFile({ file, candidateId, applicationId, token }) {
  const formData = new FormData();
  formData.append('resume', file);
  if (candidateId) formData.append('candidate_id', candidateId);
  if (applicationId) formData.append('application_id', applicationId);

  return requestJson('/api/resumes/upload', {
    method: 'POST',
    headers: authHeaders(token),
    body: formData,
  }).then((d) => d.resume);
}

export async function downloadResume(id, filename, token) {
  const res = await fetch(`${API_BASE}/api/resumes/${id}/download`, {
    headers: authHeaders(token),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Download failed.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || `resume-${id}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function deleteResume(id, token) {
  return requestJson(`/api/resumes/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export function adminListUsers(token) {
  return requestJson('/api/admin/users', { headers: authHeaders(token) }).then((data) => data.users);
}

export function listAuditEvents(token) {
  return requestJson('/api/admin/audit-events', { headers: authHeaders(token) }).then((data) => data.events);
}

export function adminCreateAdmin(payload, token) {
  return requestJson('/api/admin/admins', {
    method: 'POST', headers: authHeaders(token, { 'Content-Type': 'application/json' }), body: JSON.stringify(payload),
  });
}

export function adminListCompanies(token) {
  return requestJson('/api/admin/companies', { headers: authHeaders(token) }).then((data) => data.companies);
}

export function adminCreateCompany(payload, token) {
  return requestJson('/api/admin/companies', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.company);
}

export function adminCreateHrInvitation(payload, token) {
  return requestJson('/api/admin/hr-invitations', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.inviteUrl);
}

export function adminUpdateUserStatus(id, status, token) {
  return requestJson(`/api/admin/users/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ status }),
  });
}

export function acceptHrInvitation(payload) {
  return requestJson('/api/auth/accept-hr-invitation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function listInterviews(token) {
  return requestJson('/api/interviews', { headers: authHeaders(token) }).then((data) => data.interviews);
}

export function scheduleInterview(payload, token) {
  return requestJson('/api/interviews', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.interview);
}

export function updateInterview(id, payload, token) {
  return requestJson(`/api/interviews/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.interview);
}

export function listOffers(token) {
  return requestJson('/api/offers', { headers: authHeaders(token) }).then((data) => data.offers);
}

export async function downloadOfferLetter(id, token) {
  const res = await fetch(`${API_BASE}/api/offers/${id}/letter`, { headers: authHeaders(token) });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Offer letter download failed.');
  }
  const url = URL.createObjectURL(await res.blob());
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `offer-${id}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function issueOffer(payload, token) {
  return requestJson('/api/offers', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.offer);
}

export function respondToOfferRecord(id, decision, token) {
  return requestJson(`/api/offers/${id}/response`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ decision }),
  });
}

export function getCandidateProfile(token) {
  return requestJson('/api/auth/profile', { headers: authHeaders(token) }).then((data) => data.profile);
}

export function saveCandidateProfile(payload, token) {
  return requestJson('/api/auth/profile', {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  }).then((data) => data.profile);
}

export function adminListInvitations(token) {
  return requestJson('/api/admin/hr-invitations', { headers: authHeaders(token) }).then((data) => data.invitations);
}

export function adminRevokeInvitation(id, token) {
  return requestJson(`/api/admin/hr-invitations/${id}/revoke`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({}),
  });
}

export { API_BASE };
