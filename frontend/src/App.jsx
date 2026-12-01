{activeTab === 'login' && (
  <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
    <h3 style={{ marginBottom: '15px' }}>Candidate Login</h3>

    {formError && <div className="error-msg">{formError}</div>}

    <form onSubmit={handleLoginSubmit} noValidate>
      <div className="form-group">
        <label>Email Address</label>
        <input
          type="email"
          placeholder="harshit@example.com"
          value={loginData.email}
          onChange={(e) =>
            setLoginData({ ...loginData, email: e.target.value })
          }
          required
        />
      </div>

      <div className="form-group">
        <label>Password</label>
        <input
          type="password"
          placeholder="Enter your password"
          value={loginData.password}
          onChange={(e) =>
            setLoginData({ ...loginData, password: e.target.value })
          }
          required
        />
      </div>

      <button type="submit" className="btn-primary">
        Login
      </button>
    </form>
  </div>
)}