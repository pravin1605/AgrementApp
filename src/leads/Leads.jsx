import { useEffect, useState } from "react";
import { getAll, save, remove } from "../db/store";
import { Sheet, waLink } from "../shared/ui";
import { contactFields, fullAddress } from "../shared/fields";

// Match: vacant, same type, rent up to 10% above budget, area text if given.
export const matches = (client, properties) => properties.filter(p => p.status === "Vacant" &&
  (!client.need || p.bhk === client.need) && (!client.budget || Number(p.rent || 0) <= Number(client.budget) * 1.1) &&
  (!client.area || fullAddress(p).includes(client.area.trim().toUpperCase())));

export default function Leads() {
  const [data, setData] = useState({ clients: [], properties: [], visits: [] });
  const [form, setForm] = useState(null);
  const [visit, setVisit] = useState(null);
  const load = () => Promise.all([getAll("contacts"), getAll("properties"), getAll("visits")])
    .then(([c, properties, visits]) => setData({ clients: c.filter(x => x.role === "client"), properties, visits }));
  useEffect(() => { load(); }, []);
  const today = new Date().toLocaleDateString("en-CA");

  return <main className="page">
    <h2>Enquiries</h2>
    {!data.clients.length && <p className="empty">Tap + to add an enquiry.</p>}
    <div className="cards">{data.clients.map(c => <article className="card" key={c.id}>
      {c.followUp && c.followUp <= today && <span className="tag Vacant">Follow up due</span>}
      <h3>{c.name}</h3><p className="muted">{[c.need, c.budget && `₹${c.budget}`, c.area].filter(Boolean).join(" · ")}</p>
      {matches(c, data.properties).map(p => <div className="match" key={p.id}><p>{p.bhk} · ₹{p.rent} · {fullAddress(p)}</p>
        <div className="row"><a className="btn wa" target="_blank" rel="noreferrer" href={waLink(c.mobile, `Hello ${c.name}, ${p.bhk} available: ${[p.building, p.address].filter(Boolean).join(", ")}. Rent ₹${p.rent}, deposit ₹${p.deposit}.`)}>Send</a>
          <button className="btn" onClick={() => setVisit({ name: c.name, mobile: c.mobile, property: fullAddress(p), date: today })}>Plan visit</button></div></div>)}
      {!matches(c, data.properties).length && <p className="muted">No matching vacant flat.</p>}
      <div className="row"><a className="btn" href={`tel:${c.mobile}`}>Call</a><button className="btn" onClick={() => setForm(c)}>Edit</button></div>
    </article>)}</div>
    <h2>Site visits</h2>
    <div className="cards">{[...data.visits].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).map(v => <article className="card" key={v.id}>
      <span className="tag">{v.result || "Planned"}</span><h3>{v.date} {v.time}</h3><p>{v.name}</p><p className="muted">{v.property}</p>
      <div className="row"><button className="btn" onClick={() => setVisit(v)}>Update</button><button className="btn danger" onClick={async () => { if (window.confirm("Delete this visit?")) { await remove("visits", v.id); load(); } }}>Delete</button></div>
    </article>)}</div>
    <button className="fab" aria-label="Add enquiry" onClick={() => setForm({ role: "client", name: "", mobile: "" })}>+</button>
    {form && <Sheet title="Enquiry" fields={contactFields.client} value={form} onClose={() => setForm(null)} onSave={async v => { await save("contacts", v); setForm(null); load(); }} />}
    {visit && <Sheet title="Site visit" fields={[["name","Client"],["property","Property"],["date","Date","date"],["time","Time","time"],["result","Result",["Planned","Interested","Not interested","Deal done"]]]} value={visit} onClose={() => setVisit(null)} onSave={async v => { await save("visits", v); setVisit(null); load(); }} />}
  </main>;
}
