"use strict";

const loadSite = async () => {
  if (window.location.protocol === "file:") {
    await new Promise((resolve, reject) => {
      const legacyContent = document.createElement("script");
      legacyContent.src = "content.js";
      legacyContent.addEventListener("load", resolve, { once: true });
      legacyContent.addEventListener("error", () => reject(new Error("Could not load content.js.")), { once: true });
      document.head.append(legacyContent);
    });
  } else {
    const response = await fetch("content.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Could not load content.json (${response.status}).`);
    window.FIRELINE_CONTENT = await response.json();
  }

  if (!window.FIRELINE_CONTENT) throw new Error("The editable content file did not load.");
  const application = document.createElement("script");
  application.src = "script.js?v=admin-cms-1";
  document.body.append(application);
};

loadSite().catch((error) => {
  console.error("Could not start the FireLine website.", error);
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = "The website content could not be loaded. Please try again later.";
  document.body.prepend(message);
});
