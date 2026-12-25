import JSZip from "jszip";
import { toAgreementDate, toDMY } from "./dateCalculator";

const text = (value) => String(value ?? "").trim();
const safe = (value) => text(value);
const partyName = (title, name) => `${text(title)} ${text(name)}`.trim();
const formatMoney = (value) => Number(value || 0).toLocaleString("en-IN");


const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

// Photo slots in the Word template. Every [[TOKEN]] is replaced by the uploaded picture, or by a small
// "Affix photo" note when no picture was uploaded. Sizes are in EMU (1 cm = 360000) and keep the 7:9 passport ratio.
const PHOTO_SLOTS = {
  "[[OWNER_PHOTO_SIGN]]": { who: "owner", cx: 1404000, empty: "Affix Owner Photo" },    // page 5 – signature card
  "[[TENANT_PHOTO_SIGN]]": { who: "tenant", cx: 1404000, empty: "Affix Tenant Photo" },
  "[[OWNER_PHOTO_FORM]]": { who: "owner", cx: 1152000, empty: "Affix Owner Photo" },    // page 7 – police form
  "[[TENANT_PHOTO_FORM]]": { who: "tenant", cx: 1152000, empty: "Affix Tenant Photo" }
};
const PHOTO_RATIO = 540 / 420; // same ratio as preparePhoto() in photoUtils.js

function drawingXml(rId, id, cx, cy, name) {
  return `<w:drawing xmlns:w="${W_NS}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${name}"/>`
    + `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>`
    + `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>`
    + `<pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>`
    + `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
    + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`
    + `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`;
}

// Puts the owner / tenant photos into the document (signature page + police form).
async function insertPhotos(zip, parsed, photos = {}) {
  const textNodes = Array.from(parsed.getElementsByTagNameNS(W_NS, "t")).filter((node) => PHOTO_SLOTS[node.textContent.trim()]);
  if (!textNodes.length) return;

  const media = {};
  let rels = await zip.file("word/_rels/document.xml.rels").async("string");
  let types = await zip.file("[Content_Types].xml").async("string");
  for (const who of ["owner", "tenant"]) {
    const photo = photos[who];
    if (!photo || !photo.bytes) continue;
    const ext = photo.type === "png" ? "png" : "jpeg";
    const path = `media/${who}-photo.${ext}`;
    zip.file(`word/${path}`, photo.bytes);
    media[who] = `rIdPhoto_${who}`;
    rels = rels.replace("</Relationships>", `<Relationship Id="${media[who]}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${path}"/></Relationships>`);
    if (!new RegExp(`Extension="${ext}"`, "i").test(types)) {
      types = types.replace("<Default ", `<Default Extension="${ext}" ContentType="image/${ext}"/><Default `);
    }
  }
  zip.file("word/_rels/document.xml.rels", rels);
  zip.file("[Content_Types].xml", types);

  let docPrId = 100;
  for (const node of textNodes) {
    const slot = PHOTO_SLOTS[node.textContent.trim()];
    const run = node.parentNode;
    if (media[slot.who]) {
      const cy = Math.round(slot.cx * PHOTO_RATIO);
      const drawing = new DOMParser().parseFromString(drawingXml(media[slot.who], docPrId++, slot.cx, cy, `${slot.who} photo`), "application/xml").documentElement;
      run.removeChild(node);
      run.appendChild(parsed.importNode(drawing, true));
    } else {
      // no photo uploaded: leave a neat grey hint inside the empty frame
      node.textContent = slot.empty;
      const rPr = parsed.createElementNS(W_NS, "w:rPr");
      for (const [tag, attr, val] of [["w:i"], ["w:color", "w:val", "7A8497"], ["w:sz", "w:val", "18"]]) {
        const el = parsed.createElementNS(W_NS, tag);
        if (attr) el.setAttributeNS(W_NS, attr, val);
        rPr.appendChild(el);
      }
      run.insertBefore(rPr, run.firstChild);
    }
  }
}

