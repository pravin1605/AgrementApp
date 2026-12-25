// Contacts and enquiries under one menu button.
import { useState } from "react";
import Contacts from "./Contacts";
import Leads from "../leads/Leads";

export default function People({ onUse }) {
  const [view, setView] = useState("contacts");
  return <><div className="page switch"><div className="segment">
    <button className={view === "contacts" ? "on" : ""} onClick={() => setView("contacts")}>Owners and tenants</button>
    <button className={view === "leads" ? "on" : ""} onClick={() => setView("leads")}>Enquiries and visits</button>
  </div></div>{view === "contacts" ? <Contacts onUse={onUse} /> : <Leads />}</>;
}
