// Consent Mode default. When VITE_REQUIRE_CONSENT=true (set via the meta tag
// below in index.html), analytics storage stays "denied" until the visitor
// accepts the on-site banner, which calls gtag("consent","update") from
// src/lib/analytics.js.
(function () {
  var consentMeta = document.querySelector('meta[name="analytics-consent-required"]');
  var requireConsent = !!(consentMeta && consentMeta.getAttribute("content") === "true");
  var stored = null;
  try {
    stored = window.localStorage.getItem("ln:analytics-consent");
  } catch (e) {}
  var granted = !requireConsent || stored === "granted";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: granted ? "granted" : "denied"
  });

  gtag("config", "G-VQGHZND2J7");
})();
