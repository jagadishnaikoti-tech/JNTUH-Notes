import { useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpenCheck,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Landmark,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Footer from "../components/Footer.jsx";
import { LINKS } from "../data/site.js";

const PROGRAMMES = [
  "B.Tech",
  "B.Pharmacy",
  "MBA",
  "MCA",
  "M.Tech",
  "M.Pharmacy",
  "B.Tech (CCC)",
  "Other Courses (Pre-PhD / M.Sc / Coursework)",
];

const OFFICIAL_LINKS = [
  {
    label: "Official Login",
    href: LINKS.results,
    description: "Sign in on the official JNTUH results portal.",
    icon: ExternalLink,
    primary: true,
  },
  {
    label: "New Student Registration",
    href: LINKS.resultsRegister,
    description: "Create your official portal account before checking results.",
    icon: UserRound,
  },
  {
    label: "Forgot Password",
    href: LINKS.resultsForgotPassword,
    description: "Recover access on the official JNTUH portal.",
    icon: KeyRound,
  },
];

const STEPS = [
  {
    title: "Choose your programme",
    text: "Select the degree programme that matches your JNTUH record.",
  },
  {
    title: "Register once if needed",
    text: "New students must create an account on the official JNTUH results portal before logging in.",
  },
  {
    title: "Continue to the official portal",
    text: "Use your hall ticket number and JNTUH portal password on results3.jntuh.ac.in to view your result.",
  },
];

export default function ResultsPage() {
  const [programme, setProgramme] = useState("B.Tech");
  const [hallTicket, setHallTicket] = useState("");

  return (
    <main className="page-main results-page">
      <section className="results-hero" aria-labelledby="results-title">
        <div className="results-hero-copy">
          <p className="eyebrow">
            <Landmark size={14} aria-hidden="true" />
            Official JNTUH portal
          </p>
          <h1 id="results-title" className="section-title results-title">
            JNTUH Examination Results
          </h1>
          <p className="section-sub results-lead">
            Check your JNTUH academic results through the official university
            results portal. Select your programme, keep your hall ticket number
            ready, and continue to the official JNTUH login page.
          </p>

          <div className="results-trust" aria-label="Important information">
            <span className="results-trust-pill">
              <ShieldCheck size={15} aria-hidden="true" />
              Official destination
            </span>
            <span className="results-trust-pill">
              <BadgeCheck size={15} aria-hidden="true" />
              No JNTUH password collected
            </span>
          </div>
        </div>

        <div className="results-hero-panel">
          <div className="results-form-card">
            <div className="results-form-head">
              <h2 className="results-form-title">Continue to results</h2>
              <p className="results-form-sub">
                This helper stays on your device. JNTUH Notes does not store or
                send your hall ticket number.
              </p>
            </div>

            <label className="filter-field results-field">
              <span className="filter-label">Degree programme</span>
              <select
                value={programme}
                onChange={(e) => setProgramme(e.target.value)}
                aria-label="Degree programme"
              >
                {PROGRAMMES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field results-field">
              <span className="filter-label">Hall ticket number (optional)</span>
              <input
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                name="hall-ticket-reference"
                value={hallTicket}
                onChange={(e) => setHallTicket(e.target.value)}
                placeholder="Enter for your reference only"
                aria-describedby="hall-ticket-note"
                maxLength={20}
              />
            </label>
            <p id="hall-ticket-note" className="results-field-note">
              Optional. Kept only in this page while it is open. It is not
              saved, logged, or sent anywhere.
            </p>

            <a
              className="btn btn-primary results-cta"
              href={LINKS.results}
              target="_blank"
              rel="noopener noreferrer"
            >
              Continue to Official JNTUH Results Portal
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>

            <p className="results-cta-note">
              Opens <span className="results-domain">results3.jntuh.ac.in</span>{" "}
              in a new tab. You will enter your hall ticket number and portal
              password on the official JNTUH website.
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="results-links-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <BookOpenCheck size={14} aria-hidden="true" />
              Official links
            </p>
            <h2 id="results-links-title" className="section-title">
              Use the official JNTUH portal
            </h2>
            <p className="section-sub">
              JNTUH Notes provides these links for convenience. The official
              portal is the source of truth for results and account access.
            </p>
          </div>
        </div>

        <div className="results-links-grid">
          {OFFICIAL_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                className={
                  "results-link-card" + (item.primary ? " is-primary" : "")
                }
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="results-link-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="results-link-body">
                  <span className="results-link-title">{item.label}</span>
                  <span className="results-link-desc">{item.description}</span>
                  <span className="results-link-url">results3.jntuh.ac.in</span>
                </span>
                <ArrowUpRight
                  className="results-link-arrow"
                  size={18}
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="results-how-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <GraduationCap size={14} aria-hidden="true" />
              How it works
            </p>
            <h2 id="results-how-title" className="section-title">
              Before you check your result
            </h2>
          </div>
        </div>

        <div className="results-steps">
          {STEPS.map((step, index) => (
            <article className="results-step" key={step.title}>
              <span className="results-step-num" aria-hidden="true">
                {index + 1}
              </span>
              <h3 className="results-step-title">{step.title}</h3>
              <p className="results-step-text">{step.text}</p>
            </article>
          ))}
        </div>

        <div className="results-note-grid">
          <article className="results-note">
            <h3 className="results-note-title">New student registration</h3>
            <p className="results-note-text">
              If you have not used the official portal before, register on{" "}
              <a href={LINKS.resultsRegister} target="_blank" rel="noopener noreferrer">
                results3.jntuh.ac.in/register
              </a>
              . Registration is completed on the official JNTUH website and may
              require details such as your hall ticket number, date of birth,
              and a security question.
            </p>
          </article>

          <article className="results-note">
            <h3 className="results-note-title">Forgot your portal password?</h3>
            <p className="results-note-text">
              Use the official{" "}
              <a
                href={LINKS.resultsForgotPassword}
                target="_blank"
                rel="noopener noreferrer"
              >
                password recovery page
              </a>
              . JNTUH Notes cannot reset or access your JNTUH portal account.
            </p>
          </article>

          <article className="results-note">
            <h3 className="results-note-title">Independent website notice</h3>
            <p className="results-note-text">
              JNTUH Notes is an unofficial student resource and is not
              affiliated with or endorsed by JNTUH. For official results,
              account status, and notices, always rely on{" "}
              <a href={LINKS.resultsHome} target="_blank" rel="noopener noreferrer">
                results3.jntuh.ac.in
              </a>
              .
            </p>
          </article>
        </div>
      </section>

      <Footer />
    </main>
  );
}
