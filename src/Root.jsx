// Main tabs. Agreement (App.jsx) stays loaded so typed details are not lost when you switch.
import { useEffect, useState } from "react";
import App from "./App";
import Home from "./dashboard/Home";
import Properties from "./properties/Properties";
import People from "./contacts/People";
import { House, Building2, Users } from "lucide-react";
import { fullAddress } from "./shared/fields";
import { IndianRupee, Plus } from "lucide-react";
import Money from "./money/Money";
import { notifyDue } from "./money/notify";
import Receipt from "./receipt/Receipt";
import "./shell.css";
import "./theme.css";

export default function Root() {
  const [tab, setTab] = useState(() => { const t = localStorage.getItem("rentdesk-tab"); return ["home","properties","agreement","people","money","receipt"].includes(t) ? t : "home"; });
  const [prefill, setPrefill] = useState(null);
  const fill = (values) => { setPrefill({ ...values }); setTab("agreement"); };

  useEffect(() => { localStorage.setItem("rentdesk-tab", tab); }, [tab]);
  // Red count on Money + notification. Checked on open, on tab change and every minute.
  const [alerts, setAlerts] = useState(0);
  useEffect(() => {
    const check = () => notifyDue().then(setAlerts).catch(() => {});
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, [tab]);
  const up = (v) => String(v || "").toUpperCase();
  const person = (c) => {
    const who = c.role === "owner" ? "licensor" : "licensee";
    const base = { [`${who}Title`]: c.title, [`${who}Name`]: up(c.name), [`${who}Mobile`]: c.mobile, [`${who}Age`]: c.age };
    return c.role === "owner" ? { ...base, licensorAddress: up(c.address) } : { ...base, licenseeEmail: c.email, aadhaarNumber: c.aadhaar,
      panNumber: up(c.pan), previousAddress: up(c.address), permanentAddress: up(c.permanentAddress), natureOfWork: c.work, officeDetails: up(c.office) };
  };
  const fromProperty = (p, owner, tenant) => fill({ clearTenant: true, propertyAddress: fullAddress(p), propertyArea: p.area, rent: p.rent, deposit: p.deposit,
    policeStation: up(p.policeStation), ceilingFans: p.ceilingFans, tubeLights: p.tubeLights, ledBulbs: p.ledBulbs, ac: p.ac, cupboard: p.cupboard, beds: p.beds,
    ...(owner && person(owner)), ...(tenant && person(tenant)) });
  const fromContact = (c) => fill(person(c));

  return <>
    <nav className="main-nav"><strong>RentDesk</strong>
      {[["home","Home",House],["properties","Flats",Building2],["agreement","Agreement",Plus],["people","People",Users],["money","Money",IndianRupee]].map(([id, label, Icon]) =>
        <button key={id} className={`${tab === id ? "on" : ""} ${id === "agreement" ? "make" : ""}`} onClick={() => { setTab(id); window.scrollTo(0, 0); }}><Icon size={22}/><span>{label}</span>{id === "money" && alerts > 0 && <em className="badge">{alerts}</em>}</button>)}
    </nav>
    {tab === "home" && <Home go={setTab} />}
    {tab === "properties" && <Properties onAgreement={fromProperty} />}
    {tab === "receipt" && <Receipt />}
    {tab === "people" && <People onUse={fromContact} />}
    {tab === "money" && <Money />}
    <div className="agreement-tab" hidden={tab !== "agreement"}><App prefill={prefill} /></div>
  </>;
}
