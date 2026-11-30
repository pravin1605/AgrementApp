// The preview library draws every Word section as ONE tall block; it does not flow text onto new pages like Word does.
// This splits each text-only section (the agreement body) into real pages of the same size, so the preview and the
// printed PDF break pages exactly where a normal printed agreement would. Sections with tables (cover signature
// lines, receipt, police form) are single, fixed pages and are left untouched.

// Paragraphs that must stay with the paragraph that follows them (same rules as the Word template's "keep with next").
const KEEP_WITH_NEXT = [/^NOW THIS AGREEMENT/, /^13\. In view/, /^\(a\) The LICENSEE/, /^\(b\) The LICENSEE/, /^\(c\) The/];
const KEEP_FROM_HERE_TO_END = /^18\. The LICENSOR/; // clause 18, amenities and the signature block stay together

const px = (value) => parseFloat(value) || 0;
const textOf = (el) => (el.textContent || "").trim();

function keepFlags(children) {
  const startIndex = children.findIndex((el) => KEEP_FROM_HERE_TO_END.test(textOf(el)));
  return children.map((el, i) => {
    if (i === children.length - 1) return false;
    if (startIndex !== -1 && i >= startIndex) return true;
    return KEEP_WITH_NEXT.some((pattern) => pattern.test(textOf(el)));
  });
}

function splitSection(section) {
  const article = section.querySelector(":scope > article");
  const footer = section.querySelector(":scope > footer");
  if (!article) return null;
  const style = getComputedStyle(section);
  const pageHeight = px(style.minHeight);
  const footerReserve = footer ? footer.getBoundingClientRect().height + 27 : 0; // footer height + footer distance
  const bottomReserve = Math.max(px(style.paddingBottom), footerReserve);
  const contentHeight = pageHeight - px(style.paddingTop) - bottomReserve - 2;
  const children = Array.from(article.children);
  const top = article.getBoundingClientRect().top;
  // a block's space-after counts too, otherwise the last block of a page can push the page 1-2 lines too tall
  const overflowing = children.findIndex((el) => el.getBoundingClientRect().bottom + px(getComputedStyle(el).marginBottom) - top > contentHeight);
  if (overflowing <= 0) return null; // fits on one page (or a single block is taller than a page)
  const flags = keepFlags(children);
  let cut = overflowing;
  while (cut > 1 && flags[cut - 1]) cut -= 1;
  if (cut <= 0) cut = overflowing;
  const nextSection = section.cloneNode(false);
  const nextArticle = article.cloneNode(false);
  nextSection.appendChild(nextArticle);
  if (footer) nextSection.appendChild(footer.cloneNode(true));
  children.slice(cut).forEach((el) => nextArticle.appendChild(el));
  section.after(nextSection);
  return nextSection;
}

// The preview ignores the template's minimum row height (400 twips) on the police-form table; apply it so the form
// fills the Legal page like it does in Word.
function applyRowHeights(wrapper) {
  wrapper.querySelectorAll(":scope > section > article table").forEach((table) => {
    const rows = table.querySelectorAll("tr");
    if (rows.length >= 15) rows.forEach((row) => { row.style.height = "27px"; });
  });
}

export function paginatePreview(container) {
  const wrapper = container && container.querySelector(".agreement-preview-wrapper");
  if (!wrapper) return;
  applyRowHeights(wrapper);
  Array.from(wrapper.querySelectorAll(":scope > section")).forEach((first) => {
    if (first.querySelector(":scope > article table")) return; // footer tables (initials) do not count
    let section = first;
    for (let guard = 0; section && guard < 20; guard += 1) section = splitSection(section);
  });
}
