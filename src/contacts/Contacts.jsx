import { useEffect, useState } from "react";
import { getAll, save, remove } from "../db/store";
import { Reach, Sheet } from "../shared/ui";
import { contactFields } from "../shared/fields";

const tabs = [["owner","Owners"],["tenant","Tenants"]];

export default function Contacts({ onUse }) {
  const [list, setList] = useState([]);
  const [role, setRole] = useState("owner");
  const [form, setForm] = useState(null);
  const [query, setQuery] = useState("");
  const load = () => getAll("contacts").then(setList);
  useEffect(() => { load(); }, []);
  const shown = list.filter(c => c.role === role && `${c.name} ${c.mobile}`.toLowerCase().includes(query.toLowerCase()));

  return <main className={`page ${role}`}>
    <div className="segment">{tabs.map(([id, label]) => <button key={id} className={role === id ? "on" : ""} onClick={() => setRole(id)}>{label} ({list.filter(c => c.role === id).length})</button>)}</div>
    <input className="search" placeholder="Search name or mobile" value={query} onChange={e => setQuery(e.target.value)} />
    {!shown.length && <p className="empty">Nothing here yet. Tap + to add.</p>}
    <div className="cards">{shown.map(c => <article className="card person" key={c.id}>
      <div className="who"><i>{c.name[0]?.toUpperCase()}</i><div><h3>{c.title} {c.name}</h3><p>{c.mobile}</p>
        <p className="muted">{role === "client" ? [c.need, c.budget && `₹${c.budget}`, c.followUp && `Follow up ${c.followUp}`].filter(Boolean).join(" · ") : c.address}</p></div></div>
      <div className="row"><Reach mobile={c.mobile} />
        {role !== "client" && <button className="btn" onClick={() => onUse(c)}>Use in agreement</button>}
        <button className="btn" onClick={() => setForm(c)}>Edit</button>
        <button className="btn danger" onClick={async () => { if (window.confirm(`Delete ${c.name}?`)) { await remove("contacts", c.id); load(); } }}>Delete</button></div>
    </article>)}</div>
    <button className="fab" aria-label="Add contact" onClick={() => setForm({ role, title: role === "client" ? "" : "MR.", name: "", mobile: "" })}>+</button>
    {form && <Sheet title={`${form.id ? "Edit" : "Add"} ${form.role}`} fields={contactFields[form.role]} value={form} onClose={() => setForm(null)}
      onSave={async v => { await save("contacts", v); setForm(null); load(); }} />}
  </main>;
}
