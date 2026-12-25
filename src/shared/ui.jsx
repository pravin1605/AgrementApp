import { useState } from "react";
// Small pieces used by every screen.
export const waLink = (mobile, message = "") => {
  const digits = String(mobile || "").replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? "91" + digits : digits}?text=${encodeURIComponent(message)}`;
};

export function Reach({ mobile, message }) {
  if (!mobile) return null;
  return <><a className="btn" href={`tel:${mobile}`}>Call</a><a className="btn wa" href={waLink(mobile, message)} target="_blank" rel="noreferrer">WhatsApp</a></>;
}

export function Input({ label, value, onChange, options, ...rest }) {
  return <label className="in"><span>{label}</span>
    {options ? <select value={value || ""} onChange={e => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      : <input value={value || ""} onChange={e => onChange(e.target.value)} {...rest} />}
  </label>;
}

// Slide-up form, like a phone app.
export function Sheet({ title, fields, value, onSave, onClose, children }) {
  const [form, setForm] = useState(value);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));
  return <div className="sheet-bg"><form className="sheet" onSubmit={e => { e.preventDefault(); onSave(form); }}>
    <header><h2>{title}</h2><button type="button" className="btn" onClick={onClose}>✕</button></header>
    <div className="grid">
      {children?.(form, set)}
      {fields.map(([key, label, type]) => <Input key={key} label={label} value={form[key]} onChange={set(key)} required={["name","mobile","address"].includes(key) && (key !== "address" || "bhk" in form)}
        {...(Array.isArray(type) ? { options: [["", "Select"], ...type.map(v => [v, v])] } : { type: type || "text" })} />)}
    </div>
    <button className="btn main save">Save</button>
  </form></div>;
}
