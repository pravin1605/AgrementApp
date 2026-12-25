// Photo resize, PDF receipt and sharing. No extra packages.
export async function smallPhoto(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * scale; c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

export async function shareOrDownload(files, text = "") {
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files, text }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  files.forEach(f => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); });
}

function pdfFromJpeg(jpeg, w, h) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let size = 0;
  const add = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n, ...body) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  const draw = "q 595 0 0 420 0 0 cm /I Do Q";
  add("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
  obj(3, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 420]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>");
  obj(4, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`, jpeg, "\nendstream");
  obj(5, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  const start = size;
  add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new File(parts, "receipt.pdf", { type: "application/pdf" });
}

export function receiptPdf(c) {
  const cv = document.createElement("canvas"); cv.width = 1190; cv.height = 840;
  const g = cv.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 1190, 840); g.strokeStyle = "#111"; g.lineWidth = 4; g.strokeRect(30, 30, 1130, 780);
  g.fillStyle = "#111"; g.font = "bold 54px Arial"; g.fillText(`${c.type.toUpperCase()} RECEIPT`, 70, 130);
  g.font = "32px Arial";
  [`Receipt no: ${c.receiptNo}`, `Date: ${c.date || ""}`, `Received from: ${c.party}`, `Property: ${c.property || "-"}`, `Total amount: Rs. ${c.amount}`, `Received: Rs. ${c.paid || 0} (${c.mode || "Cash"})`, `Balance: Rs. ${c.amount - (c.paid || 0)}`]
    .forEach((line, i) => g.fillText(line, 70, 220 + i * 65, 1050));
  g.fillText("Receiver's signature", 800, 760);
  const jpeg = Uint8Array.from(atob(cv.toDataURL("image/jpeg", 0.92).split(",")[1]), ch => ch.charCodeAt(0));
  return pdfFromJpeg(jpeg, 1190, 840);
}
