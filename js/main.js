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

// Open-file tabs: every page you visit opens as a tab, like files in an
// IDE. The list is kept for this browser session, so tabs stay open as
// you move between pages. Closing the tab you're on takes you to the
// next one along (or back to README.md if it was the last).
const tabBar = document.querySelector(".doc-tabs");
const thisTab = tabBar && tabBar.querySelector(".doc-tab.active");
if (tabBar && thisTab) {
  const KEY = "openTabs";
  const norm = (u) => { u = u.split("#")[0].split("?")[0]; return u.endsWith("/") ? u + "index.html" : u; };
  const here = norm(location.href);
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (tabs) => { try { sessionStorage.setItem(KEY, JSON.stringify(tabs)); } catch { /* storage off: just this tab */ } };

  let tabs = load();
  if (!tabs.some((t) => t.url === here)) {
    tabs.push({ url: here, name: thisTab.dataset.name, ic: thisTab.dataset.ic, badge: thisTab.dataset.badge });
    save(tabs);
  }

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const home = norm(document.querySelector(".sln-badge").href);

  function render() {
    tabBar.innerHTML = tabs.map((t) => {
      const active = t.url === here;
      return `<a class="doc-tab${active ? " active" : ""}" href="${esc(t.url)}"${active ? ' aria-current="page"' : ""}>` +
        `<span class="ic ${esc(t.ic)}">${esc(t.badge)}</span>${esc(t.name)}` +
        `<button type="button" class="close" data-url="${esc(t.url)}" aria-label="Close ${esc(t.name)}">&#10005;</button></a>`;
    }).join("");
    const current = tabBar.querySelector(".active");
    // keep the active tab in view when the bar overflows (phones)
    if (current) tabBar.scrollLeft = Math.max(0, current.offsetLeft + current.offsetWidth - tabBar.clientWidth);
  }

  tabBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".close");
    if (!btn) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.url === btn.dataset.url);
    if (i === -1) return;
    tabs.splice(i, 1);
    save(tabs);
    if (btn.dataset.url !== here) { render(); return; }
    const next = tabs[i] || tabs[i - 1];
    location.href = next ? next.url : home;
  });

  // middle-click closes a tab too
  tabBar.addEventListener("auxclick", (e) => {
    const tab = e.target.closest(".doc-tab");
    if (e.button === 1 && tab) { e.preventDefault(); tab.querySelector(".close").click(); }
  });

  render();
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

// Homepage Output window: count the project pages and devlog posts
// listed in the Solution Explorer, so the "build" numbers stay right.
document.querySelectorAll("[data-count]").forEach((el) => {
  const folder = { projects: "/projects/", posts: "/blog/" }[el.dataset.count];
  if (!folder) return;
  el.textContent = Array.from(document.querySelectorAll(".tree a")).filter((a) => a.href.includes(folder)).length;
});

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
