import { useState } from "react";
// Screen lock only: it hides the app but does not encrypt the saved data.
const KEY = "rentdesk-pin";
const hash = async (pin) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin)))).join(",");

export async function changePin() {
  const pin = window.prompt("New 4 to 6 digit PIN (leave empty to remove the lock). Export a backup first: a forgotten PIN cannot be recovered.");
  if (pin === null) return;
  if (!pin) localStorage.removeItem(KEY);
  else if (/^\d{4,6}$/.test(pin)) localStorage.setItem(KEY, await hash(pin));
  else window.alert("Use 4 to 6 digits.");
}

export default function Lock({ children }) {
  const [open, setOpen] = useState(() => !localStorage.getItem(KEY));
  const [wrong, setWrong] = useState(false);
  const check = async (e) => {
    e.preventDefault();
    if (await hash(e.target.pin.value) === localStorage.getItem(KEY)) setOpen(true); else setWrong(true);
  };
  if (open) return children;
  return <form className="lock card" onSubmit={check}><h2>Enter PIN</h2><input className="search" name="pin" type="password" inputMode="numeric" autoFocus />{wrong && <p className="muted">Wrong PIN</p>}<button className="btn main">Unlock</button></form>;
}
