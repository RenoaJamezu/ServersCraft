/**
 * Run in browser console (or via DevTools Runtime.evaluate) on any ServersCraft route.
 * Pass criteria from typography polish plan.
 */
export function runTypographyAudit() {
  const fontOf = (el) =>
    el ? getComputedStyle(el).fontFamily.split(",")[0].trim() : null;

  const body = document.body;
  const sampleButton = document.querySelector("button");
  const sampleInput = document.querySelector("input:not([type=hidden])");
  const sampleSelect = document.querySelector("select");
  const sampleTextarea = document.querySelector("textarea");

  const fonts = {
    body: fontOf(body),
    button: fontOf(sampleButton),
    input: fontOf(sampleInput),
    select: fontOf(sampleSelect),
    textarea: fontOf(sampleTextarea),
  };

  let below12 = 0;
  for (const el of document.querySelectorAll("*")) {
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs > 0 && fs < 12) below12++;
  }

  const controlHeights = { buttons: [], inputs: [], selects: [] };
  for (const btn of document.querySelectorAll("button")) {
    if (btn.offsetParent === null && btn.getClientRects().length === 0) continue;
    controlHeights.buttons.push(Math.round(btn.getBoundingClientRect().height));
  }
  for (const inp of document.querySelectorAll("input:not([type=hidden])")) {
    if (inp.offsetParent === null && inp.getClientRects().length === 0) continue;
    controlHeights.inputs.push(Math.round(inp.getBoundingClientRect().height));
  }
  for (const sel of document.querySelectorAll("select")) {
    if (sel.offsetParent === null && sel.getClientRects().length === 0) continue;
    controlHeights.selects.push(Math.round(sel.getBoundingClientRect().height));
  }

  const doc = document.documentElement;
  const horizontalOverflow = doc.scrollWidth > doc.clientWidth + 1;

  const interLatinExtLoaded =
    typeof document.fonts !== "undefined" &&
    [...document.fonts].some((f) => /Inter/i.test(f.family));

  return {
    theme: doc.dataset.theme,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    fonts,
    elementsBelow12pxFontSize: below12,
    controlHeights,
    horizontalOverflow,
    interFacesLoaded: interLatinExtLoaded,
    scrollWidth: doc.scrollWidth,
    clientWidth: doc.clientWidth,
  };
}

if (typeof window !== "undefined") {
  window.runTypographyAudit = runTypographyAudit;
}