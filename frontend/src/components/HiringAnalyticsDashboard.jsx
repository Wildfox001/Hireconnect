import React, { useEffect, useState } from 'react';
import { API_BASE } from '../services/api';

const filterControlStyle = {
  padding: '0.45rem 0.65rem',
  background: '#1f2937',
  color: '#f3f4f6',
  border: '1px solid #374151',
  borderRadius: '6px',
  colorScheme: 'dark',
};

const HiringAnalyticsDashboard = ({ token, refreshTrigger = 0 }) => {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ job_id: '', start_date: '', end_date: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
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
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchAnalytics();
  }, [filters, token, refreshTrigger]);

  if (loading) return <p>Loading hiring analytics...</p>;
  if (error) return <p style={{ color: '#e74c3c' }}>{error}</p>;
  if (!data) return null;

  const { summary, stage_breakdown, jobs } = data;
  const maxStageCount = Math.max(1, ...Object.values(stage_breakdown));

  return (
    <div style={{ padding: '1.5rem', background: '#111827', color: '#f3f4f6', borderRadius: '10px', border: '1px solid #1f2937' }}>
      <h2 style={{ marginTop: 0 }}>Hiring Analytics Dashboard</h2>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px' }}>
          <small style={{ color: '#9ca3af' }}>Open / Total Jobs</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.open_jobs} / {summary.total_jobs}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px' }}>
          <small style={{ color: '#9ca3af' }}>Total Applications</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.total_applications}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px' }}>
          <small style={{ color: '#9ca3af' }}>Avg. Time-to-Hire</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.avg_time_to_hire_days !== null ? `${summary.avg_time_to_hire_days} days` : 'N/A'}</h3>
        </div>
        <div style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px' }}>
          <small style={{ color: '#9ca3af' }}>Offer Acceptance Rate</small>
          <h3 style={{ margin: '0.4rem 0 0' }}>{summary.offer_acceptance_rate !== null ? `${summary.offer_acceptance_rate}%` : 'N/A'}</h3>
        </div>
      </div>

      {/* Pipeline Stage Breakdown */}
      <h3>Pipeline Stage Breakdown</h3>
      {summary.total_applications === 0 ? (
        <p style={{ color: '#9ca3af' }}>No applications match the selected filters.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {Object.entries(stage_breakdown).map(([stage, count]) => (
            <div key={stage} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ width: '90px' }}>{stage}</span>
              <div style={{ flex: 1, background: '#374151', height: '18px', borderRadius: '4px' }}>
                <div
                  style={{
                    width: `${(count / maxStageCount) * 100}%`,
                    background: '#38bdf8',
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
