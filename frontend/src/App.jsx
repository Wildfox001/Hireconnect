
import { useState } from "react";
import InterviewManagement from "./InterviewManagement";
import OfferManagement from "./OfferManagement";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("interviews");

  return (
    <div>
      <nav className="module-nav">
        <button
          className={activeTab === "interviews" ? "active" : ""}
          onClick={() => setActiveTab("interviews")}
        >
          Interviews
        </button>

        <button
          className={activeTab === "offers" ? "active" : ""}
          onClick={() => setActiveTab("offers")}
        >
          Offers
        </button>
      </nav>

      {activeTab === "interviews" ? (
        <InterviewManagement />
      ) : (
        <OfferManagement />
      )}
    </div>
  );
}

export default App;
