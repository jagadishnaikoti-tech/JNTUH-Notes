import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Scroll-reveal helper.
 *
 * Adds a lightweight `.reveal` class to page sections and top-level grids and
 * flips them to `.is-in` when they enter the viewport. Cards inside a revealed
 * block stagger in via CSS (see global.css). No animation library involved and
 * everything is skipped when the visitor prefers reduced motion.
 */
const SELECTOR = [
  ".section",
  ".counter-feature",
  ".page-main > .section-head:first-child",
  ".subject-grid",
  ".quick-grid",
  ".question-grid",
  ".doc-grid",
  ".result-section",
  ".sitemap-section",
].join(",");

export default function ScrollEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const nodes = Array.from(document.querySelectorAll(SELECTOR)).filter((el) => {
      if (el.classList.contains("section")) return true;
      return !el.closest(".section");
    });

    if (reduce || typeof IntersectionObserver === "undefined") {
      nodes.forEach((el) => el.classList.add("is-in"));
      return undefined;
    }

    nodes.forEach((el) => el.classList.add("reveal"));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -48px 0px" }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
