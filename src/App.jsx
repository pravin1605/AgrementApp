import { useEffect, useMemo, useRef, useState } from "react";
import { renderAsync } from "docx-preview";
import { FileText, Users, House, Wallet, Download, Printer, FileCheck2, ShieldCheck, ChevronRight, RotateCcw, Camera, Trash2, Smartphone, Share2, PenLine } from "lucide-react";
import { generateAgreement, downloadAgreement } from "./utils/documentGenerator";
import { numberToIndianWords } from "./utils/numberToWords";
import { preparePhoto } from "./utils/photoUtils";
import { numberPreviewPages, fitPreviewToWidth } from "./utils/pageNumbers";

import HistoryScreen from "./history/HistoryScreen";
import { saveAgreement, restorePhotos } from "./history/historyDb";
import { renewData } from "./history/renew";

import { remember } from "./db/remember";

import { getAll, save } from "./db/store";

import Art from "./shared/Art";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const initialData = {
  agreementPlace: "CBD-BELAPUR, NAVI MUMBAI", agreementDate: "2026-11-15", jurisdiction: "Navi Mumbai",
  licensorTitle: "MR.", licensorName: "", licensorAge: "", licensorAddress: "", licensorMobile: "",
  licenseeTitle: "MR.", licenseeName: "", licenseeAge: "", licenseeAddress: "", licenseeMobile: "", licenseeEmail: "",
  passportNumber: "N.A.", panNumber: "", aadhaarNumber: "", previousAddress: "", permanentAddress: "",
  propertyAddress: "", propertyArea: "", areaUnit: "Sq.ft.", areaType: "Carpet", startDate: "2026-12-01", endDate: "2027-10-31", duration: "11",
  rent: "15000", rentWords: "FIFTEEN THOUSAND", rentDue: "10TH", deposit: "30000", depositWords: "THIRTY THOUSAND",
  renewalIncrease: "10", renewalAlternative: "", ceilingFans: "2", tubeLights: "2", ledBulbs: "2", ac: "0", fridge: "0", washingMachine: "0", cupboard: "1", beds: "1",
  policeStation: "", policeChowki: "", familyMale: "1", familyFemale: "1", familyChildren: "0", natureOfWork: "SERVICE", officeDetails: "",
  reference1: "", reference2: "", agentDetails: "",
  ownerWitness1: "", ownerWitness2: "", tenantWitness1: "", tenantWitness2: "", receiptWitness1: "", receiptWitness2: ""
};

// Email is the only detail kept as typed; everything else is written in CAPITAL letters.
const KEEP_CASE = ["licenseeEmail"];
const STORAGE_KEY = "leave-license-form";

