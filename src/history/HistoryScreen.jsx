// SCREEN ONLY: search, open, renew, download, delete and backup.
import { useEffect, useState } from "react";
import { listRecords, deleteRecord } from "./historyDb";
import { exportBackup, importBackup } from "./backup";
import { daysLeft } from "./renew";
import { toDMY } from "../utils/dateCalculator";
import "./history.css";

export default function HistoryScreen({ onClose, onOpen, onRenew, onDownload }) {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("new");
  const [note, setNote] = useState("");

  const load = () => listRecords().then(setRecords).catch(e => setNote(`History could not be read: ${e.message}`));
  useEffect(() => { load(); }, []);

  const ending = (r) => { const d = daysLeft(r.data.endDate); return d !== null && d <= 60; };
  const shown = records.filter(r => (status === "All" || (status === "Expired" ? daysLeft(r.data.endDate) < 0 : status === "Active" ? daysLeft(r.data.endDate) >= 0 : ending(r))) &&
    `${r.data.licenseeName} ${r.data.licensorName} ${r.data.propertyAddress}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === "end" ? String(a.data.endDate).localeCompare(String(b.data.endDate)) : sort === "name" ? a.data.licenseeName.localeCompare(b.data.licenseeName) : b.savedAt - a.savedAt);

  const remove = async (r) => {
    if (!window.confirm(`Delete the record of ${r.data.licenseeName}? This cannot be undone.`)) return;
    try { await deleteRecord(r.id); load(); } catch (e) { setNote(e.message); }
  };
  const restore = async (file) => {
    if (!file) return;
    try { setNote(`${await importBackup(file)} record(s) imported.`); load(); }
    catch (e) { setNote(`Import failed: ${e.message}`); }
  };

  return <div className="history-overlay"><div className="history-box">
    <header><h2>Document History ({records.length})</h2><button onClick={onClose}>Close</button></header>
    <div className="history-tools">
      <input placeholder="Search tenant, owner or flat" value={query} onChange={e => setQuery(e.target.value)} />
      {["All","Active","Ending","Expired"].map(s => <button key={s} className={status === s ? "on" : ""} onClick={() => setStatus(s)}>{s}</button>)}
      <select value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest first</option><option value="end">Ending first</option><option value="name">Tenant A–Z</option></select>
      <button onClick={() => exportBackup().catch(e => setNote(e.message))} disabled={!records.length}>Export backup</button>
      <label>Import backup<input type="file" accept=".json" hidden onChange={e => { restore(e.target.files[0]); e.target.value = ""; }} /></label>
    </div>
    <p className="history-note">{shown.length} shown · Total monthly rent ₹{shown.reduce((s, r) => s + Number(r.data.rent || 0), 0).toLocaleString("en-IN")}</p>
    {note && <p className="history-note">{note}</p>}
    {!shown.length && <p className="history-note">No records to show. A record is saved when you download an agreement.</p>}
    {shown.map(r => {
      const left = daysLeft(r.data.endDate);
      return <article key={r.id}>
        <div>
          <strong>{r.data.licenseeName}</strong>
          {ending(r) && <em>{left < 0 ? "Expired" : `${left} days left`}</em>}
          <p>{r.data.propertyAddress}</p>
          <small>Owner: {r.data.licensorName} · {toDMY(r.data.startDate)} to {toDMY(r.data.endDate)} · Rent ₹{r.data.rent}</small>
        </div>
        <nav>
          <button onClick={() => onOpen(r)}>Open / Edit</button>
          <button onClick={() => onRenew(r)} disabled={!r.data.endDate}>Renew</button>
          <button onClick={() => onDownload(r)}>Word</button>
          {r.data.licenseeMobile && <a href={`tel:${r.data.licenseeMobile}`}>Call tenant</a>}
          {r.data.licensorMobile && <a href={`tel:${r.data.licensorMobile}`}>Call owner</a>}
          <button className="danger" onClick={() => remove(r)}>Delete</button>
        </nav>
      </article>;
    })}
  </div></div>;
}
