import { TriangleAlert } from "lucide-react";
import LegalPage from "../components/LegalPage.jsx";
import { LINKS } from "../data/site.js";

/**
 * Privacy Policy.
 *
 * This policy describes the actual data practices of the JNTUH Notes frontend
 * (React SPA + Firebase Auth/Firestore + Google Analytics 4).  It documents
 * what is collected, how it is processed, and what the visitor should be aware
 * of.  No retention periods, legal commitments or opt-out mechanisms are
 * invented here — those are separate decisions for the site owner.
 *
 * The site owner should review this against applicable data-protection rules
 * in their jurisdiction before publishing.
 */
export default function PrivacyPolicy() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="10 October 2026"
      intro="This policy explains what information JNTUH Notes collects or processes when you use it. JNTUH Notes is a free, non-commercial study-material website for B.Tech CSE &amp; AIML students following the JNTUH R22 regulation."
    >
      <section className="legal-section">
        <h2>Introduction</h2>
        <p>
          JNTUH Notes ("this website", "we") provides organised links to notes,
          question sets and question papers, and does not operate its own user
          accounts database.  Authentication and profile data are managed by
          Firebase Authentication; Firestore stores per-user display names and
          study preferences only for signed-in visitors.
        </p>
        <p>
          The website is served as a static application from Vercel.  It has no
          application server of its own and no standalone database.  Sign-in is
          optional for browsing and previewing notes. Downloading PDFs requires
          a signed-in student account (a site policy enforced in the interface;
          study files remain hosted on public Google Drive links).
        </p>
      </section>

      <section className="legal-section">
        <h2>Information we collect</h2>
        <p>
          The categories of information collected across the website are:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Authentication data.</strong>  Firebase Authentication handles
            email/password sign-in and sign-up.  When a user creates an account or
            signs in, Firebase processes the email and password.  The display name
            provided during sign-up is stored in the user's Firebase profile and
            mirrored to a Firestore profile document via the
            <code>ensureUserProfile</code> helper.
          </li>
          <li>
            <strong>Browser storage preferences.</strong>  A single preference
            (<code>ln:sidebar-collapsed</code>) is stored in the visitor's
            browser localStorage to remember whether the navigation sidebar is
            collapsed.  This value is kept in the browser only, is never
            transmitted to any server, and can be removed at any time by clearing
            browser site data.
          </li>
          <li>
            <strong>Analytics — anonymous visitor identifier.</strong>  A random,
            anonymous browser ID (<code>ln:visitor-id</code>) is stored in
            localStorage.  It stands in for an "estimated unique visitor" and is
            not tied to any real person, email address, or user account.  No IP
            addresses, user-agent strings, or other personal data are collected
            by the analytics pipeline.
          </li>
          <li>
            <strong>Session tracking.</strong>  A per-session identifier
            (<code>ln:session</code>) is stored in sessionStorage and refreshed
            after 30 minutes of inactivity.  It distinguishes sessions for
            analytics aggregation only.
          </li>
          <li>
            <strong>Google Analytics 4.</strong>  The site includes the gtag.js
            script (measurement ID <strong>G-VQGHZND2J7</strong>) to record
            aggregate page-view and PDF-click events.  Consent is managed via
            the on-site banner and the <code>VITE_REQUIRE_CONSENT</code>
            environment variable.  When consent is required, analytics storage
            remains "denied" until the visitor grants it.
          </li>
          <li>
            <strong>Analytics events in Firestore.</strong>  Page views and PDF
            clicks are written to the Firestore collection
            <code>analyticsEvents</code>.  These events contain only structured
            data: <code>type</code> (page_view | pdf_click), <code>path</code>,
            <code>title</code>, <code>docId</code>, <code>docTitle</code>,
            <code>subject</code>, <code>yearId</code>, <code>yearName</code>,
            <code>action</code> (open | view | download), <code>sourcePath</code>,
            <code>sourceTitle</code>, <code>visitorId</code>, and
            <code>sessionId</code>.  No personal data (email, name, IP address,
            etc.) is included.  Reads are restricted to administrators
            (<code>isAdmin()</code> = custom claim <code>admin == true</code>);
            unauthenticated visitors may only create events that pass schema
            validation.
          </li>
          <li>
            <strong>External document links.</strong>  Study documents are hosted
            on public Google Drive folders.  When a visitor clicks "Preview" or
            "Open", the document opens in Google Drive (or the in-app iframe
            viewer).  Any data collected by Google when accessing those documents
            is governed by Google's privacy policy.  JNTUH Notes does not
            control or receive data from these external services.
          </li>
          <li>
            <strong>Outbound links and widgets.</strong>  The footer may include
            links to WhatsApp feedback, Telegram, and the external guaranteed-questions
            tool.  These links load only after the visitor chooses to interact
            with them.  JNTUH Notes does not receive personal data from these
            services, and their privacy policies apply independently.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>How information is used</h2>
        <p>
          The collected data is used for the following purposes:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Sidebar preference.</strong>  The <code>ln:sidebar-collapsed</code>
            localStorage value is used solely to render the interface the way the
            visitor last left it.
          </li>
          <li>
            <strong>Analytics.</strong>  Aggregate counts of page views and PDF
            clicks are used to produce the admin dashboard statistics (subject/year
            breakdowns, top documents, daily trends).  These are anonymous
            estimates — they do not count real people and cannot be linked to any
            individual.
          </li>
          <li>
            <strong>Account management.</strong>  The display name stored in Firebase
            and Firestore is shown on the user's account profile page and in admin
            panels where appropriate.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>Cookies and local storage</h2>
        <p>
          This website does not set cookies.  It uses the browser's
          <strong>local storage</strong> and <strong>sessionStorage</strong> for the
          following purposes only:
        </p>
        <ul className="legal-list">
          <li>
            <code>ln:sidebar-collapsed</code> — stores <code>"1"</code> or
            <code>"0"</code> to remember whether the sidebar is collapsed.
          </li>
          <li>
            <code>ln:visitor-id</code> — anonymous, browser-scoped identifier for
            analytics aggregation (not a person identifier).
          </li>
          <li>
            <code>ln:session</code> — per-session identifier, refreshed after 30 min
            of inactivity.
          </li>
          <li>
            <code>ln:theme</code> — saved display theme ("light" or "dark"), stored
            in localStorage and applied on page load.
          </li>
          <li>
            <code>ln:analytics-consent</code> — consent state ("granted" | "denied"),
            stored in localStorage and read by <code>src/lib/analytics.js</code> to
            determine whether analytics may record.
          </li>
        </ul>
        <p>
          These values are kept in the visitor's browser only, are never
          transmitted to any server unless explicitly part of an analytics event
          (and then only the structured fields listed in the "Analytics events in
          Firestore" section), and can be removed at any time by clearing the
          browser's site data or localStorage.
        </p>
      </section>

      <section className="legal-section">
        <h2>Third-party services</h2>
        <p>
          The website links out to external services, and some of them load only
          after you choose to interact with them:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Google Drive.</strong>  Documents open in Google Drive, and the
            in-app preview loads Google's document viewer in an iframe when you click
            "Preview".  Google's privacy policy applies to any data collected.
          </li>
          <li>
            <strong>Google Fonts.</strong>  The stylesheets for families DM Sans and
            Jost are loaded from <code>fonts.googleapis.com</code> and
            <code>fonts.gstatic.com</code>.  These requests include the browser's
            CSS — typical for web fonts and not considered personal data.
          </li>
          <li>
            <strong>Google Analytics 4.</strong>  The gtag.js script (measurement ID
            <strong>G-VQGHZND2J7</strong>) records aggregate interaction data.  Consent
            is managed as described in the "Analytics" section above.
          </li>
          <li>
            <strong>Vercel Hosting.</strong>  The site is deployed on Vercel, which
            serves the pages to your browser.  Vercel may produce request logs;
            the site owner should confirm whether those logs are retained and for
            how long, so this can be stated precisely.
          </li>
          <li>
            <strong>Outbound links (WhatsApp, Telegram, external tools).</strong>  These
            load only after you click them.  Their privacy policies apply independently;
            JNTUH Notes does not control their content or receive personal data from
            them.
          </li>
        </ul>
        <p>
          When you follow one of these links, the privacy policies of those services
          apply.  We do not control their content or their data practices, and we do
          not receive personal data from them.
        </p>
      </section>

      <section className="legal-section">
        <h2>External document links</h2>
        <p>
          Study documents are not stored on this website.  Each document is hosted on
          a public Google Drive folder and is opened through its original link.  Any
          data collected by Google when you access those documents is governed by
          Google's privacy policy.  JNTUH Notes does not control their content or
          their data practices.
        </p>
      </section>

      <section className="legal-section">
        <h2>Data retention</h2>
        <p>
          The following retention practices are based on the current implementation:
        </p>
        <ul className="legal-list">
          <li>
            <code>ln:sidebar-collapsed</code> — remains in the browser until the user
            clears localStorage or removes it manually.
          </li>
          <li>
            <code>ln:visitor-id</code> — remains in the browser until the user clears
            localStorage or removes it manually.
          </li>
          <li>
            <code>ln:session</code> — refreshed after 30 minutes of inactivity; remains
            until the browser session ends or localStorage is cleared.
          </li>
          <li>
            <code>ln:theme</code> — remains in localStorage until manually cleared.
          </li>
          <li>
            <code>ln:analytics-consent</code> — remains in localStorage until manually
            changed.
          </li>
          <li>
            Firestore collection <code>analyticsEvents</code> — append-only; data is
            retained per Firebase's general data retention policy and the site owner's
            configured export/disposal practices.  The frontend never deletes events.
          </li>
        </ul>
        <p>
          We retain no personal data on any server because the frontend does not
          operate one.  retention periods for backend-held data are the site owner's
          responsibility and should be addressed in a separate policy or documented
          per applicable law.
        </p>
        <p>
          Important:  No retention periods, legal commitments or opt-out mechanisms
          are invented in this policy.  The site owner must confirm these details
          per their jurisdiction and operational needs.
        </p>
      </section>

      <section className="legal-section">
        <h2>Security</h2>
        <p>
          The website is served over HTTPS.  Because it stores no personal data in a
          server-side database (the only server-side store is Firestore, which holds
          anonymous visitor IDs and aggregated analytics events under strict
          administrator-only read rules), there is no personal-data store to breach.
          You should still use normal caution when following links to third-party
          services.
        </p>
        <p>
          Firebase Authentication and Firestore are covered by Firebase's shared
          responsibility model.  Admin access is gated by the custom claim
          <code>admin: true</code> (set out-of-band via the Admin SDK); creating an
          account never grants administrator access.
        </p>
      </section>

      <section className="legal-section">
        <h2>Your rights and contact</h2>
        <p>
          Because this website does not store significant personal information about
          you in a server-side database, there is no personal record to access,
          correct or delete on a server.  The browser-stored preferences
          (<code>ln:sidebar-collapsed</code>, <code>ln:visitor-id</code>,
          <code>ln:theme</code>) can be removed by clearing the browser's site data
          or localStorage.
        </p>
        <p>
          To request removal of a linked document, or to raise a privacy question,
          use the feedback channel below.
        </p>
        <p>
          Feedback:{" "}
          <a href={LINKS.feedback} target="_blank" rel="noopener noreferrer">
            contact us on WhatsApp
            <span className="sr-only"> (opens in new tab)</span>
          </a>
          .
        </p>
      </section>

      <section className="legal-section">
        <h2>Changes to this policy</h2>
        <p>
          This policy may be updated as the website changes.  The date at the top
          of this page shows when it was last revised.
        </p>
      </section>

      <aside className="legal-review" role="note">
        <h2>
          <TriangleAlert size={18} aria-hidden="true" />
          For the site owner to confirm before publication
        </h2>
        <ul className="legal-list">
          <li>
            Confirm a dedicated contact email address to publish here.  This page
            currently points only to the existing WhatsApp feedback link because no
            verified email address is configured in the project metadata.
          </li>
          <li>
            Confirm whether the hosting provider's request logs are retained, and how
            long, so this can be stated precisely.
          </li>
          <li>
            Confirm whether any analytics or monitoring service will be added before
            launch.  If one is added, this policy must be updated and any consent
            requirements applied.
          </li>
          <li>
            Have the wording reviewed for the data-protection rules that apply to you,
            in the jurisdiction you operate from.
          </li>
        </ul>
      </aside>
    </LegalPage>
  );
}