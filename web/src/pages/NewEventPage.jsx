import { useState } from "react";
import KvkkNotice from "../components/KvkkNotice";

export default function NewEventPage({ auth, onCreated }) {
  const [title, setTitle] = useState("");
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [error, setError] = useState("");

  if (!auth?.token) return <p>Bu sayfaya erismek icin giris yapmalisiniz.</p>;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const res = await fetch("http://localhost:3000/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ title, kvkkAccepted }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error || "Kayit basarisiz");
    setTitle("");
    setKvkkAccepted(false);
    onCreated?.(data);
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12, maxWidth: 480 }}>
      <h2>Yeni Etkinlik</h2>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Etkinlik basligi" required />
      <KvkkNotice checked={kvkkAccepted} onChange={setKvkkAccepted} />
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      <button type="submit">Kaydet</button>
    </form>
  );
}
