import React from "react";
import ReactDOM from "react-dom/client";
import Root from "./Root.jsx";
import Lock from "./shared/Lock.jsx";

// Ask the browser not to clear saved data when space is low.
navigator.storage?.persist?.();
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><Lock><Root /></Lock></React.StrictMode>
);

// Offline support + "Install app". Only in the built app (npm run build), not in npm run dev.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => console.warn("Service worker not registered:", error));
  });
}
