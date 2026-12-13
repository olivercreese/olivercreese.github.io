// Solution Explorer: on small screens the button in the title bar
// slides it in and out; tapping a file or outside it closes it again.
const explorer = document.querySelector(".explorer");
const explorerToggle = document.querySelector(".explorer-toggle");

if (explorer && explorerToggle) {
  function setExplorer(open) {
    explorer.classList.toggle("open", open);
    explorerToggle.setAttribute("aria-expanded", open);
  }
  explorerToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setExplorer(!explorer.classList.contains("open"));
  });
  explorer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setExplorer(false)));
  document.addEventListener("click", (e) => {
    if (explorer.classList.contains("open") && !explorer.contains(e.target)) setExplorer(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setExplorer(false); });
}

// Solution Explorer search: hide files that don't match, and open
// any folder that holds a match.
const treeSearch = document.querySelector(".tw-search input");
if (treeSearch) {
  const items = Array.from(document.querySelectorAll(".tree a")).map((a) => a.closest("li"));
  const folders = Array.from(document.querySelectorAll(".tree details"));
  const wasOpen = folders.map((d) => d.open);
  treeSearch.addEventListener("input", () => {
    const q = treeSearch.value.trim().toLowerCase();
    items.forEach((li) => { li.hidden = q !== "" && !li.textContent.toLowerCase().includes(q); });
    folders.forEach((d, i) => {
      const li = d.closest("li");
      const anyShown = d.querySelector(".tree a") && Array.from(d.querySelectorAll("a")).some((a) => !a.closest("li").hidden);
      if (li) li.hidden = q !== "" && !anyShown;
      d.open = q === "" ? wasOpen[i] : anyShown;
    });
  });
}

// Line-number gutter down the left of the editor, plus the status bar
// "Ln" that follows your scroll like an editor cursor.
const LINE_HEIGHT = 27; // matches .gutter line-height in the CSS
const gutter = document.querySelector(".gutter");
if (gutter) {
  const fill = () => {
    const lines = Math.ceil(gutter.parentElement.offsetHeight / LINE_HEIGHT);
    let text = "";
    for (let i = 1; i <= lines; i++) text += i + "\n";
    gutter.textContent = text;
  };
  fill();
  window.addEventListener("load", fill);
  window.addEventListener("resize", fill);
}

const statusPos = document.querySelector(".statusbar .pos");
if (statusPos) {
  const update = () => { statusPos.textContent = `Ln ${Math.floor(window.scrollY / LINE_HEIGHT) + 1}`; };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

// Keep the footer year current automatically
const yearSpan = document.querySelector("#year");
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// ------------------------------------------------------------
// Gallery carousel: arrows, dots and swipe.
// To add an image, just add an <img> line inside .carousel-track
// in the HTML — the buttons and dots adjust automatically.
// ------------------------------------------------------------
document.querySelectorAll(".carousel").forEach((carousel) => {
  const track = carousel.querySelector(".carousel-track");
  const slides = Array.from(track.children);
  const prevBtn = carousel.querySelector(".carousel-btn.prev");
  const nextBtn = carousel.querySelector(".carousel-btn.next");
  const dotsBox = carousel.querySelector(".carousel-dots");

  // With a single image there is nothing to scroll through
  if (slides.length < 2) {
    prevBtn.remove();
    nextBtn.remove();
    dotsBox.remove();
    return;
  }

  let index = 0;

  // stop the browser's native image-drag fighting the swipe gesture
  slides.forEach((img) => { img.draggable = false; });

  // one dot per slide
  const dots = slides.map((_, i) => {
    const dot = document.createElement("button");
    dot.setAttribute("aria-label", "Go to image " + (i + 1));
    dot.addEventListener("click", () => goTo(i));
    dotsBox.appendChild(dot);
    return dot;
  });

  function goTo(i) {
    index = (i + slides.length) % slides.length; // wraps around at the ends
    track.style.transform = "translateX(-" + index * 100 + "%)";
    dots.forEach((dot, d) => dot.classList.toggle("active", d === index));
  }

  prevBtn.addEventListener("click", () => goTo(index - 1));
  nextBtn.addEventListener("click", () => goTo(index + 1));

  // swipe support for touch screens
  let startX = null;
  carousel.addEventListener("pointerdown", (e) => { startX = e.clientX; });
  carousel.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const moved = e.clientX - startX;
    if (moved > 40) goTo(index - 1);
    if (moved < -40) goTo(index + 1);
    startX = null;
  });

  goTo(0);
});
