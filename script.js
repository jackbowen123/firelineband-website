const siteContent = window.FIRELINE_CONTENT;
if (!siteContent) throw new Error("The editable content file did not load.");

const readContent = (path) => {
  const value = path.split(".").reduce((current, key) => current && current[key], siteContent);
  if (typeof value !== "string") {
    throw new Error(`Editable content "${path}" must be a string.`);
  }
  return value;
};

document.querySelectorAll("[data-content-text]").forEach((element) => {
  const path = element.dataset.contentText;
  // The admin page may omit optional fields that are left blank.
  const isBlank = element.hasAttribute("data-content-optional")
    && !path.split(".").reduce((current, key) => current && current[key], siteContent);
  element.textContent = isBlank ? "" : readContent(path);
});

document.querySelectorAll("[data-hide-when-empty]").forEach((element) => {
  element.hidden = !element.textContent.trim();
});

[
  ["src", "data-content-src"],
  ["poster", "data-content-poster"],
  ["alt", "data-content-alt"],
  ["href", "data-content-href"],
  ["aria-label", "data-content-aria-label"],
  ["title", "data-content-title"],
  ["placeholder", "data-content-placeholder"],
  ["data", "data-content-data"],
  ["data-embed-id", "data-content-embed-id"],
  ["content", "data-content-meta"]
].forEach(([attribute, selectorAttribute]) => {
  document.querySelectorAll(`[${selectorAttribute}]`).forEach((element) => {
    element.setAttribute(attribute, readContent(element.getAttribute(selectorAttribute)));
  });
});

document.title = readContent("site.title");
document.querySelector("[data-content-meta]").setAttribute("content", readContent("site.description"));

const contactEmail = readContent("contact.email");
document.querySelector("[data-content-email-link]").setAttribute("href", `mailto:${contactEmail}`);
document.querySelector("[data-content-email-link]").textContent = contactEmail;

const phoneNumber = readContent("contact.phone").replace(/[^\d+]/g, "").replace(/^0/, "+44");
document.querySelector("[data-content-phone-link]").setAttribute("href", `tel:${phoneNumber}`);

const contactForm = document.querySelector(".contact-form");
const formStatus = contactForm.querySelector(".form-status");
const submitButton = contactForm.querySelector("[type=submit]");
contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  formStatus.textContent = "Sending…";
  try {
    const response = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(contactForm)).toString()
    });
    if (!response.ok) throw new Error(`Enquiry failed (${response.status}).`);
    contactForm.reset();
    formStatus.textContent = "Thanks, your enquiry has been sent. We’ll be in touch soon.";
  } catch (error) {
    console.error(error);
    formStatus.textContent = `Sorry, that didn’t send. Please email ${contactEmail} instead.`;
  }
  submitButton.disabled = false;
});

const backgroundImage = readContent("images.testimonialBackground").replace(/["\\\n\r]/g, "\\$&");
document.documentElement.style.setProperty("--testimonial-background-image", `url("${backgroundImage}")`);

const initialNavigation = performance.getEntriesByType("navigation")[0];
if (window.matchMedia("(max-width: 900px)").matches && (!initialNavigation || initialNavigation.type !== "back_forward")) {
  const resetInitialMobileScroll = () => {
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.documentElement.style.removeProperty("scroll-behavior"));
  };
  // Mobile browsers can restore a fragment after parsing, so reset early and again at load.
  [0, 100, 350].forEach((delay) => window.setTimeout(resetInitialMobileScroll, delay));
  if (document.readyState !== "complete") {
    window.addEventListener("load", resetInitialMobileScroll, { once: true });
  }
}

const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".nav");
const menuBackdrop = document.querySelector(".menu-backdrop");
const header = document.querySelector(".header");
const heroVideo = document.querySelector(".hero-video");
const heroVideoToggle = document.querySelector(".hero-video-toggle");
heroVideo.load();
heroVideoToggle.setAttribute("aria-label", readContent("hero.soundOnLabel"));
heroVideoToggle.setAttribute("title", readContent("hero.soundOnLabel"));
let headerNavigationInProgress = false;
let headerNavigationTimer;

