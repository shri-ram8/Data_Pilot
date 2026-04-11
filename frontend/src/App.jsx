function App() {
  const [user, setUser] = React.useState(() => {
    try {
      const stored = localStorage.getItem("user");
      const token  = localStorage.getItem("token");
      return stored && token ? JSON.parse(stored) : null;
    } catch { return null; }
  });

  return user
    ? <Dashboard user={user} onLogout={() => setUser(null)} />
    : <Auth onLogin={u => setUser(u)} />;
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
