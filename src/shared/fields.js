// Edit this file to add or remove form fields. [key, label, type or choices]
const person = [["title","Title",["MR.","MRS.","MS."]],["name","Full name"],["mobile","Mobile","tel"],["altMobile","Alternate mobile","tel"],["age","Age","number"],["email","Email","email"],["aadhaar","Aadhaar number"],["pan","PAN number"]];
export const contactFields = {
  owner: [...person, ["address","Residential address"],["upi","UPI ID (for rent)"],["notes","Notes"]],
  tenant: [...person, ["address","Previous address"],["permanentAddress","Permanent address"],["work","Nature of work",["SERVICE","BUSINESS","CORPORATE","STUDENT","OTHER"]],["office","Office / company details"],["notes","Notes"]],
  client: [["name","Full name"],["mobile","Mobile","tel"],["budget","Budget ₹","number"],["need","Looking for",["1 RK","1 BHK","2 BHK","3 BHK","Shop","Office"]],["area","Preferred area"],["followUp","Follow-up date","date"],["notes","Notes"]]
};
export const propertyFields = [["flatNo","Flat / shop no."],["building","Building name"],["floor","Floor"],["address","Sector, locality, city, PIN"],["bhk","Type",["1 RK","1 BHK","2 BHK","3 BHK","Shop","Office"]],["furnishing","Furnishing",["Unfurnished","Semi-furnished","Fully furnished"]],["area","Area (sq.ft.)","number"],["rent","Monthly rent ₹","number"],["deposit","Deposit ₹","number"],["maintenance","Maintenance ₹","number"],["availableFrom","Available from","date"],["policeStation","Police station"],["ceilingFans","Ceiling fans","number"],["tubeLights","Tube lights","number"],["ledBulbs","LED bulbs","number"],["ac","ACs","number"],["cupboard","Cupboards","number"],["beds","Beds","number"],["notes","Notes"]];
export const fullAddress = (p) => [p.flatNo, p.floor && `${p.floor} FLOOR`, p.building, p.address].filter(Boolean).join(", ").toUpperCase();