function replaceInTextNode(node, data, counters) {
  let value = node.textContent;
  const replacements = {
    "[LICENSOR FULL NAME]": partyName(data.licensorTitle, data.licensorName),
    "[LICENSEE FULL NAME]": partyName(data.licenseeTitle, data.licenseeName),
    "[MRS./MR. LICENSOR FULL NAME]": partyName(data.licensorTitle, data.licensorName),
    "[MR./MRS. LICENSEE FULL NAME]": partyName(data.licenseeTitle, data.licenseeName),
    "[LICENSOR FULL RESIDENTIAL ADDRESS WITH PIN CODE]": data.licensorAddress,
    "[LICENSEE PERMANENT ADDRESS WITH PIN CODE]": data.previousAddress || data.licenseeAddress,
    "[CBD-Belapur, Navi Mumbai]": data.agreementPlace,
    "[FLAT NO., FLOOR, BUILDING NAME, PLOT NO., SECTOR, LOCALITY, NAVI MUMBAI - PIN CODE]": data.propertyAddress,
    "[FLAT NO., FLOOR, BUILDING NAME, COMPLETE ADDRESS]": data.propertyAddress,
    "[Mumbai / Navi Mumbai]": data.jurisdiction,
    "[01/12/2026]": toDMY(data.startDate),
    "[31/10/2027]": toDMY(data.endDate),
    "[15,000]": formatMoney(data.rent),
    "[Fifteen Thousand]": data.rentWords,
    "[10th]": data.rentDue,
    "[30,000]": formatMoney(data.deposit),
    "[Thirty Thousand]": data.depositWords,
    "[10]": data.renewalIncrease,
    "[मालकाचे संपूर्ण नाव, वय, पत्ता व मोबाईल नं.]": `${partyName(data.licensorTitle, data.licensorName)}, AGE ${safe(data.licensorAge)}, ${safe(data.licensorAddress)}, MOBILE: ${safe(data.licensorMobile)}`,
    "[भाडेकरूचे संपूर्ण नाव, वय व पत्ता]": `${partyName(data.licenseeTitle, data.licenseeName)}, AGE ${safe(data.licenseeAge)}, ${safe(data.previousAddress || data.licenseeAddress)}`,
    "[मोबाईल क्रमांक]": data.licenseeMobile,
    "[EMAIL ID]": data.licenseeEmail,
    "[PASSPORT NO. / N.A.]": data.passportNumber || "N.A.",
    "[PAN CARD NO.]": data.panNumber,
    "[AADHAAR CARD NO.]": data.aadhaarNumber,
    "[भाड्याने दिलेल्या फ्लॅटचा पूर्ण पत्ता व पिनकोड]": data.propertyAddress,
    "[भाडेकरूचा मागील पत्ता]": data.previousAddress,
    "[भाडेकरूचा मूळ गावचा पत्ता]": data.permanentAddress,
    "[CORPORATE / SERVICE / BUSINESS]": data.natureOfWork,
    "[कंपनीचे / ऑफिसचे नाव, पत्ता व मोबाईल नं.]": data.officeDetails,
    "[एजंटचे / इस्टेट कन्सल्टंटचे नाव, ऑफिस पत्ता व मोबाईल नं.]": data.agentDetails
  };
  for (const [key, replacement] of Object.entries(replacements)) {
    if (value.includes(key)) value = value.split(key).join(safe(replacement));
  }

  // The three [____] tokens are, in document order: property area, optional renewal alternative, receipt area.
  if (value.includes("[____]")) {
    value = value.replace(/\[____\]/g, () => {
      counters.blankFour += 1;
      if (counters.blankFour === 2) return safe(data.renewalAlternative);
      return safe(data.propertyArea);
    });
  }

  // Eight amenity counts occur together in clause 18; the three remaining [__] values are police-form family counts.
  if (value.includes("CEILING FANS:")) {
    const amenities = [data.ceilingFans, data.tubeLights, data.ledBulbs, data.ac, data.fridge, data.washingMachine, data.cupboard, data.beds];
    let index = 0;
    value = value.replace(/\[__\]/g, () => safe(amenities[index++]));
  } else if (value.includes("[__]")) {
    value = value.replace(/\[__\]/g, () => {
      const list = [data.familyMale, data.familyFemale, data.familyChildren];
      return safe(list[counters.family++]);
    });
  }

  // Apply the selected area unit/type to both property descriptions.
  if (value.includes("Sq.ft./mtr.")) value = value.split("Sq.ft./mtr.").join(safe(data.areaUnit || "Sq.ft."));
  if (value.includes("Built-up/ Carpet")) value = value.split("Built-up/ Carpet").join(safe(data.areaType || "Carpet"));
  if (value.includes("Built-up/Carpet")) value = value.split("Built-up/Carpet").join(safe(data.areaType || "Carpet"));

  // Fill the police-station and police-chowki dotted lines in the original Marathi form.
  if (value.includes("पोलीस ठाणे") && value.includes("पोलीस चौकी")) {
    let dot = 0;
    const entries = [data.policeStation, data.policeChowki];
    value = value.replace(/\.{8,}/g, (marks) => safe(entries[dot++]) || marks);
  }

  // If no alternative renewal percentage is entered, remove the unused alternative option rather than leaving an empty bracket.
  if (!text(data.renewalAlternative)) value = value.replace(/\s+OR\s+%/g, "");

  // Update the period text while leaving the rest of the original clause untouched.
  if (value.includes("11 Months")) value = value.split("11 Months").join(`${data.duration} Months`);
  if (value.includes("(11 months)")) value = value.split("(11 months)").join(`(${data.duration} months)`);

  // Agreement date on page 2 is split into two separately bold placeholders.
  const agreementDate = toAgreementDate(data.agreementDate);
  if (agreementDate) {
    value = value.split("[15TH]").join(agreementDate.day);
    value = value.split("[NOVEMBER, 2026]").join(agreementDate.monthYear);
  }

  // References field contains two placeholders in one Word run.
  if (value.includes("[नाव व मोबाईल नं.]")) {
    // Counter lives on `counters` (not per text node) so reference 1 and 2 stay distinct even when the placeholders sit in separate Word runs.
    value = value.replace(/\[नाव व मोबाईल नं\.\]/g, () => safe(data[`reference${++counters.reference}`]));
  }

  // Police form agreement period and maturity date.
  value = value.replace(/From \[01\/12\/2026\] To \[31\/10\/2027\]; \(11 months\)/g,
    `From ${toDMY(data.startDate)} To ${toDMY(data.endDate)}; (${data.duration} months)`);
  node.textContent = value;
}

