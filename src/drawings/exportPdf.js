const PAGE_CSS = `
  @page { size: A3 landscape; margin: 0; }
  html, body { margin: 0; background: #fff; height: auto !important; overflow: visible !important; }
  .page { width: 420mm; height: 297mm; page-break-after: always; break-after: page; overflow: hidden; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  svg { display: block; width: 420mm; height: 297mm; }
`;

export function buildPrintHtml(title, svgNodes) {
  const pages = svgNodes
    .map((node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[data-marker]').forEach((marker) => marker.remove());
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      return `<div class="page">${copy.outerHTML}</div>`;
    })
    .join('');
  const appStyles = [...document.head.querySelectorAll('link[rel="stylesheet"], style')].map((node) => node.outerHTML).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${document.baseURI}"><title>${title}</title>${appStyles}<style>${PAGE_CSS}</style></head><body>${pages}</body></html>`;
}

// Prints every sheet on its own A3 landscape page through a hidden frame; "Save as PDF" in the print dialog gives the file.
export function exportPdf(title, svgNodes) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
  frame.srcdoc = buildPrintHtml(title, svgNodes);
  frame.addEventListener('load', () => {
    const win = frame.contentWindow;
    win.addEventListener('afterprint', () => frame.remove());
    win.focus();
    win.document.fonts.ready.then(() => win.print());
  });
  document.body.append(frame);
}
