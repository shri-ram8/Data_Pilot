function Auth({ onLogin }) {
  const [mode, setMode]       = React.useState("login"); // "login" | "register"
  const [email, setEmail]     = React.useState("");
  const [password, setPassword] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [error, setError]     = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit() {
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        const data = await apiLogin(email, password);
        if (!data.success) { setError(data.error); return; }
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        const data = await apiRegister(username, email, password);
        if (!data.success) { setError(data.error); return; }
        setMode("login");
        setError("");
        setEmail("");
        setPassword("");
        setUsername("");
        // show success by switching to login
        alert("Account created! Please log in.");
      }
    } catch (e) {
      setError("Cannot connect to server. Make sure backend is running.");
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter") handleSubmit();
  }

  return (
    <div className="auth-page">
      <div className="auth-box">
        <h1>{mode === "login" ? "Welcome back" : "Create account"}</h1>
        <p>{mode === "login" ? "Sign in to talk with your data" : "Start analyzing your CSV data with AI"}</p>

        {error && <div className="error-msg">{error}</div>}

        {mode === "register" && (
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              placeholder="yourname"
              value={username}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={handleKey}
            />
          </div>
        )}

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={handleKey}
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={handleKey}
          />
        </div>

        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
          {loading ? "Please wait..." : (mode === "login" ? "Sign In" : "Create Account")}
        </button>

        <div className="auth-switch">
          {mode === "login"
            ? <>Don't have an account? <span onClick={() => { setMode("register"); setError(""); }}>Sign up</span></>
            : <>Already have an account? <span onClick={() => { setMode("login"); setError(""); }}>Sign in</span></>
          }
        </div>
      </div>
    </div>
  );
}
