function normalizeUsername(value) {
  if (typeof value !== 'string') return null;
  const username = value.trim().toLowerCase();
  return /^[a-z0-9_]{3,30}$/.test(username) ? username : null;
}

module.exports = { normalizeUsername };
