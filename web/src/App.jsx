import { useEffect, useState } from "react";
import NewEventPage from "./pages/NewEventPage";

export default function App() {
  const [route, setRoute] = useState(window.location.pathname || "/");
  const [auth, setAuth] = useState(() => {
    const raw = localStorage.getItem("mis457_auth");
    return raw ? JSON.parse(raw) : null;
  });
  const [email, setEmail] = useState("user@campus.edu");
  const [password, setPassword] = useState("123");
  const [events, setEvents] = useState([]);

  function navigate(path) {
    window.history.pushState({}, "", path);
    setRoute(path);
  }

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    fetch("http://localhost:3000/api/events").then((r) => r.json()).then(setEvents).catch(() => {});
  }, []);

  async function login(e) {
    e.preventDefault();
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return;
    const data = await res.json();
    localStorage.setItem("mis457_auth", JSON.stringify(data));
    setAuth(data);
  }

  function logout() {
    localStorage.removeItem("mis457_auth");
    setAuth(null);
    if (route === "/new") navigate("/");
  }

  return (
    <main style={{ fontFamily: "sans-serif", padding: 24 }}>
      <nav style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate("/")}>Etkinlikler</button>
        <button onClick={() => navigate(auth ? "/new" : "/login")}>/new</button>
        {auth && <button onClick={logout}>Cikis ({auth.user.email})</button>}
      </nav>
      {route === "/new" && (auth ? <NewEventPage auth={auth} onCreated={(ev) => { setEvents((p) => [...p, ev]); navigate("/"); }} /> : <p>Giris gerekli.</p>)}
      {route === "/login" && (
        <form onSubmit={login} style={{ display: "grid", gap: 8, maxWidth: 320 }}>
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit">Giris Yap</button>
        </form>
      )}
      {route !== "/new" && route !== "/login" && (
        <section>
          <h2>Etkinlikler</h2>
          <ul>{events.map((ev) => <li key={ev.id}>{ev.title}</li>)}</ul>
        </section>
      )}
    </main>
  );
}
