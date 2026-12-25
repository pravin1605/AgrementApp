import { useEffect, useState } from "react";
import { getAll, save, remove } from "../db/store";
import { Sheet, waLink } from "../shared/ui";
import { today, addDays, nextDate, dueNow, statusText, message, addToCalendar } from "./reminders";
import { askPermission } from "./notify";
import { receiptPdf, shareOrDownload } from "../shared/files";

const fields = [["type","Charge",["Brokerage","Stamp duty","Registration","Police verification","Rent","Deposit","Token","Other"]],["name","Received from"],["mobile","Mobile (for reminders)","tel"],["property","Property"],["amount","Total amount ₹","number"],["paid","Amount received ₹","number"],["mode","Payment mode",["Cash","UPI","Bank transfer","Cheque"]],["date","Date","date"],["dueDate","Payment due date","date"],["remindOn","Remind me again on","date"]];
const due = (c) => Number(c.amount || 0) - Number(c.paid || 0);
const money = (n) => `₹${n.toLocaleString("en-IN")}`;

export default function Money() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);
  const [view, setView] = useState("All");
  const load = () => getAll("charges").then(l => setList(l.sort((a, b) => String(b.date).localeCompare(String(a.date)))));
  useEffect(() => { load(); }, []);
  const [onlyBrokerage, setOnlyBrokerage] = useState(false);
  // Send on WhatsApp, note the date, and ask again after 3 days.
  const reminded = async (c) => { await save("charges", { ...c, lastReminded: today(), remindOn: addDays(3) }); load(); };
  const setUpi = () => { const id = window.prompt("Your UPI ID (added to reminder messages)", localStorage.getItem("rentdesk-upi") || ""); if (id !== null) localStorage.setItem("rentdesk-upi", id.trim()); };
  const submit = async (v) => {
    if (!v.mobile) v.mobile = (await getAll("contacts")).find(p => p.name?.toUpperCase() === v.name.trim().toUpperCase())?.mobile || "";
    await save("charges", { ...v, party: v.name, receiptNo: v.receiptNo || `R-${Date.now().toString().slice(-8)}` });
    setForm(null); load();
  };
  return <main className="page">
    <div className="stats"><div className="card stat"><b>{money(list.reduce((s, c) => s + Number(c.paid || 0), 0))}</b><span>Received</span></div>
      <div className="card stat"><b>{money(list.reduce((s, c) => s + due(c), 0))}</b><span>Pending</span></div></div>
    <div className="segment">{["All","Due now","Pending","Paid"].map(v => <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v}</button>)}</div>
    <div className="row filters"><button className={`btn ${onlyBrokerage ? "main" : ""}`} onClick={() => setOnlyBrokerage(!onlyBrokerage)}>Brokerage only</button><button className="btn" onClick={setUpi}>My UPI ID</button><button className="btn" onClick={async () => window.alert(await askPermission())}>Turn on notifications</button></div>
    {!list.length && <p className="empty">Tap + to add brokerage or another charge.</p>}
    <div className="cards">{list.filter(c => (!onlyBrokerage || c.type === "Brokerage") && (view === "All" || (view === "Due now" ? dueNow(c) : view === "Pending" ? due(c) > 0 : due(c) <= 0)))
      .sort((a, b) => (due(b) > 0) - (due(a) > 0) || (nextDate(a) || "9999").localeCompare(nextDate(b) || "9999")).map(c => <article className="card" key={c.id}>
      <span className={`tag ${due(c) > 0 ? "Vacant" : "Rented"}`}>{due(c) > 0 ? `${money(due(c))} · ${statusText(c)}` : "Paid"}</span>
      <h3>{c.type} · {money(Number(c.amount || 0))}</h3><p>{c.party}</p><p className="muted">{c.property} {c.date}</p>
      {due(c) > 0 && <><p className="muted">{c.lastReminded ? `Last reminded ${c.lastReminded}` : "Not reminded yet"}{c.remindOn ? ` · next ${c.remindOn}` : ""}</p>
        <div className="row">{c.mobile ? <a className="btn wa" href={waLink(c.mobile, message(c))} target="_blank" rel="noreferrer" onClick={() => reminded(c)}>Send reminder</a> : <button className="btn" onClick={() => setForm(c)}>Add mobile to remind</button>}
          <button className="btn" onClick={() => addToCalendar(c)}>Phone alert</button></div></>}
      <div className="row"><button className="btn main" onClick={() => shareOrDownload([receiptPdf(c)])} disabled={!Number(c.paid)}>Receipt PDF</button>
        <button className="btn" onClick={() => setForm(c)}>Edit / add payment</button>
        <button className="btn danger" onClick={async () => { if (window.confirm("Delete this charge?")) { await remove("charges", c.id); load(); } }}>Delete</button></div>
    </article>)}</div>
    <button className="fab" aria-label="Add charge" onClick={() => setForm({ type: "Brokerage", name: "", date: today(), dueDate: addDays(7), mode: "Cash" })}>+</button>
    {form && <Sheet title="Charge" fields={fields} value={form} onSave={submit} onClose={() => setForm(null)} />}
  </main>;
}
