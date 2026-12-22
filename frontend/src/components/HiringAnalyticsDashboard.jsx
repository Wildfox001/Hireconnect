import React, { useEffect, useRef, useState } from 'react';
import { API_BASE } from '../services/api';
import { useLiveRefresh } from '../services/liveRefresh';

const filterControlStyle = {
  padding: '0.45rem 0.65rem',
  background: '#f1f5f9',
  color: '#24344d',
  border: '1px solid #cbd5e1',
  borderRadius: '6px',
  colorScheme: 'light',
};

const HiringAnalyticsDashboard = ({ token, refreshTrigger = 0 }) => {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ job_id: '', start_date: '', end_date: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);

  const fetchAnalytics = async (silent = false) => {
    const version = ++requestVersion.current;
    if (!silent) setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams(
        Object.entries(filters).filter(([, v]) => v !== '')
      ).toString();

      const res = await fetch(`${API_BASE}/api/analytics/hiring?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load analytics.');
      if (version === requestVersion.current) setData(json);
    } catch (err) {
      if (version === requestVersion.current) setError(err.message);
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchAnalytics();
    return () => { requestVersion.current += 1; };
  }, [filters, token, refreshTrigger]);
  useLiveRefresh(() => fetchAnalytics(true), Boolean(token), false);

  if (loading) return <p>Loading hiring analytics...</p>;
  if (error) return <p style={{ color: '#e74c3c' }}>{error}</p>;
  if (!data) return null;

  const { summary, stage_breakdown, jobs } = data;
  const maxStageCount = Math.max(1, ...Object.values(stage_breakdown));

  return (
    <div className="analytics-workspace" style={{ padding: '1.5rem', background: '#ffffff', color: '#24344d', borderRadius: '16px', border: '1px solid #dce5f1' }}>
      <div className="workspace-page-heading"><div className="portal-eyebrow">Recruitment insights</div>
      <h1>Hiring Analytics</h1><p>Explore application activity and hiring performance.</p></div>

      {/* Filters */}
      <div className="workspace-filters" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <select
          aria-label="Filter by job"
          value={filters.job_id}
          onChange={(e) => setFilters({ ...filters, job_id: e.target.value })}
          style={filterControlStyle}
        >
          <option value="">All Jobs</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>

        <select
          aria-label="Filter by stage"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          style={filterControlStyle}
        >
          <option value="">All Stages</option>
          {Object.keys(stage_breakdown).map((stage) => (
            <option key={stage} value={stage}>{stage}</option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Start date"
          value={filters.start_date}
          onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          style={filterControlStyle}
        />
        <input
          type="date"
          aria-label="End date"
          value={filters.end_date}
          onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
          style={filterControlStyle}
        />
      </div>

      {/* KPI Cards */}
      <div className="analytics-kpis" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
          <small style={{ color: '#64748b' }}>Open / Total Jobs</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.open_jobs} / {summary.total_jobs}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
          <small style={{ color: '#64748b' }}>Total Applications</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.total_applications}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
          <small style={{ color: '#64748b' }}>Avg. Time-to-Hire</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.avg_time_to_hire_days !== null ? `${summary.avg_time_to_hire_days} days` : 'N/A'}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px' }}>
          <small style={{ color: '#64748b' }}>Offer Acceptance Rate</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.offer_acceptance_rate !== null ? `${summary.offer_acceptance_rate}%` : 'N/A'}</h3>
        </div>
      </div>

      {/* Pipeline Stage Breakdown */}
      <h3>Pipeline Stage Breakdown</h3>
      {summary.total_applications === 0 ? (
        <p style={{ color: '#64748b' }}>No applications match the selected filters.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {Object.entries(stage_breakdown).map(([stage, count]) => (
            <div key={stage} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ width: '90px' }}>{stage}</span>
              <div style={{ flex: 1, background: '#cbd5e1', height: '18px', borderRadius: '4px' }}>
                <div
                  style={{
                    width: `${(count / maxStageCount) * 100}%`,
                    background: '#2563eb',
                    height: '100%',
                    borderRadius: '4px',
                  }}
                />
              </div>
              <span style={{ width: '30px', textAlign: 'right' }}>{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HiringAnalyticsDashboard;
