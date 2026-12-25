import { useEffect, useState } from "react";
import { save } from "../db/store";
import { Input } from "../shared/ui";
import { numberToIndianWords } from "../utils/numberToWords";
import Signature from "./Signature";
import { Building, Logo, Stamp } from "./art";
import "./receipt.css";

// CHANGE YOUR BUSINESS DETAILS HERE
const SHOP = { address: "Shop NO-10, Agroli Gaon, Sec-29, CBD Belapur, Navi Mumbai 400614", phone: "+91-7021709371", email: "rdinesh7021@gmail.com", payee: "SUNIL ROKADE" };

const fields = [["invoiceNo","Invoice number"],["date","Date","date"],["name","Customer name"],["type","Type",["Rent","Sale","Purchase","Plot"]],["address1","Address line 1"],["address2","Address line 2"],["address3","City and pincode"],["details","Flat / property details"],["flatNo","Flat number"],["amount","Amount ₹","number"]];
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export default function Receipt() {
  const [f, setF] = useState(() => read("rc-form") || { invoiceNo: `1/${new Date().getFullYear()}`, date: new Date().toLocaleDateString("en-CA"), type: "Rent" });
  const [sign, setSign] = useState(() => read("rc-sign") || "");
  const [stamp, setStamp] = useState(true);
  const [note, setNote] = useState("");
  useEffect(() => { localStorage.setItem("rc-form", JSON.stringify(f)); }, [f]);
  useEffect(() => { localStorage.setItem("rc-sign", JSON.stringify(sign)); }, [sign]);
  const set = (k) => (v) => { setF(old => ({ ...old, [k]: v })); setNote(""); };
  const amount = Number(f.amount) || 0;
  const rs = `Rs. ${amount.toLocaleString("en-IN")}/-`;

  const saveToMoney = async () => {
    if (!f.name || !amount) return setNote("Enter customer name and amount first.");
    await save("charges", { id: `receipt-${f.invoiceNo}`, receiptNo: f.invoiceNo, type: f.type === "Rent" ? "Rent" : "Other", name: f.name, party: f.name, property: f.details, amount: f.amount, paid: f.amount, date: f.date, mode: "Cheque" });
    setNote("Saved in Money.");
  };
  const next = () => {
    const [n, ...rest] = String(f.invoiceNo).split("/");
    setF({ invoiceNo: [(Number(n) || 0) + 1, ...rest].join("/"), date: new Date().toLocaleDateString("en-CA"), type: f.type });
    setNote("");
  };

  return <main className="page">
    <div className="rc-noprint">
      <h1>Generate receipt</h1>
      <div className="card grid">{fields.map(([k, label, t]) => <Input key={k} label={label} value={f[k]} onChange={set(k)} {...(Array.isArray(t) ? { options: t.map(v => [v, v]) } : { type: t || "text" })} />)}</div>
      <Signature onChange={setSign} />
      <div className="row"><button className="btn main" onClick={() => window.print()}>Print / Save as PDF</button>
        <button className="btn" onClick={saveToMoney}>Save to Money</button><button className="btn" onClick={next}>Next receipt</button>
        <label className="btn"><input type="checkbox" checked={stamp} onChange={e => setStamp(e.target.checked)} /> Stamp</label></div>
      {note && <p>{note}</p>}
    </div>
    <div className="rc-scroll"><div className="rc-sheet"><div className="rc-inner">
      <div className="rc-mark"><Building /></div>
      <header><span className="rc-pill">OFFICIAL RECEIPT</span>
        <div className="rc-brand"><Logo /><div><h2>S R <b>ENTERPRISES</b></h2><p>REAL ESTATE &amp; PROPERTY CONSULTANTS</p><small>Sale • Rent • Purchase • Plot</small></div></div>
        <small>📍 {SHOP.address}<br />📞 {SHOP.phone} · ✉️ {SHOP.email}</small></header>
      <div className="rc-between"><h3>INVOICE</h3><p><b>Invoice No:</b> {f.invoiceNo}<br /><b>Date:</b> {f.date?.split("-").reverse().join("/")}</p></div>
      <p>To,<br /><b>{f.name?.toUpperCase()}</b><br />{f.address1}<br />{f.address2}<br />{f.address3}</p>
      <table><thead><tr><th>PARTICULARS</th><th>FLAT NO</th><th>AMOUNT</th></tr></thead>
        <tbody><tr><td><b>Flat given on - {f.type}</b><br />{f.details}</td><td>{f.flatNo}</td><td>{rs}</td></tr></tbody></table>
      <div className="rc-total">TOTAL AMOUNT<b>{rs}</b></div>
      <div className="rc-words"><b>Amount in words:</b><br /><i>{amount ? `${numberToIndianWords(amount)} Only` : ""}</i></div>
      <footer><div><b>NOTE:</b><br />KINDLY ISSUE CHEQUE IN FAVOUR OF <b>{SHOP.payee}</b>.<br />THANK YOU FOR YOUR BUSINESS!</div>
        <div className="rc-signbox">{stamp && <Stamp />}<div className="rc-line">{sign && <img src={sign} alt="Signature" />}</div><b>FOR S R ENTERPRISES</b><br />PROPRIETOR / AUTHORIZED SIGNATORY</div></footer>
    </div></div></div>
  </main>;
}
