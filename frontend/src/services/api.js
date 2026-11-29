const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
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

export { API_BASE };
