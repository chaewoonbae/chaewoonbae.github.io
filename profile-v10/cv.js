// Keep new rows visible when a section opens near the foot of the page.
const sections = Array.from(document.querySelectorAll('.additional details'));

sections.forEach(section => {
  section.addEventListener('toggle', () => {
    if (!section.open || window.matchMedia('print').matches) return;
    const bounds = section.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      section.scrollIntoView({ block: 'nearest' });
    }
  });
});

// Keep both sections in printed copies and preserve the visitor's choices.
let previouslyClosed = [];
window.addEventListener('beforeprint', () => {
  previouslyClosed = sections.filter(section => !section.open);
  previouslyClosed.forEach(section => { section.open = true; });
});
window.addEventListener('afterprint', () => {
  previouslyClosed.forEach(section => { section.open = false; });
});

// Keep the bio in normal, selectable HTML. Check real word gaps rather than
// assuming the visitor has the same font, viewport, or text zoom as the author.
const bio = document.getElementById('about');
if (bio && window.ResizeObserver && CSS.supports('text-align-last', 'justify')) {
  const spaces = [];
  const walker = document.createTreeWalker(bio, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (let i = 0; i < node.length; i++) {
      if (node.data[i] !== ' ') continue;
      const space = document.createRange();
      space.setStart(node, i);
      space.setEnd(node, i + 1);
      spaces.push(space);
    }
  }

  const paragraph = document.createRange();
  paragraph.selectNodeContents(bio);
  const root = document.documentElement;

  function fits() {
    const em = parseFloat(getComputedStyle(bio).fontSize);
    const lines = paragraph.getClientRects();
    if (!lines.length || Math.abs(lines[lines.length - 1].right - bio.getBoundingClientRect().right) > 1) return false;
    return spaces.every(space => {
      const gap = space.getBoundingClientRect().width;
      return gap < .75 * em && (gap < 1 || gap > .105 * em);
    });
  }

  let previousWidth;
  function alignBio() {
    const rem = parseFloat(getComputedStyle(root).fontSize);
    const width = bio.getBoundingClientRect().width / rem;
    if (width === previousWidth) return;
    previousWidth = width;

    // Fit this short bio on three to six lines without shrinking the base text.
    // On narrow screens or at high zoom, put readable spacing first.
    if (width >= 20) {
      const measure = width > 40 ? 43.3 : width > 30.5 ? 32.4 : width > 23.5 ? 24.8 : 20.5;
      bio.style.setProperty('--bio-size', Math.min(1.125, Math.max(1, width / measure)) + 'rem');
      bio.dataset.align = 'full';
      for (const [letters, words] of [[.012, 0], [0, -.022], [-.008, -.042], [-.017, -.061]]) {
        bio.style.setProperty('--tracking', letters + 'em');
        bio.style.setProperty('--spacing', words + 'em');
        if (fits()) return;
      }
    }
    bio.dataset.align = 'body';
    const em = parseFloat(getComputedStyle(bio).fontSize);
    if (spaces.some(space => space.getBoundingClientRect().width > .72 * em)) {
      bio.removeAttribute('data-align');
    }
  }
  document.fonts.ready.then(() => {
    alignBio();
    const observer = new ResizeObserver(() => requestAnimationFrame(alignBio));
    observer.observe(bio);
  });
}
