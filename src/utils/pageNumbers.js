// The preview library (docx-preview) does not calculate Word page-number fields: every header would keep the
// stored sample number ("Page 2"). Word and LibreOffice calculate PAGE themselves, so this only fixes the on-screen
// preview and the "Download PDF" print, which is produced from that preview.
// Pages without a header (cover page, police form) are left alone, so they never get a number.
export function numberPreviewPages(container) {
  if (!container) return;
  container.querySelectorAll("section.agreement-preview").forEach((section, index) => {
    const header = section.querySelector(":scope > header");
    if (!header) return;
    const walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (/^\s*\d+\s*$/.test(node.nodeValue)) node.nodeValue = String(index + 1);
    }
  });
}

// On a phone the pages (8.5 in wide) are wider than the screen. Shrink the whole preview to fit the width
// instead of making the user scroll sideways. Printing / PDF ignores this (see @media print in global.css).
export function fitPreviewToWidth(container) {
  const wrapper = container?.querySelector(".agreement-preview-wrapper");
  const scroller = container?.closest(".preview-scroll");
  if (!wrapper || !scroller) return;
  wrapper.style.zoom = "";
  const pages = Array.from(wrapper.querySelectorAll("section.agreement-preview"), (page) => page.offsetWidth);
  const pageWidth = pages.length ? Math.max(...pages) : 0;
  const box = getComputedStyle(scroller);
  const available = scroller.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
  if (pageWidth > 0 && available > 0 && available < pageWidth) wrapper.style.zoom = String(available / pageWidth);
}