// photos = { owner, tenant } – each the object returned by preparePhoto() (or null / missing for no photo)
// Every filled-in detail goes into the document in CAPITAL letters (email stays as typed).
const toCapitals = (data) => Object.fromEntries(Object.entries(data).map(([key, value]) =>
  [key, typeof value === "string" && key !== "licenseeEmail" ? value.toUpperCase() : value]));

// The "1. ____" / "2. ____" lines, in document order: page 5 owner, page 5 tenant, page 6 receipt.
const WITNESS_KEYS = ["ownerWitness1", "ownerWitness2", "tenantWitness1", "tenantWitness2", "receiptWitness1", "receiptWitness2"];

function fillWitnessLines(parsed, data) {
  const lines = Array.from(parsed.getElementsByTagNameNS(W_NS, "t")).filter((node) => /^\s*[12]\.\s*_{10,}\s*$/.test(node.textContent));
  lines.forEach((node, index) => {
    const name = text(data[WITNESS_KEYS[index]]);
    if (!name) return; // blank in the form: keep the empty line for handwriting
    node.textContent = `${(index % 2) + 1}. ${name}  ____________`;
    node.setAttribute("xml:space", "preserve");
    const run = node.parentNode;
    let rPr = run.getElementsByTagNameNS(W_NS, "rPr")[0];
    if (!rPr) rPr = run.insertBefore(parsed.createElementNS(W_NS, "w:rPr"), run.firstChild);
    if (!rPr.getElementsByTagNameNS(W_NS, "b").length) {
      const after = Array.from(rPr.childNodes).find((child) => !["rStyle", "rFonts"].includes(child.localName));
      rPr.insertBefore(parsed.createElementNS(W_NS, "w:b"), after || null);
    }
  });
}

export async function generateAgreement(formData, photos = {}) {
  const data = toCapitals(formData);
  const response = await fetch(`${import.meta.env?.BASE_URL ?? "/"}templates/leave-license-template.docx`);
  if (!response.ok) throw new Error("Template not found in public/templates.");
  const bytes = await response.arrayBuffer();
  // A real .docx always starts with "PK". A missing file can come back as the app's HTML page instead.
  const [first, second] = new Uint8Array(bytes);
  if (first !== 0x50 || second !== 0x4b) throw new Error("Word template is missing or damaged. Put leave-license-template.docx inside public/templates, then restart with npm run dev.");
  const zip = await JSZip.loadAsync(bytes);
  const documentFile = zip.file("word/document.xml");
  if (!documentFile) throw new Error("The supplied file is not a valid DOCX document.");
  const xml = await documentFile.async("string");
  const parsed = new DOMParser().parseFromString(xml, "application/xml");
  if (parsed.querySelector("parsererror")) throw new Error("Could not read the Word document XML.");
  const counters = { blankFour: 0, family: 0, reference: 0 };
  const nodes = parsed.getElementsByTagNameNS("http://schemas.openxmlformats.org/wordprocessingml/2006/main", "t");
  for (let i = 0; i < nodes.length; i++) replaceInTextNode(nodes[i], data, counters);
  fillWitnessLines(parsed, data);
  await insertPhotos(zip, parsed, photos);
  // keep leading / trailing spaces (e.g. an empty "1) " reference line) when Word opens the file
  Array.from(parsed.getElementsByTagNameNS(W_NS, "t")).forEach((node) => {
    if (node.textContent !== node.textContent.trim()) node.setAttribute("xml:space", "preserve");
  });
  const serializer = new XMLSerializer();
  zip.file("word/document.xml", serializer.serializeToString(parsed));
  const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
  return blob;
}

export function downloadAgreement(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(name || "Leave-License-Agreement").replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g, "-")}.docx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}