const setMenuOpen = (open) => {
  nav.classList.toggle("open", open);
  menuBackdrop.classList.toggle("open", open);
  menuBackdrop.setAttribute("aria-hidden", String(!open));
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", readContent(open ? "navigation.menuClose" : "navigation.menuOpen"));
  document.body.classList.toggle("menu-open", open);
  if (open) header.classList.remove("header-hidden");
};

const finishHeaderNavigation = () => {
  headerNavigationInProgress = false;
  window.clearTimeout(headerNavigationTimer);
  window.removeEventListener("scrollend", finishHeaderNavigation);
};

const heroObserver = new IntersectionObserver(([entry]) => {
  header.classList.toggle("header-video-visible", entry.isIntersecting);
}, { threshold: 0 });
heroObserver.observe(document.querySelector(".hero"));

heroVideoToggle.addEventListener("click", () => {
  heroVideo.muted = !heroVideo.muted;
  const muted = heroVideo.muted;
  const label = readContent(muted ? "hero.soundOnLabel" : "hero.soundOffLabel");
  heroVideoToggle.setAttribute("aria-label", label);
  heroVideoToggle.setAttribute("title", label);
  heroVideoToggle.setAttribute("aria-pressed", String(!muted));
});

menuButton.addEventListener("click", () => {
  setMenuOpen(!nav.classList.contains("open"));
});

menuBackdrop.addEventListener("click", () => setMenuOpen(false));

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!window.matchMedia("(max-width: 900px)").matches) {
      setMenuOpen(false);
      return;
    }

    const target = link.hash ? document.querySelector(link.hash) : null;
    if (!target) {
      setMenuOpen(false);
      return;
    }

    event.preventDefault();
    setMenuOpen(false);

    const sectionTitle = target.querySelector(".section-heading, .video-copy, .music-panel .eyebrow, .contact-copy") || target;
    const revealElement = sectionTitle.closest(".reveal") || sectionTitle;
    const titleTransform = window.getComputedStyle(revealElement).transform;
    const titleTranslateY = titleTransform === "none" ? 0 : new DOMMatrixReadOnly(titleTransform).m42;
    const sectionTitleTop = window.scrollY + sectionTitle.getBoundingClientRect().top - titleTranslateY;
    const scrollTop = sectionTitleTop - header.getBoundingClientRect().height - 8;
    headerNavigationInProgress = true;
    header.classList.remove("header-hidden");
    window.removeEventListener("scrollend", finishHeaderNavigation);
    window.addEventListener("scrollend", finishHeaderNavigation, { once: true });
    window.clearTimeout(headerNavigationTimer);
    headerNavigationTimer = window.setTimeout(finishHeaderNavigation, 2500);
    window.history.pushState(null, "", link.hash);
    window.scrollTo({ top: Math.max(0, scrollTop), behavior: "smooth" });
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

let lastScrollY = window.scrollY;
const updateHeaderOnScroll = () => {
  const currentScrollY = window.scrollY;
  header.classList.toggle("header-at-top", currentScrollY <= 8);
  if (!window.matchMedia("(max-width: 900px)").matches) {
    finishHeaderNavigation();
    if (nav.classList.contains("open")) setMenuOpen(false);
    header.classList.remove("header-hidden", "header-scrolled");
    lastScrollY = currentScrollY;
    return;
  }

  header.classList.toggle("header-scrolled", currentScrollY > 24);
  if (nav.classList.contains("open") || headerNavigationInProgress || currentScrollY <= 120 || currentScrollY < lastScrollY) {
    header.classList.remove("header-hidden");
  } else if (currentScrollY > lastScrollY + 4) {
    header.classList.add("header-hidden");
  }
  lastScrollY = currentScrollY;
};

