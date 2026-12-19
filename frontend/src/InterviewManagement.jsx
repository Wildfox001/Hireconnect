
import { useState, useEffect } from "react";
import "./InterviewManagement.css";

const API_URL = "http://localhost:5000/api/interviews";
const APPLICATIONS_URL = "http://localhost:5000/api/applications";

function InterviewManagement() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    application_id: "",
    date: "",
    time: "",
    mode: "Online",
  });

  // Fetch applications and interviews from PostgreSQL API
  const fetchData = async () => {
    try {
      const [interviewResponse, applicationResponse] =
        await Promise.all([
          fetch(API_URL),
          fetch(APPLICATIONS_URL),
        ]);

      if (!interviewResponse.ok || !applicationResponse.ok) {
        throw new Error("Failed to fetch data from server");
      }

      const interviewData = await interviewResponse.json();
      const applicationData = await applicationResponse.json();

      setInterviews(interviewData);
      setApplications(applicationData);

      // Automatically select first application for a new interview
      if (!editingId && applicationData.length > 0) {
        setForm((previous) => ({
          ...previous,
          application_id:
            previous.application_id || String(applicationData[0].id),
        }));
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setEditingId(null);

    setForm({
      application_id:
        applications.length > 0 ? String(applications[0].id) : "",
      date: "",
      time: "",
      mode: "Online",
    });
  };

  // Schedule or reschedule interview
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (!form.application_id && !editingId) {
        throw new Error("Please select a candidate application.");
      }

      const url = editingId
        ? `${API_URL}/${editingId}/reschedule`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingId
            ? {
                date: form.date,
                time: form.time,
              }
            : {
                application_id: Number(form.application_id),
                date: form.date,
                time: form.time,
                mode: form.mode,
              }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Interview operation failed");
      }

      alert(data.message || "Interview saved successfully");

      resetForm();
      await fetchData();
    } catch (error) {
      alert(error.message);
    }
  };

  // Load interview details for rescheduling
  const handleReschedule = (interview) => {
    setEditingId(interview.id);

    setForm({
      application_id: String(interview.application_id || ""),
      date: interview.date
        ? new Date(interview.date).toISOString().slice(0, 10)
        : "",
      time: interview.time || "",
      mode: interview.mode || "Online",
    });
  };

  // Cancel interview
  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this interview?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}/cancel`, {
        method: "PUT",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to cancel interview");
      }

      alert(data.message || "Interview cancelled successfully");
      await fetchData();
    } catch (error) {
      alert(error.message);
    }
  };

  // Complete interview
  const handleStatusChange = async (id, status) => {
    if (status !== "completed") return;

    try {
      const response = await fetch(`${API_URL}/${id}/complete`, {
        method: "PUT",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update interview");
      }

      alert(data.message || "Interview completed");
      await fetchData();
    } catch (error) {
      alert(error.message);
      await fetchData();
    }
  };

  const formatStatus = (status) => {
    if (!status) return "Unknown";

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <main className="interview-page">
      <header className="interview-header">
        <div>
          <h1>Interviews & Offers</h1>
          <p>Schedule and manage candidate interviews.</p>
        </div>
      </header>

      <section className="interview-form-section">
        <h2>
          {editingId ? "Reschedule Interview" : "Schedule New Interview"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <select
              name="application_id"
              value={form.application_id}
              onChange={handleChange}
              required
              disabled={!!editingId || applications.length === 0}
            >
              <option value="">Select Candidate Application</option>

              {applications.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.candidate} - {application.position}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
              min={new Date().toISOString().slice(0, 10)}
              required
            />

            <input
              type="time"
              name="time"
              value={form.time}
              onChange={handleChange}
              required
            />

            <select
              name="mode"
              value={form.mode}
              onChange={handleChange}
              disabled={!!editingId}
            >
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
          </div>

          <button
            type="submit"
            className="primary-btn"
            disabled={!editingId && applications.length === 0}
          >
            {editingId ? "Update Interview" : "Schedule Interview"}
          </button>

          {editingId && (
            <button
              type="button"
              className="secondary-btn"
              onClick={resetForm}
            >
              Cancel Editing
            </button>
          )}

          {!loading && applications.length === 0 && (
            <p className="empty-message">
              No applications available. Add a candidate application first.
            </p>
          )}
        </form>
      </section>

      <section className="interview-list-section">
        <h2>Interview Records</h2>

        {loading ? (
          <p>Loading interviews...</p>
        ) : interviews.length === 0 ? (
          <p className="empty-message">
            No interviews scheduled yet.
          </p>
        ) : (
          <div className="interview-grid">
            {interviews.map((item) => (
              <article className="interview-card" key={item.id}>
                <h3>{item.candidate}</h3>

                <p>
                  <strong>Email:</strong> {item.email}
                </p>

                <p>
                  <strong>Position:</strong> {item.position}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {item.date
                    ? new Date(item.date).toLocaleDateString("en-IN")
                    : "Not available"}
                </p>

                <p>
                  <strong>Time:</strong> {item.time || "Not available"}
                </p>

                <p>
                  <strong>Mode:</strong> {item.mode || "Not available"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  <span className={`status ${item.status}`}>
                    {formatStatus(item.status)}
                  </span>
                </p>

                <div className="card-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => handleReschedule(item)}
                    disabled={item.status !== "scheduled"}
                  >
                    Reschedule
                  </button>

                  <button
                    className="danger-btn"
                    onClick={() => handleCancel(item.id)}
                    disabled={item.status !== "scheduled"}
                  >
                    Cancel
                  </button>

                  <select
                    value={item.status}
                    onChange={(e) =>
                      handleStatusChange(item.id, e.target.value)
                    }
                    disabled={item.status !== "scheduled"}
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default InterviewManagement;
