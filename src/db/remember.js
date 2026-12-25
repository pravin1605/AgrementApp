// After a download: saves owner, tenant and property automatically, so nothing is typed twice.
import { getAll, save } from "./store";
import { fullAddress } from "../shared/fields";

const same = (a, b) => String(a || "").trim().toUpperCase() === String(b || "").trim().toUpperCase();

export async function remember(d) {
  const people = await getAll("contacts");
  const person = async (role, values) => {
    const old = people.find(p => p.role === role && (values.mobile && p.mobile ? p.mobile === values.mobile && same(p.name, values.name) : same(p.name, values.name))) || {};
    const item = { ...old, ...Object.fromEntries(Object.entries(values).filter(([, v]) => v)), role, id: old.id || crypto.randomUUID() };
    await save("contacts", item); return item;
  };
  const owner = await person("owner", { title: d.licensorTitle, name: d.licensorName, mobile: d.licensorMobile, age: d.licensorAge, address: d.licensorAddress });
  await person("tenant", { title: d.licenseeTitle, name: d.licenseeName, mobile: d.licenseeMobile, age: d.licenseeAge, email: d.licenseeEmail, aadhaar: d.aadhaarNumber, pan: d.panNumber, address: d.previousAddress, permanentAddress: d.permanentAddress, office: d.officeDetails });
  const old = (await getAll("properties")).find(p => same(fullAddress(p), d.propertyAddress) || same(p.address, d.propertyAddress));
  await save("properties", { ...(old || { address: d.propertyAddress, bhk: "1 BHK", area: d.propertyArea }), ownerId: owner.id, rent: d.rent, deposit: d.deposit, status: "Rented" });
}
