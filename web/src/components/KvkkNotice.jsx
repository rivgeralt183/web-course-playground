export default function KvkkNotice({ checked, onChange }) {
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13 }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} required />
      <span>
        <strong>KVKK Aydinlatma Metni:</strong> Etkinlik kaydi sirasinda girdiginiz
        veriler yalnizca ders kapsamindaki oturum ve kayit islemleri icin islenir.
      </span>
    </label>
  );
}
