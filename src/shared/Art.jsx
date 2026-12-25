// Simple drawings for each agreement step (made in code, so they work offline).
const person = (x, shirt) => <g><circle cx={x} cy="34" r="14" fill="#ffcf9f"/><path d={`M${x - 14} 32q2-18 14-17t14 17q-14-9-28 0`} fill="#3b2f2a"/><rect x={x - 19} y="50" width="38" height="34" rx="14" fill={shirt}/></g>;
const art = {
  owner: <>{person(36, "#2563eb")}<circle cx="72" cy="42" r="10" fill="none" stroke="#f59e0b" strokeWidth="6"/><path d="M72 52v26m0-8h9m-9 8h9" stroke="#f59e0b" strokeWidth="6" fill="none"/></>,
  tenant: <>{person(36, "#ea580c")}<rect x="60" y="52" width="30" height="30" rx="5" fill="#0f766e"/><path d="M68 52v-8h14v8" stroke="#0f766e" strokeWidth="4" fill="none"/><path d="M67 58v18m16-18v18" stroke="#fff" strokeWidth="3"/></>,
  property: <><path d="M12 46L50 16l38 30z" fill="#ff6b4a"/><rect x="22" y="44" width="56" height="42" fill="#ffe7a8"/><rect x="42" y="60" width="16" height="26" fill="#0b4f4a"/><path d="M28 54h10v10H28zm34 0h10v10H62z" fill="#38bdf8"/></>,
  financial: <><rect x="10" y="28" width="68" height="42" rx="8" fill="#16a34a"/><circle cx="44" cy="49" r="13" fill="#dcfce7"/><text x="44" y="55" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#166534">₹</text><circle cx="74" cy="68" r="15" fill="#f59e0b"/><circle cx="74" cy="68" r="9" fill="#fde68a"/></>,
  police: <><path d="M50 12l32 12v24c0 22-16 34-32 40-16-6-32-18-32-40V24z" fill="#1e3a8a"/><path d="M36 48l10 10 20-20" stroke="#fde047" strokeWidth="8" fill="none"/></>,
  amenities: <><rect x="12" y="50" width="76" height="24" rx="6" fill="#7c3aed"/><rect x="18" y="38" width="28" height="16" rx="6" fill="#ddd6fe"/><path d="M14 74v12m72-12v12M12 34v40" stroke="#4c1d95" strokeWidth="6"/><circle cx="72" cy="24" r="11" fill="#fde047"/></>,
  witnesses: <>{person(32, "#0f766e")}{person(70, "#db2777")}</>
};
export default function Art({ name, className = "" }) {
  return <svg className={`art ${className}`} viewBox="0 0 100 96" aria-hidden="true">{art[name]}</svg>;
}