// Restores what was typed before a refresh (saved only in this browser).
const loadData = () => {
  try { return { ...initialData, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
  catch { return initialData; }
};

const EXTRA = ["licenseeEmail","passportNumber","permanentAddress","rentWords","depositWords","agreementDate","agreementPlace","jurisdiction","areaUnit","areaType","rentDue","renewalIncrease","renewalAlternative","policeChowki"];

const sections = [
  { id: "owner", label: "Owner", icon: House, description: "Licensor: the person giving the property on rent", need: ["licensorName","licensorAge","licensorMobile","licensorAddress"] },
  { id: "tenant", label: "Tenant", icon: Users, description: "Licensee: the person taking the property on rent", need: ["licenseeName","licenseeAge","licenseeMobile","previousAddress","aadhaarNumber","panNumber"] },
  { id: "property", label: "Property", icon: FileText, need: ["propertyAddress","propertyArea"], description: "Rental premises and agreement location" },
  { id: "financial", label: "Agreement & Rent", icon: Wallet, need: ["startDate","endDate","rent","deposit"], description: "Agreement dates, rent and deposit" },
  { id: "police", label: "Police Form", icon: ShieldCheck, description: "Tenant verification information" },
  { id: "amenities", label: "Amenities", icon: FileCheck2, description: "Fixtures and fittings supplied" },
  { id: "witnesses", label: "Witnesses", icon: PenLine, description: "Witness names for the receipt (page 6)" }
];

function App({ prefill }) {
  const [data, setData] = useState(loadData);
  const [active, setActive] = useState("owner");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [previewBlob, setPreviewBlob] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  // Owner / tenant passport photos (used on the signature page and in the police form)
  const [photos, setPhotos] = useState({ owner: null, tenant: null });
  const [installEvent, setInstallEvent] = useState(null); // "Install app" prompt (Chrome / Edge / Android)
  const [historyOpen, setHistoryOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const check = () => setOnline(navigator.onLine);
    window.addEventListener("online", check); window.addEventListener("offline", check);
    return () => { window.removeEventListener("online", check); window.removeEventListener("offline", check); };
  }, []);
  // Phones: keep the selected step visible in the scrolling bottom bar.
  useEffect(() => { document.querySelector(".step.selected")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [active]);
  // Details sent from the Properties or Contacts tab.
  useEffect(() => {
    if (!prefill) return;
    const { clearTenant, ...values } = prefill;
    const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v));
    const blank = clearTenant ? Object.fromEntries(Object.entries(initialData).filter(([k]) => /^(licensee|tenantWitness|family|reference|passport|pan|aadhaar|previous|permanent|office|receiptWitness2)/.test(k))) : {};
    if (clearTenant) removePhoto("tenant");
    setData(old => ({ ...old, ...blank, ...filled,
      ...(filled.rent && { rentWords: numberToIndianWords(filled.rent).toUpperCase() }),
      ...(filled.deposit && { depositWords: numberToIndianWords(filled.deposit).toUpperCase() }) }));
  }, [prefill]);
  const [showAll, setShowAll] = useState(false);
  const previewRef = useRef(null);
  const draftReady = useRef(false);
  useEffect(() => {
    getAll("drafts").then(([draft]) => { if (draft) setPhotos(restorePhotos(draft.photos)); }).catch(() => {}).finally(() => { draftReady.current = true; });
  }, []);
  useEffect(() => {
    if (!draftReady.current) return;
    const keep = (p) => p && { bytes: p.bytes, type: p.type, name: p.name };
    save("drafts", { id: "form", photos: { owner: keep(photos.owner), tenant: keep(photos.tenant) } }).catch(() => {});
  }, [photos]);
  const autoPrintRef = useRef(false);
  const styleRef = useRef(null);

  useEffect(() => {
    if (!previewBlob || !previewOpen || !previewRef.current || !styleRef.current) return;
    previewRef.current.innerHTML = "";
    styleRef.current.innerHTML = "";
    renderAsync(previewBlob, previewRef.current, styleRef.current, {
      className: "agreement-preview", inWrapper: true, ignoreWidth: false,
      ignoreHeight: false, breakPages: true, renderHeaders: true, renderFooters: true
    }).then(() => {
      numberPreviewPages(previewRef.current); // docx-preview does not calculate page-number fields
      fitPreviewToWidth(previewRef.current);  // phones: shrink pages to the screen width
      // "Download PDF" opens the preview and prints it once every page has been drawn.
      if (autoPrintRef.current) { autoPrintRef.current = false; setTimeout(printPdf, 400); }
    }).catch((error) => setMessage(`Preview error: ${error.message}`));
  }, [previewBlob, previewOpen]);

  useEffect(() => {
    if (!previewOpen) return;
    const refit = () => fitPreviewToWidth(previewRef.current);
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [previewOpen]);

  useEffect(() => {
    const onPrompt = (event) => { event.preventDefault(); setInstallEvent(event); };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  // iPhone/iPad Safari has no install prompt, so we show the same button and explain the steps.
  const isStandalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const showInstall = !isStandalone && (!!installEvent || isIOS);
  const installApp = async () => {
    if (!installEvent) { setMessage("To install on iPhone/iPad: tap the Share button in Safari, then choose “Add to Home Screen”."); return; }
    installEvent.prompt();
    try { await installEvent.userChoice; } catch { /* ignored */ }
    setInstallEvent(null);
  };

  // Phones: send the Word file to WhatsApp / Drive / Files through the system share sheet.
  const canShareWord = useMemo(() => {
    try { return typeof navigator.canShare === "function" && navigator.canShare({ files: [new File(["x"], "a.docx", { type: DOCX_MIME })] }); }
    catch { return false; }
  }, []);
  const shareWord = async () => {
    if (!previewBlob) return;
    const name = `Leave-License-${(data.licenseeName || "Agreement").trim().replace(/[^a-z0-9-_ ]/gi, "").replace(/\s+/g, "-")}.docx`;
    try { await navigator.share({ files: [new File([previewBlob], name, { type: DOCX_MIME })], title: name }); }
    catch (error) { if (error?.name !== "AbortError") setMessage(`Share failed: ${error.message}`); }
  };

  // Print the preview as PDF. Page 1 prints as A4 and every other page as Legal (see @page rules in global.css).
  const printPdf = () => {
    const previous = document.title;
    document.title = `Leave-License-${(data.licenseeName || "Agreement").trim().replace(/\s+/g, "-")}`;
    const restore = () => { document.title = previous; window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore);
    window.print();
  };

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* storage blocked: skip autosave */ }
  }, [data]);

  // Converts typed text to capitals without moving the cursor to the end.
  const typeText = (name, el) => {
    if (!KEEP_CASE.includes(name) && typeof el.selectionStart === "number") {
      const { selectionStart, selectionEnd } = el;
      el.value = el.value.toUpperCase();
      el.setSelectionRange(selectionStart, selectionEnd);
    }
    update(name, el.value);
  };

  const update = (name, value) => {
    setData(old => {
      const next = { ...old, [name]: value };
      if ((name === "startDate" || name === "duration") && next.startDate && Number(next.duration) > 0) {
        const [y, m, d] = next.startDate.split("-").map(Number);
        next.endDate = new Date(Date.UTC(y, m - 1 + Number(next.duration), d - 1)).toISOString().slice(0, 10);
      }
      if (name === "rent") next.rentWords = numberToIndianWords(value).toUpperCase();
      if (name === "deposit") next.depositWords = numberToIndianWords(value).toUpperCase();
      return next;
    });
    setMessage("");
  };

  const choosePhoto = async (who, file) => {
    if (!file) return;
    try {
      const photo = await preparePhoto(file);
      setPhotos(old => { if (old[who]?.url) URL.revokeObjectURL(old[who].url); return { ...old, [who]: photo }; });
      setMessage("");
    } catch (error) { setMessage(error.message); }
  };
  const removePhoto = (who) => setPhotos(old => { if (old[who]?.url) URL.revokeObjectURL(old[who].url); return { ...old, [who]: null }; });
  const resetAll = () => { setData(initialData); Object.values(photos).forEach(p => p?.url && URL.revokeObjectURL(p.url)); setPhotos({ owner: null, tenant: null }); setMessage("Form cleared."); };

  const photoField = (who, label) => (
    <div className="photo-field" key={`photo-${who}`}>
      <div className="photo-preview">{photos[who] ? <img src={photos[who].url} alt={label} /> : <Camera size={26} />}</div>
      <div className="photo-info">
        <strong>{label}</strong>
        <small>Passport-size photo – printed on the signature page and in the police form. JPG or PNG.</small>
        <div className="photo-actions">
          <label className="secondary-btn photo-pick"><Camera size={14} /> {photos[who] ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/*" hidden onChange={e => { choosePhoto(who, e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <label className="secondary-btn photo-pick camera-only"><Camera size={14} /> Take photo
            <input type="file" accept="image/*" capture="environment" hidden onChange={e => { choosePhoto(who, e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {photos[who] && <button type="button" className="secondary-btn" onClick={() => removePhoto(who)}><Trash2 size={14} /> Remove</button>}
        </div>
      </div>
    </div>
  );

  const field = (label, name, options = {}) => (
    <label className={`field ${options.wide ? "wide" : ""} ${EXTRA.includes(name) ? "extra" : ""}`} key={name}>
      <span>{label}{options.required && <b className="required">*</b>}</span>
      {options.textarea ? <textarea rows={3} value={data[name] ?? ""} placeholder={options.placeholder || "Enter " + label.toLowerCase()} autoCapitalize="characters" onChange={e => typeText(name, e.target)} /> :
      options.select ? <select value={data[name] ?? ""} onChange={e => update(name, e.target.value)}>{options.select.map(x => <option key={x} value={x}>{x}</option>)}</select> :
      <input type={options.type || "text"} min={options.type === "number" ? "0" : undefined} value={data[name] ?? ""} placeholder={options.placeholder || "Enter " + label.toLowerCase()} autoCapitalize={KEEP_CASE.includes(name) ? "off" : "characters"} onChange={e => options.type === "number" || options.type === "date" || options.type === "email" ? update(name, e.target.value) : typeText(name, e.target)} />}
      {options.hint && <small>{options.hint}</small>}
    </label>
  );

  // Same owner and flat, next tenant: clear only tenant details.
  const newTenant = () => {
    if (!window.confirm("Clear tenant details only? Owner and property stay filled.")) return;
    const keys = Object.keys(initialData).filter(k => /^(licensee|tenantWitness|family|reference)/.test(k))
      .concat("passportNumber","panNumber","aadhaarNumber","previousAddress","permanentAddress","officeDetails","natureOfWork","receiptWitness2");
    setData(old => ({ ...old, ...Object.fromEntries(keys.map(k => [k, initialData[k]])) }));
    removePhoto("tenant");
    setActive("tenant");
  };

  // Enter moves to the next box, so the form can be typed without the mouse.
  const nextOnEnter = (e) => {
    if (e.key !== "Enter" || !["INPUT","SELECT"].includes(e.target.tagName)) return;
    e.preventDefault();
    const boxes = Array.from(e.currentTarget.querySelectorAll('input:not([type="file"]),select,textarea'));
    boxes[boxes.indexOf(e.target) + 1]?.focus();
  };

  // History actions: load a saved record into the form (renew = with next term's dates and rent).
  const openRecord = (record, renew = false) => {
    if (!window.confirm("Replace what is in the form with this saved record?")) return;
    Object.values(photos).forEach(p => p?.url && URL.revokeObjectURL(p.url));
    const saved = { ...initialData, ...record.data };
    setData(renew ? renewData(saved) : saved);
    setPhotos(restorePhotos(record.photos));
    setActive(renew ? "financial" : "owner");
    setHistoryOpen(false);
    setMessage(renew ? "Renewal ready. Check dates and rent, then download." : "Saved record opened.");
  };
  const downloadRecord = async (record) => {
    try { downloadAgreement(await generateAgreement({ ...initialData, ...record.data }, record.photos), `Leave-License-${record.data.licenseeName}`); }
    catch (error) { window.alert(`Download failed: ${error.message}`); }
  };

  const goStep = (move) => {
    const next = sections[sections.findIndex(s => s.id === active) + move];
    if (next) { setActive(next.id); window.scrollTo({ top: 0, behavior: "smooth" }); }
  };

  const current = sections.find(s => s.id === active);

  // mode: "word" = download .docx, "preview" = open preview, "pdf" = open preview and print/save as PDF
  const createDocument = async (mode = "word") => {
    if (!data.licensorName.trim() || !data.licenseeName.trim() || !data.propertyAddress.trim()) {
      setMessage("Please complete the owner name, tenant name and complete property address first.");
      setActive(!data.licensorName.trim() ? "owner" : !data.licenseeName.trim() ? "tenant" : "property");
      return;
    }
    try {
      setBusy(true); setMessage("");
      const blob = await generateAgreement(data, photos);
      setPreviewBlob(blob);
      let historyFailed = false;
      if (mode !== "preview") await remember(data).catch(e => console.warn("Contacts not saved:", e));
      if (mode !== "preview") await saveAgreement(data, photos).catch(() => { historyFailed = true; });
      if (mode === "share") {
        const name = `Leave-License-${data.licenseeName.trim().replace(/[^a-z0-9-_ ]/gi, "").replace(/\s+/g, "-")}.docx`;
        try { await navigator.share({ files: [new File([blob], name, { type: DOCX_MIME })], title: name }); }
        catch (error) {
          // Some phones refuse sharing after a delay: the preview has its own Share button.
          if (error?.name !== "AbortError") { setPreviewOpen(true); setMessage("Tap Share at the top of the preview."); }
        }
        if (historyFailed) window.alert("Document created, but it could not be saved to History.");
        return;
      }
      if (mode === "pdf") { autoPrintRef.current = true; setPreviewOpen(true); }
      else if (mode === "preview") setPreviewOpen(true);
      else downloadAgreement(blob, `Leave-License-${data.licenseeName}`);
      setMessage(mode === "pdf" ? "In the print window choose “Save as PDF”, keep Margins = None and Scale = 100%. Page 1 is A4 and the other pages are Legal." : mode === "preview" ? "Document preview is ready. Use Download PDF to save it as a PDF." : "Word agreement downloaded. Open it in Microsoft Word and verify all pages before signing.");
      if (historyFailed) setMessage("Document created, but it could not be saved to History.");
    } catch (error) {
      console.error(error); setMessage(`Generation failed: ${error.message}`);
    } finally { setBusy(false); }
  };

  const renderSection = () => {
    if (active === "owner") return <>
      <div className="party-banner"><b>O</b><div><h3>OWNER / LICENSOR</h3><p>Fill only the owner’s details here.</p></div></div>
      <div className="form-grid">
        {field("Title", "licensorTitle", {select:["MR.","MRS.","MS."]})}
        {field("Owner full name", "licensorName", {required:true})}
        {field("Age", "licensorAge", {type:"number"})}
        {field("Mobile number", "licensorMobile", {type:"tel"})}
        {field("Full residential address with PIN code", "licensorAddress", {textarea:true,wide:true})}
        {photoField("owner", "Owner photo")}
      </div>
      <div className="subheading second"><h3>Owner – in the presence of</h3><p>Printed on page 5. Leave blank to write by hand.</p></div>
      <div className="form-grid">
        {field("Owner witness 1 name", "ownerWitness1")}
        {field("Owner witness 2 name", "ownerWitness2")}
      </div>
      </>;
    if (active === "tenant") return <>
      <div className="party-banner"><b>T</b><div><h3>TENANT / LICENSEE</h3><p>Fill only the tenant’s details here.</p></div></div>
      <div className="form-grid">
        {field("Title", "licenseeTitle", {select:["MR.","MRS.","MS."]})}
        {field("Tenant full name", "licenseeName", {required:true})}
        {field("Age", "licenseeAge", {type:"number"})}
        {field("Mobile number", "licenseeMobile", {type:"tel"})}
        {field("Email address", "licenseeEmail", {type:"email"})}
        {field("Passport number", "passportNumber")}
        {field("PAN card number", "panNumber")}
        {field("Aadhaar number", "aadhaarNumber")}
        {field("Permanent address", "permanentAddress", {textarea:true,wide:true})}
        {field("Previous residential address (printed on page 2)", "previousAddress", {textarea:true,wide:true})}
        <button type="button" className="secondary-btn quick" onClick={() => update("permanentAddress", data.previousAddress)}>Copy this to permanent address</button>
        {photoField("tenant", "Tenant photo")}
      </div>
      <div className="subheading second"><h3>Tenant – in the presence of</h3><p>Printed on page 5. Leave blank to write by hand.</p></div>
      <div className="form-grid">
        {field("Tenant witness 1 name", "tenantWitness1")}
        {field("Tenant witness 2 name", "tenantWitness2")}
      </div>
    </>;
    if (active === "property") return <div className="form-grid">
      {field("Complete rental property address", "propertyAddress", {textarea:true,wide:true,required:true})}
      {field("Property area", "propertyArea", {type:"number"})}
      {field("Area unit", "areaUnit", {select:["Sq.ft.","Sq.mtr."]})}
      {field("Area measurement type", "areaType", {select:["Carpet","Built-up"]})}
      {field("Agreement place", "agreementPlace")}
      {field("Legal jurisdiction", "jurisdiction", {select:["Mumbai","Navi Mumbai"]})}
      {field("Police station", "policeStation")}
      {field("Police chowki", "policeChowki")}
    </div>;
    if (active === "financial") return <div className="form-grid">
      {field("Agreement execution date", "agreementDate", {type:"date"})}
      {field("License start date", "startDate", {type:"date"})}
      {field("Duration (months)", "duration", {type:"number"})}
      {field("License end date", "endDate", {type:"date",hint:"Filled from start date and duration."})}
      {field("Monthly rent (₹)", "rent", {type:"number"})}
      {field("Monthly rent in words", "rentWords", {hint:"Automatically calculated; you can edit it."})}
      <div className="chips"><span>Quick deposit:</span>{[2,3,6].map(n => <button type="button" key={n} onClick={() => update("deposit", String(Number(data.rent || 0) * n))}>{n} × rent</button>)}</div>
      {field("Rent due date", "rentDue", {placeholder:"e.g. 10th"})}
      {field("Security deposit (₹)", "deposit", {type:"number"})}
      {field("Deposit in words", "depositWords", {hint:"Automatically calculated; you can edit it."})}
      {field("Renewal increase (%)", "renewalIncrease", {type:"number"})}
      {field("Alternative renewal increase (%) – optional", "renewalAlternative", {type:"number",hint:"Leave blank to remove the unused alternative from the template."})}
    </div>;
    if (active === "police") return <>
      <div className="form-grid">
        {field("Nature of work", "natureOfWork", {select:["CORPORATE","SERVICE","BUSINESS","STUDENT","OTHER"]})}
        {field("Office / company details and mobile", "officeDetails", {textarea:true,wide:true})}
        {field("Family members – Male", "familyMale", {type:"number"})}
        {field("Family members – Female", "familyFemale", {type:"number"})}
        {field("Family members – Children", "familyChildren", {type:"number"})}
        {field("Reference 1 – name, address and mobile", "reference1", {textarea:true,wide:true})}
        {field("Reference 2 – name, address and mobile", "reference2", {textarea:true,wide:true})}
        {field("Agent / estate consultant details", "agentDetails", {textarea:true,wide:true})}
      </div>
      <p className="info-note">The police station and chowki fields are collected above. The supplied original form uses dotted lines for these entries; those lines are retained in this first template version.</p>
    </>;
    if (active === "witnesses") return <>
      <div className="form-grid">
        {field("Receipt witness 1 name", "receiptWitness1")}
        {field("Receipt witness 2 name", "receiptWitness2")}
      </div>
      <button type="button" className="secondary-btn copy-btn" onClick={() => setData(old => ({ ...old, receiptWitness1: old.ownerWitness1, receiptWitness2: old.tenantWitness1 }))} disabled={!data.ownerWitness1 && !data.tenantWitness1}>Use page 5 witnesses (owner 1 + tenant 1)</button>
    </>;
    return <div className="form-grid">
      {field("Ceiling fans", "ceilingFans", {type:"number"})}
      {field("Tube lights", "tubeLights", {type:"number"})}
      {field("LED bulbs", "ledBulbs", {type:"number"})}
      {field("Air conditioners", "ac", {type:"number"})}
      {field("Fridges", "fridge", {type:"number"})}
      {field("Washing machines", "washingMachine", {type:"number"})}
      {field("Cupboards", "cupboard", {type:"number"})}
      {field("Single / double beds", "beds", {type:"number"})}
    </div>;
  };

  return <div className="app-shell">
    <main className="main-area">
      <header className="topbar"><div><div className="breadcrumb">DOCUMENTS <ChevronRight size={13}/> NEW AGREEMENT</div><h1>Leave & License Agreement</h1><p>Complete the information once to populate your agreement template.</p></div><div className="top-actions">{showInstall && <button className="reset-btn" onClick={installApp}><Smartphone size={15}/> Install app</button>}<span className="local-pill"><i/> {online ? "SAVED ON THIS DEVICE" : "OFFLINE MODE"}</span><button className="reset-btn" onClick={() => setHistoryOpen(true)}><FileText size={15}/> History</button><button className="reset-btn" onClick={newTenant}><Users size={15}/> New tenant</button><button className="reset-btn" onClick={resetAll}><RotateCcw size={15}/> Reset</button></div></header>
      <div className="picker">{sections.map(item => {
        const left = (item.need || []).filter(k => !String(data[k] ?? "").trim()).length;
        return <button key={item.id} className={active === item.id ? "on" : ""} onClick={() => setActive(item.id)}>
          <Art name={item.id} /><span>{item.label}</span>
          {item.need ? <em className={left ? "todo" : "done"}>{left ? `${left} left` : "Done"}</em> : <em>Optional</em>}
        </button>;
      })}</div>
      <section className={`editor-card theme-${active} ${showAll ? "show-all" : ""}`}><div className="editor-head"><div><h2>{current.label}</h2><p>{current.description}</p></div><Art name={active} className="big" /></div>
        <div className="form-body" onKeyDown={nextOnEnter}>
          <button type="button" className="btn more" onClick={() => setShowAll(v => !v)}>{showAll ? "Show fewer boxes" : "Show all boxes"}</button>{renderSection()}
          <div className="step-nav">
            <button type="button" className="secondary-btn" disabled={active === sections[0].id} onClick={() => goStep(-1)}>Back</button>
            <button type="button" className="primary-btn" disabled={active === sections[sections.length - 1].id} onClick={() => goStep(1)}>Next</button>
          </div>
        </div>
        {message && <div className="status-message" role="status">{message}</div>}
        <div className="editor-footer"><span><b>*</b> Required fields. Please review all details before generating.</span><div className="footer-buttons">{canShareWord && <button className="secondary-btn camera-only" onClick={()=>createDocument("share")} disabled={busy}><Share2 size={16}/> Share</button>}<button className="secondary-btn" onClick={()=>createDocument("preview")} disabled={busy}><FileCheck2 size={16}/> Preview</button><button className="secondary-btn" onClick={()=>createDocument("pdf")} disabled={busy}><Printer size={16}/> Download PDF</button><button className="primary-btn" onClick={()=>createDocument("word")} disabled={busy}><Download size={16}/>{busy?"Generating…":"Download Word"}</button></div></div>
      </section>
      <div className="bottom-note"><ShieldCheck size={15}/> No server or cloud database is used. Details and photos are saved on this device. Press Reset to clear the form. Saved History records are deleted from the History screen.</div>
    </main>
    {historyOpen && <HistoryScreen onClose={() => setHistoryOpen(false)} onOpen={r => openRecord(r)} onRenew={r => openRecord(r, true)} onDownload={downloadRecord} />}
    {previewOpen && <div className="preview-overlay"><div className="preview-modal"><div className="preview-toolbar"><div><strong>Agreement Preview</strong><small>Check the document before printing or signing.</small></div><div>{canShareWord && <button className="secondary-btn" onClick={shareWord}><Share2 size={15}/> Share</button>}<button className="secondary-btn" onClick={printPdf}><Printer size={15}/> Download PDF</button><button className="close-btn" onClick={()=>setPreviewOpen(false)}>Close</button></div></div><div className="preview-scroll"><div ref={styleRef}/><div ref={previewRef} className="preview-document"/></div></div></div>}
  </div>;
}
export default App;