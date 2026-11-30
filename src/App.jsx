import { useEffect, useMemo, useRef, useState } from "react";
import { renderAsync } from "docx-preview";
import { FileText, Users, House, Wallet, Download, Printer, FileCheck2, ShieldCheck, ChevronRight, RotateCcw, Camera, Trash2, Smartphone, Share2 } from "lucide-react";
import { generateAgreement, downloadAgreement } from "./utils/documentGenerator";
import { numberToIndianWords } from "./utils/numberToWords";
import { preparePhoto } from "./utils/photoUtils";
import { numberPreviewPages, fitPreviewToWidth } from "./utils/pageNumbers";
import { loadDraft, saveDraft, clearDraft } from "./utils/draftStorage";
import { fieldWarning } from "./utils/validators";
import { endDateFor } from "./utils/dateCalculator";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const initialData = {
  agreementPlace: "CBD-Belapur, Navi Mumbai", agreementDate: "2026-11-15", jurisdiction: "Navi Mumbai",
  licensorTitle: "MR.", licensorName: "", licensorAge: "", licensorAddress: "", licensorMobile: "",
  licenseeTitle: "MR.", licenseeName: "", licenseeAge: "", licenseeAddress: "", licenseeMobile: "", licenseeEmail: "",
  passportNumber: "N.A.", panNumber: "", aadhaarNumber: "", previousAddress: "", permanentAddress: "",
  propertyAddress: "", propertyArea: "", areaUnit: "Sq.ft.", areaType: "Carpet", startDate: "2026-12-01", endDate: "2027-10-31", duration: "11",
  rent: "15000", rentWords: "Fifteen Thousand", rentDue: "10th", deposit: "30000", depositWords: "Thirty Thousand",
  renewalIncrease: "10", renewalAlternative: "", ceilingFans: "2", tubeLights: "2", ledBulbs: "2", ac: "0", fridge: "0", washingMachine: "0", cupboard: "1", beds: "1",
  policeStation: "", policeChowki: "", familyMale: "1", familyFemale: "1", familyChildren: "0", natureOfWork: "SERVICE", officeDetails: "",
  reference1: "", reference2: "", agentDetails: ""
};

const sections = [
  { id: "parties", label: "Parties", icon: Users, description: "Owner and tenant identity information" },
  { id: "property", label: "Property", icon: House, description: "Rental premises and agreement location" },
  { id: "financial", label: "Agreement & Rent", icon: Wallet, description: "Agreement dates, rent and deposit" },
  { id: "police", label: "Police Form", icon: ShieldCheck, description: "Tenant verification information" },
  { id: "amenities", label: "Amenities", icon: FileCheck2, description: "Fixtures and fittings supplied" }
];

