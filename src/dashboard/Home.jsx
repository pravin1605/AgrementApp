import { useEffect, useState } from "react";
import { getAll } from "../db/store";
import { listRecords } from "../history/historyDb";
import { daysLeft } from "../history/renew";
import { toDMY } from "../utils/dateCalculator";
import { dueNow, balance, statusText } from "../money/reminders";
import Skyline from "./Skyline";
import { ReceiptText, FilePlus2, Building2, Users, IndianRupee } from "lucide-react";
import { Reach } from "../shared/ui";
import { exportAll, importAll } from "../db/backup";
import { changePin } from "../shared/Lock";

export default function Home({ go }) {
  const [data, setData] = useState({ properties: [], contacts: [], records: [] });
  const load = () => Promise.all([getAll("properties"), getAll("contacts"), listRecords()])
    .then(([properties, contacts, records]) => setData({ properties, contacts, records }));
  useEffect(() => { load(); }, []);

  const ending = data.records.map(r => ({ ...r, left: daysLeft(r.data.endDate) }))
    .filter(r => r.left !== null && r.left <= 60).sort((a, b) => a.left - b.left);
  const vacant = data.properties.filter(p => p.status === "Vacant").length;
  const stats = [["Total flats", data.properties.length, "properties"], ["Vacant", vacant, "properties"],
    ["Ending in 30 days", ending.filter(r => r.left >= 0 && r.left <= 30).length], ["Ending in 60 days", ending.filter(r => r.left >= 0).length]];

  const [today, setToday] = useState([]);
  useEffect(() => {
    const day = new Date().toLocaleDateString("en-CA");
    Promise.all([getAll("contacts"), getAll("visits"), getAll("charges")]).then(([c, v, m]) => setToday([
      ...c.filter(x => x.role === "client" && x.followUp && x.followUp <= day).map(x => [`Follow up: ${x.name}`, "people"]),
      ...v.filter(x => x.date === day).map(x => [`Visit ${x.time || ""}: ${x.name}`, "people"]),
      ...m.filter(dueNow).map(x => [`Collect ₹${balance(x)} ${x.type} from ${x.party} (${statusText(x)})`, "money"])
    ]));
  }, []);
  const importData = (file) => importAll(file).then(() => window.location.reload()).catch(e => window.alert(e.message));

  return <main className="page">
    <section className="hero"><div><h1>Namaste! What shall we do?</h1><p>Tap one to start.</p></div><Skyline /></section>
    <div className="tiles">{[["receipt","Generate receipt","Stamp and signature",ReceiptText,"coral"],["agreement","Make agreement","Fill and download",FilePlus2,"coral"],["properties","My flats",`${vacant} vacant`,Building2,"teal"],
      ["people","People","Owners, tenants, enquiries",Users,"sun"],["money","Money","Charges and receipts",IndianRupee,"mint"]].map(([to, title, sub, Icon, tone]) =>
      <button key={to} className={`tile ${tone}`} onClick={() => go(to)}><i><Icon size={28}/></i><b>{title}</b><span>{sub}</span></button>)}</div>
    <div className="stats">{stats.map(([label, value, to]) => <button key={label} className="card stat" onClick={() => to && go(to)}><b>{value}</b><span>{label}</span></button>)}</div>
    {today.length > 0 && <><h2>To do today</h2>{today.map(([text, to], i) => <button key={i} className="card todo" onClick={() => go(to)}>{text}</button>)}</>}
    <h2>Renewal reminders</h2>
    {!ending.length && <p className="muted">No agreement is ending in the next 60 days.</p>}
    <div className="cards">{ending.map(r => {
      const message = `Hello, the Leave and License agreement for ${r.data.propertyAddress} ${r.left < 0 ? "ended" : "ends"} on ${toDMY(r.data.endDate)}. Please tell me if you would like to renew.`;
      return <article className="card" key={r.id}><span className="tag Vacant">{r.left < 0 ? "Expired" : `${r.left} days left`}</span>
        <h3>{r.data.licenseeName}</h3><p>{r.data.propertyAddress}</p>
        <p className="muted">Tenant</p><div className="row"><Reach mobile={r.data.licenseeMobile} message={message} /></div>
        <p className="muted">Owner: {r.data.licensorName}</p><div className="row"><Reach mobile={r.data.licensorMobile} message={message} /></div></article>;
    })}</div>
    <h2>Backup and safety</h2>
    <div className="row"><button className="btn main" onClick={() => exportAll().catch(e => window.alert(e.message))}>Backup everything</button>
      <label className="btn">Restore<input type="file" accept=".json" hidden onChange={e => { if (e.target.files[0]) importData(e.target.files[0]); e.target.value = ""; }} /></label>
      <button className="btn" onClick={changePin}>Set app PIN</button></div>
  </main>;
}
