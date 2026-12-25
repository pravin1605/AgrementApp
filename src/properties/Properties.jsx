import { useEffect, useState } from "react";
import { getAll, save, remove } from "../db/store";
import { Input, Reach, Sheet, waLink } from "../shared/ui";
import { smallPhoto, shareOrDownload } from "../shared/files";
import { propertyFields, fullAddress } from "../shared/fields";

export default function Properties({ onAgreement }) {
  const [list, setList] = useState([]);
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState(null);
  const [deal, setDeal] = useState(null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const load = () => Promise.all([getAll("properties").then(setList), getAll("contacts").then(setPeople)]);
  useEffect(() => { load(); }, []);
  const of = (role) => people.filter(p => p.role === role);

  const submit = async ({ ownerName, ownerMobile, ...p }) => {
    if (!p.ownerId && ownerName) { // new owner typed inside the property form
      p.ownerId = crypto.randomUUID();
      await save("contacts", { id: p.ownerId, role: "owner", title: "MR.", name: ownerName, mobile: ownerMobile });
    }
    await save("properties", p); setForm(null); load();
  };
  const shown = list.filter(p => (filter === "All" || p.status === filter) && fullAddress(p).includes(query.toUpperCase()));
  const shareCard = async (p) => {
    const files = await Promise.all((p.photos || []).map(async (url, i) => new File([await (await fetch(url)).blob()], `flat-${i + 1}.jpg`, { type: "image/jpeg" })));
    shareOrDownload(files, share(p));
  };
  const share = (p) => `*${p.bhk} for rent*\n${[p.building, p.address].filter(Boolean).join(", ")}\n${p.furnishing || ""}\nRent: ₹${p.rent}\nDeposit: ₹${p.deposit}`;

  return <main className="page">
    <div className="segment">{["All","Vacant","Rented"].map(f => <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>{f}</button>)}</div>
    <input className="search" placeholder="Search building, sector or flat" value={query} onChange={e => setQuery(e.target.value)} />
    {!shown.length && <p className="empty">No properties. Tap + to add.</p>}
    <div className="cards">{shown.map(p => {
      const owner = people.find(o => o.id === p.ownerId);
      return <article className="card" key={p.id}>
        <button className={`tag ${p.status}`} onClick={async () => { await save("properties", { ...p, status: p.status === "Vacant" ? "Rented" : "Vacant" }); load(); }}>{p.status} ⇄</button>
        {p.photos?.[0] && <img className="cover" src={p.photos[0]} alt="" />}
        <h3>{p.bhk} · ₹{p.rent || "—"}/month</h3><p>{fullAddress(p)}</p><p className="muted">{owner ? `Owner: ${owner.name}` : "No owner selected"}</p>
        <div className="row"><button className="btn main" onClick={() => setDeal(p)}>Make agreement</button>
          {p.photos?.length ? <button className="btn wa" onClick={() => shareCard(p)}>Share photos</button> : <a className="btn wa" href={waLink("", share(p))} target="_blank" rel="noreferrer">Share</a>}
          <Reach mobile={owner?.mobile} />
          <button className="btn" onClick={() => setForm(p)}>Edit</button>
          <button className="btn" onClick={async () => { await save("properties", { ...p, id: "", flatNo: "", status: "Vacant" }); load(); }}>Copy</button>
          <button className="btn danger" onClick={async () => { if (window.confirm("Delete this property?")) { await remove("properties", p.id); load(); } }}>Delete</button></div>
      </article>;
    })}</div>
    <button className="fab" aria-label="Add property" onClick={() => setForm({ bhk: "1 BHK", status: "Vacant", address: "" })}>+</button>
    {form && <Sheet title={form.id ? "Edit property" : "Add property"} fields={propertyFields} value={form} onSave={submit} onClose={() => setForm(null)}>
      {(f, set) => <>
        <label className="in"><span>Photos (up to 4)</span><input type="file" accept="image/*" multiple onChange={async e => set("photos")(await Promise.all(Array.from(e.target.files).slice(0, 4).map(smallPhoto)))} /></label>
        <div className="thumbs">{(f.photos || []).map((u, i) => <img key={i} src={u} alt="" />)}</div>
        <Input label="Owner" value={f.ownerId} onChange={set("ownerId")} options={[["", "+ New owner"], ...of("owner").map(o => [o.id, o.name])]} />
        {!f.ownerId && <><Input label="New owner name" value={f.ownerName} onChange={set("ownerName")} /><Input label="New owner mobile" type="tel" value={f.ownerMobile} onChange={set("ownerMobile")} /></>}
      </>}
    </Sheet>}
    {deal && <Sheet title="Who is the tenant?" fields={[]} value={{ tenantId: "" }} onClose={() => setDeal(null)}
      onSave={({ tenantId }) => onAgreement(deal, people.find(o => o.id === deal.ownerId), people.find(o => o.id === tenantId))}>
      {(f, set) => <Input label="Tenant" value={f.tenantId} onChange={set("tenantId")} options={[["", "New tenant (type in form)"], ...of("tenant").map(o => [o.id, o.name])]} />}
    </Sheet>}
  </main>;
}
