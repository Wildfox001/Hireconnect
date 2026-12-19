
import { useState, useEffect } from "react";
import "./OfferManagement.css";

const API_URL = "http://localhost:5000/api/offers";
const APPLICATIONS_URL = "http://localhost:5000/api/applications";

function OfferManagement() {
  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    application_id: "",
    salary: "",
    joiningDate: "",
  });

  // Fetch offers and candidate applications
  const fetchData = async () => {
    try {
      const [offerResponse, applicationResponse] =
        await Promise.all([
          fetch(API_URL),
          fetch(APPLICATIONS_URL),
        ]);

      const offerData = await offerResponse.json();
      const applicationData = await applicationResponse.json();

      if (!offerResponse.ok) {
        throw new Error(offerData.message || "Failed to fetch offers");
      }

      if (!applicationResponse.ok) {
        throw new Error(
          applicationData.message || "Failed to fetch applications"
        );
      }

      setOffers(offerData);
      setApplications(applicationData);

      setForm((previous) => ({
        ...previous,
        application_id:
          previous.application_id ||
          (applicationData.length > 0
            ? String(applicationData[0].id)
            : ""),
      }));
    } catch (error) {
      console.error("Fetch error:", error);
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

  // Create new offer
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.application_id) {
      alert("Please select a candidate.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          application_id: Number(form.application_id),
          salary: Number(form.salary),
          joiningDate: form.joiningDate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create offer");
      }

      alert(data.message || "Offer created successfully!");

      setForm({
        application_id: "",
        salary: "",
        joiningDate: "",
      });

      await fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Accept or reject offer
  const updateOfferStatus = async (id, action) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${action} this offer?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/${id}/${action}`, {
        method: "PUT",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update offer");
      }

      alert(data.message || `Offer ${action}ed successfully!`);

      await fetchData();
    } catch (error) {
      alert(error.message);
    }
  };

  // Download generated PDF offer letter
  const downloadLetter = (id) => {
    window.open(`${API_URL}/${id}/letter`, "_blank");
  };

  const formatStatus = (status) => {
    if (!status) return "Unknown";

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <main className="offer-page">
      <header className="offer-header">
        <h1>Offer Management</h1>
        <p>Create and manage candidate job offers.</p>
      </header>

      <section className="offer-form-section">
        <h2>Create New Offer</h2>

        <form onSubmit={handleSubmit}>
          <div className="offer-form-grid">
            <select
              name="application_id"
              value={form.application_id}
              onChange={handleChange}
              required
              disabled={applications.length === 0}
            >
              <option value="">Select Candidate</option>

              {applications.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.candidate} - {application.position}
                </option>
              ))}
            </select>

            <input
              type="number"
              name="salary"
              placeholder="Annual Salary (INR)"
              value={form.salary}
              onChange={handleChange}
              min="1"
              required
            />

            <input
              type="date"
              name="joiningDate"
              value={form.joiningDate}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="offer-primary-btn"
            disabled={submitting || applications.length === 0}
          >
            {submitting ? "Creating..." : "Create Offer"}
          </button>

          {!loading && applications.length === 0 && (
            <p>No candidate applications available.</p>
          )}
        </form>
      </section>

      <section className="offer-list-section">
        <h2>Offer Records</h2>

        {loading ? (
          <p>Loading offers...</p>
        ) : offers.length === 0 ? (
          <p>No offers created yet.</p>
        ) : (
          <div className="offer-grid">
            {offers.map((offer) => (
              <article className="offer-card" key={offer.id}>
                <h3>{offer.candidate}</h3>

                <p>
                  <strong>Email:</strong> {offer.email}
                </p>

                <p>
                  <strong>Position:</strong> {offer.position}
                </p>

                <p>
                  <strong>Salary:</strong>{" "}
                  ₹{Number(offer.salary).toLocaleString("en-IN")}
                </p>

                <p>
                  <strong>Joining Date:</strong>{" "}
                  {offer.joiningDate
                    ? new Date(offer.joiningDate).toLocaleDateString("en-IN")
                    : "Not specified"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  <span
                    className={`offer-status ${offer.status}`}
                  >
                    {formatStatus(offer.status)}
                  </span>
                </p>

                <div className="offer-actions">
                  <button
                    className="offer-download-btn"
                    onClick={() => downloadLetter(offer.id)}
                  >
                    Download Offer Letter
                  </button>

                  <button
                    className="offer-accept-btn"
                    disabled={offer.status !== "issued"}
                    onClick={() => updateOfferStatus(offer.id, "accept")}
                  >
                    Accept
                  </button>

                  <button
                    className="offer-reject-btn"
                    disabled={offer.status !== "issued"}
                    onClick={() => updateOfferStatus(offer.id, "reject")}
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default OfferManagement;