function App() {
  // Restore the saved draft (if any) so a refresh does not lose the typed details.
  const [draft] = useState(() => loadDraft());
  const [data, setData] = useState(() => ({ ...initialData, ...(draft?.data || {}) }));
  const [active, setActive] = useState(() => (sections.some(x => x.id === draft?.active) ? draft.active : "parties"));
  const [savedAt, setSavedAt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [previewBlob, setPreviewBlob] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  // Owner / tenant passport photos (used on the signature page and in the police form)
  const [photos, setPhotos] = useState(() => ({ owner: draft?.photos?.owner || null, tenant: draft?.photos?.tenant || null }));
  const [installEvent, setInstallEvent] = useState(null); // "Install app" prompt (Chrome / Edge / Android)
  const previewRef = useRef(null);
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

  // Auto-save a moment after every change.
  useEffect(() => {
    const timer = setTimeout(() => setSavedAt(saveDraft({ data, active, photos }) ? new Date() : null), 500);
    return () => clearTimeout(timer);
  }, [data, active, photos]);

  const update = (name, value) => {
    setData(old => {
      const next = { ...old, [name]: value };
      if (name === "startDate" || name === "duration") {
        const end = endDateFor(name === "startDate" ? value : old.startDate, name === "duration" ? value : old.duration);
        if (end) next.endDate = end;
      }
      if (name === "rent") next.rentWords = numberToIndianWords(value);
      if (name === "deposit") next.depositWords = numberToIndianWords(value);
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
  const resetAll = () => {
    if (!window.confirm("Clear all details, photos and the saved draft on this device?")) return;
    clearDraft(); setData(initialData); Object.values(photos).forEach(p => p?.url && URL.revokeObjectURL(p.url)); setPhotos({ owner: null, tenant: null }); setActive("parties"); setMessage("Form cleared."); };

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
          {photos[who] && <button type="button" className="secondary-btn" onClick={() => removePhoto(who)}><Trash2 size={14} /> Remove</button>}
        </div>
      </div>
    </div>
  );

  const field = (label, name, options = {}) => (
    <label className={`field ${options.wide ? "wide" : ""}`} key={name}>
      <span>{label}{options.required && <b className="required">*</b>}</span>
      {options.textarea ? <textarea rows={3} value={data[name] ?? ""} placeholder={options.placeholder || "Enter " + label.toLowerCase()} onChange={e => update(name, e.target.value)} /> :
      options.select ? <select value={data[name] ?? ""} onChange={e => update(name, e.target.value)}>{options.select.map(x => <option key={x} value={x}>{x}</option>)}</select> :
      <input type={options.type || "text"} min={options.type === "number" ? "0" : undefined} value={data[name] ?? ""} placeholder={options.placeholder || "Enter " + label.toLowerCase()} onChange={e => update(name, e.target.value)} />}
      {options.hint && <small>{options.hint}</small>}
      {fieldWarning(name, data[name]) && <small className="field-warning">{fieldWarning(name, data[name])}</small>}
    </label>
  );

  const current = sections.find(s => s.id === active);
  const filled = useMemo(() => [data.licensorName, data.licenseeName, data.propertyAddress].filter(Boolean).length, [data]);

  // mode: "word" = download .docx, "preview" = open preview, "pdf" = open preview and print/save as PDF
  const createDocument = async (mode = "word") => {
    if (!data.licensorName.trim() || !data.licenseeName.trim() || !data.propertyAddress.trim()) {
      setMessage("Please complete the owner name, tenant name and complete property address first.");
      setActive(!data.licensorName ? "parties" : !data.licenseeName ? "parties" : "property");
      return;
    }
    try {
      setBusy(true); setMessage("");
      const blob = await generateAgreement(data, photos);
      setPreviewBlob(blob);
      if (mode === "pdf") { autoPrintRef.current = true; setPreviewOpen(true); }
      else if (mode === "preview") setPreviewOpen(true);
      else downloadAgreement(blob, `Leave-License-${data.licenseeName}`);
      setMessage(mode === "pdf" ? "In the print window choose “Save as PDF”, keep Margins = None and Scale = 100%. Page 1 is A4 and the other pages are Legal." : mode === "preview" ? "Document preview is ready. Use Download PDF to save it as a PDF." : "Word agreement downloaded. Open it in Microsoft Word and verify all pages before signing.");
    } catch (error) {
      console.error(error); setMessage(`Generation failed: ${error.message}`);
    } finally { setBusy(false); }
  };

  const renderSection = () => {
    if (active === "parties") return <>
      <div className="subheading"><h3>Licensor / Owner</h3><p>Information about the property owner.</p></div>
      <div className="form-grid">
        {field("Title", "licensorTitle", {select:["MR.","MRS.","MS."]})}
        {field("Owner full name", "licensorName", {required:true})}
        {field("Age", "licensorAge", {type:"number"})}
        {field("Mobile number", "licensorMobile", {type:"tel"})}
        {field("Full residential address with PIN code", "licensorAddress", {textarea:true,wide:true})}
        {photoField("owner", "Owner photo")}
      </div>
      <div className="subheading second"><h3>Licensee / Tenant</h3><p>Information used in the agreement and police form.</p></div>
      <div className="form-grid">
        {field("Title", "licenseeTitle", {select:["MR.","MRS.","MS."]})}
        {field("Tenant full name", "licenseeName", {required:true})}
        {field("Age", "licenseeAge", {type:"number"})}
        {field("Mobile number", "licenseeMobile", {type:"tel"})}
        {field("Email address", "licenseeEmail", {type:"email"})}
        {field("Tenant address with PIN code (printed on page 2, “residing at”)", "licenseeAddress", {textarea:true,wide:true,hint:"If left blank, the Previous residential address below is used."})}
        {field("Passport number", "passportNumber")}
        {field("PAN card number", "panNumber")}
        {field("Aadhaar number", "aadhaarNumber")}
        {field("Permanent address", "permanentAddress", {textarea:true,wide:true})}
        {field("Previous residential address", "previousAddress", {textarea:true,wide:true})}
        {photoField("tenant", "Tenant photo")}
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
      {field("License end date", "endDate", {type:"date"})}
      {field("Duration (months)", "duration", {type:"number"})}
      {field("Monthly rent (₹)", "rent", {type:"number"})}
      {field("Monthly rent in words", "rentWords", {hint:"Automatically calculated; you can edit it."})}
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
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><FileText size={21}/></div><div><strong>LeaveLicense</strong><small>Agreement Manager</small></div></div>
      <div className="nav-caption">WORKSPACE</div>
      <div className="side-active"><FileText size={17}/> New Agreement</div>
      <div className="side-caption">CREATE DOCUMENT</div>
      <div className="step-list">{sections.map((item,index)=>{const Icon=item.icon;return <button key={item.id} className={`step ${active===item.id?"selected":""}`} onClick={()=>setActive(item.id)}><span className="step-icon"><Icon size={17}/></span><span>{item.label}</span><small>{String(index+1).padStart(2,"0")}</small></button>;})}</div>
      <div className="sidebar-foot"><ShieldCheck size={16}/><span>Runs locally in your browser</span></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><div className="breadcrumb">DOCUMENTS <ChevronRight size={13}/> NEW AGREEMENT</div><h1>Leave & License Agreement</h1><p>Complete the information once to populate your agreement template.</p></div><div className="top-actions">{showInstall && <button className="reset-btn" onClick={installApp}><Smartphone size={15}/> Install app</button>}<span className="local-pill"><i/> {savedAt ? `SAVED ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "AUTO-SAVE ON"}</span><button className="reset-btn" onClick={resetAll}><RotateCcw size={15}/> Reset</button></div></header>
      <section className="summary-strip"><div className="summary-icon"><FileCheck2 size={22}/></div><div className="summary-copy"><strong>Original agreement template</strong><span>7-page document · A4 cover · Legal pages · photo signature page · receipt · Marathi police form</span></div><div className="completion"><strong>{filled}/3</strong><span>Required details</span></div></section>
      <section className="editor-card"><div className="editor-head"><div><span className="eyebrow">SECTION {String(sections.findIndex(s=>s.id===active)+1).padStart(2,"0")} / 05</span><h2>{current.label}</h2><p>{current.description}</p></div><div className="step-count">{String(sections.findIndex(s=>s.id===active)+1).padStart(2,"0")} <span>/ 05</span></div></div>
        <div className="form-body">{renderSection()}</div>
        {message && <div className="status-message" role="status">{message}</div>}
        <div className="editor-footer"><span><b>*</b> Required fields. Please review all details before generating.</span><div className="footer-buttons"><button className="secondary-btn" onClick={()=>createDocument("preview")} disabled={busy}><FileCheck2 size={16}/> Preview</button><button className="secondary-btn" onClick={()=>createDocument("pdf")} disabled={busy}><Printer size={16}/> Download PDF</button><button className="primary-btn" onClick={()=>createDocument("word")} disabled={busy}><Download size={16}/>{busy?"Generating…":"Download Word"}</button></div></div>
      </section>
      <div className="bottom-note"><ShieldCheck size={15}/> No server or cloud database is used. Your details and photos are saved automatically on this device only, so a refresh will not lose them. Use Reset to clear them (important on a shared phone or computer).</div>
    </main>
    {previewOpen && <div className="preview-overlay"><div className="preview-modal"><div className="preview-toolbar"><div><strong>Agreement Preview</strong><small>Check the document before printing or signing.</small></div><div>{canShareWord && <button className="secondary-btn" onClick={shareWord}><Share2 size={15}/> Share</button>}<button className="secondary-btn" onClick={printPdf}><Printer size={15}/> Download PDF</button><button className="close-btn" onClick={()=>setPreviewOpen(false)}>Close</button></div></div><div className="preview-scroll"><div ref={styleRef}/><div ref={previewRef} className="preview-document"/></div></div></div>}
  </div>;
}
export default App;