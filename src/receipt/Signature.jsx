// Draw, upload or type a signature. It is remembered on this device.
import { useRef, useState } from "react";

export default function Signature({ onChange }) {
  const canvas = useRef(null), drawing = useRef(false), inked = useRef(false);
  const [typed, setTyped] = useState("");
  const point = (e) => { const r = canvas.current.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.current.width / r.width, (e.clientY - r.top) * canvas.current.height / r.height]; };
  const pen = () => { const g = canvas.current.getContext("2d"); g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = g.fillStyle = "#0a1a6e"; return g; };
  const clear = () => { pen().clearRect(0, 0, 700, 220); inked.current = false; };
  const upload = (file) => {
    if (!file) return;
    createImageBitmap(file).then(img => {
      const c = canvas.current, g = pen(), s = Math.min(c.width / img.width, c.height / img.height);
      clear(); g.drawImage(img, 0, 0, img.width * s, img.height * s);
      const data = g.getImageData(0, 0, c.width, c.height), d = data.data;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 540) d[i + 3] = 0; // remove white paper
      g.putImageData(data, 0, 0); inked.current = true;
    });
  };
  const type = (value) => { setTyped(value); clear(); const g = pen(); g.font = "italic 80px 'Dancing Script', cursive"; g.fillText(value, 20, 140, 660); inked.current = !!value; };

  return <div className="card rc-sign"><h3>Signature</h3>
    <canvas ref={canvas} width="700" height="220"
      onPointerDown={e => { drawing.current = inked.current = true; e.target.setPointerCapture(e.pointerId); const g = pen(); g.beginPath(); g.moveTo(...point(e)); }}
      onPointerMove={e => { if (!drawing.current) return; const g = pen(); g.lineTo(...point(e)); g.stroke(); }}
      onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} />
    <input className="search" placeholder="…or type your name" value={typed} onChange={e => type(e.target.value)} />
    <div className="row"><label className="btn">Upload photo<input type="file" accept="image/*" hidden onChange={e => upload(e.target.files[0])} /></label>
      <button className="btn" onClick={() => { clear(); setTyped(""); }}>Clear</button>
      <button className="btn main" onClick={() => inked.current ? onChange(canvas.current.toDataURL()) : window.alert("Please sign first.")}>Apply</button>
      <button className="btn danger" onClick={() => onChange("")}>Remove</button></div>
  </div>;
}