window.addEventListener("scroll", updateHeaderOnScroll, { passive: true });
window.addEventListener("resize", updateHeaderOnScroll);
updateHeaderOnScroll();

const stickyEnquire = document.querySelector(".sticky-enquire");
const sectionsWithoutSticky = new Set();
const stickyObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) sectionsWithoutSticky.add(target);
    else sectionsWithoutSticky.delete(target);
  });
  stickyEnquire.classList.toggle("visible", sectionsWithoutSticky.size === 0);
});
document.querySelectorAll(".hero, .contact, footer").forEach((element) => stickyObserver.observe(element));

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const galleryTrigger = document.querySelector(".showcase-photo");
const photoGallery = document.querySelector("#photo-gallery");
const galleryTrack = photoGallery.querySelector(".gallery-track");
const galleryPrevious = photoGallery.querySelector(".gallery-previous");
const galleryNext = photoGallery.querySelector(".gallery-next");
const galleryCount = photoGallery.querySelector(".gallery-count");
const galleryClose = photoGallery.querySelector(".gallery-close");
const galleryPhotos = siteContent.gallery.images.map(({ source, alt }) => ({ src: source, alt }));

galleryPhotos.forEach(({ src, alt }, index) => {
  const slide = document.createElement("figure");
  slide.className = "gallery-slide";
  slide.setAttribute("role", "group");
  slide.setAttribute("aria-label", `Photo ${index + 1} of ${galleryPhotos.length}`);

  const image = document.createElement("img");
  image.src = src;
  image.alt = alt;
  image.draggable = false;
  slide.append(image);
  galleryTrack.append(slide);
});

const gallerySlides = Array.from(galleryTrack.querySelectorAll(".gallery-slide"));
let galleryIndex = 0;

const updateGalleryControls = () => {
  galleryPrevious.disabled = galleryIndex === 0;
  galleryNext.disabled = galleryIndex === gallerySlides.length - 1;
  galleryCount.textContent = `${galleryIndex + 1} / ${gallerySlides.length}`;
};

const showGallerySlide = (index) => {
  galleryIndex = Math.max(0, Math.min(index, gallerySlides.length - 1));
  galleryTrack.scrollTo({ left: galleryIndex * galleryTrack.clientWidth, behavior: "smooth" });
  updateGalleryControls();
};

galleryTrigger.addEventListener("click", () => {
  photoGallery.showModal();
  galleryIndex = 0;
  galleryTrack.scrollLeft = 0;
  updateGalleryControls();
  galleryClose.focus();
});

galleryClose.addEventListener("click", () => photoGallery.close());
galleryPrevious.addEventListener("click", () => showGallerySlide(galleryIndex - 1));
galleryNext.addEventListener("click", () => showGallerySlide(galleryIndex + 1));
galleryTrack.addEventListener("scroll", () => {
  galleryIndex = Math.round(galleryTrack.scrollLeft / galleryTrack.clientWidth);
  updateGalleryControls();
}, { passive: true });

photoGallery.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    photoGallery.close();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    showGallerySlide(galleryIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    showGallerySlide(galleryIndex + 1);
  }
});
photoGallery.addEventListener("click", (event) => {
  if (event.target === photoGallery) photoGallery.close();
});
photoGallery.addEventListener("close", () => galleryTrigger.focus());

document.querySelector("#year").textContent = new Date().getFullYear();

const faqList = document.querySelector(".faq-list");
siteContent.faq.items.forEach(({ question, answer }) => {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  const text = document.createElement("p");
  summary.textContent = question;
  text.textContent = answer;
  details.append(summary, text);
  faqList.append(details);
});

const songs = document.querySelector(".songs");
siteContent.music.artists.forEach((artist) => {
  const item = document.createElement("span");
  item.textContent = artist;
  songs.append(item);
});
