import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/AppShell';

function LegalDraftNotice() {
  return <div className="account-feedback is-error" role="note">
    Publication status: draft pending verification of the legal operator's identity, business address and privacy contact. No legal identity or registration number has been assumed. The operator must complete these details and obtain Nigerian legal review before treating this notice as final.
  </div>;
}

export function PrivacyPolicy() {
  return <>
    <PageHeader eyebrow="LEGAL / PRIVACY" title="Privacy policy" description="How Hashee Lab processes personal information when you use the chemistry learning platform."/>
    <article className="legal-document">
      <LegalDraftNotice/>
      <p className="legal-updated">Draft date: 22 December 2026 · Proposed governing framework: Nigeria Data Protection Act 2023 and NDPC GAID 2025.</p>
      <h2>1. Who is responsible</h2>
      <p>Hashee Lab is operated by a legal person or individual whose full legal name, service address and privacy contact have not yet been verified in the project records. These particulars must be completed before this policy is published as a final notice. Hashee Lab is intended to act as the data controller for personal information processed to operate its own platform. A provider may act as a separate controller for its own services or as a processor under its agreement.</p>
      <h2>2. Information processed</h2>
      <p>Depending on the features you use, the platform may process: account name, email address, authentication identifiers and session metadata; profile information such as age, country, occupation, education level, primary use and discovery source; optional product-marketing preference; workspace settings; saved conversation titles, messages and timestamps; prompts and content you choose to send to AI features, including images and extracted text from supported documents; and limited operational information such as request identifiers, route, method, status and response duration.</p>
      <p>Optional first-party analytics, when enabled, records allowlisted page/tool events, event time and random pseudonymous browser/session identifiers. The application is designed not to send prompts, formulas, chemical search terms, uploaded file contents, email addresses, account IDs, passwords or API keys to this analytics collector. Hosting and security providers may separately process network metadata such as IP addresses.</p>
      <h2>3. Why and on what basis we process information</h2>
      <ul>
        <li><strong>Account creation, authentication and saved workspace:</strong> necessary to provide features you request and perform the service contract.</li>
        <li><strong>Profile and workspace preferences:</strong> to provide personalisation and remember settings; fields not necessary for the core service should remain optional.</li>
        <li><strong>AI features:</strong> to fulfil your request to generate or analyse content. Prompts, attached images and extracted document text may be sent to the AI provider selected by the backend for that request.</li>
        <li><strong>Security and abuse prevention:</strong> legitimate interests in protecting the service, subject to necessity, proportionality and a documented legitimate-interest assessment where required.</li>
        <li><strong>Optional analytics:</strong> consent. Analytics is disabled until you affirmatively enable it and can be withdrawn.</li>
        <li><strong>Direct product marketing:</strong> consent, separate from account creation and service access. You can withdraw it at any time.</li>
        <li><strong>Legal claims or mandatory records:</strong> a specific legal obligation or the establishment, exercise or defence of legal claims, only where applicable and documented.</li>
      </ul>
      <p>The controller must approve the final lawful-basis mapping and any legitimate-interest assessment. Consent is not used as a blanket basis for processing that is necessary for account operation or security.</p>
      <h2>4. Recipients and service providers</h2>
      <p>The platform currently uses or is configured to use Neon Managed Better Auth and PostgreSQL/Data API, Cloudflare Workers and Durable Objects, Render hosting, Google OAuth when selected, Google Fonts (requested by the browser for typography), PubChem/NCBI for compound lookups, and an AI provider selected from the deployment's configured provider chain. The code permits a managed Manus runtime and optional OpenAI, Gemini, Groq and OpenRouter integrations; this does not mean every provider receives every request. The actual provider and its current contractual terms must be verified for each deployment.</p>
      <p>Provider identities, subprocessors, current processing locations, retention periods and data-processing agreements must be confirmed before final publication. Providers may process information only for the purposes and under the terms applicable to their service, subject to their own privacy notices.</p>
      <h2>5. International transfers</h2>
      <p>Neon endpoint naming in the inspected configuration indicates a US-West cloud region. Cloudflare operates a global edge network, and the actual Render and AI-provider regions depend on deployment settings. Personal information may therefore be processed outside Nigeria. Before relying on a transfer, the controller must assess and document the applicable basis and safeguards under sections 41–43 of the NDPA and GAID Article 45/Schedule 5, and identify the destination countries and recipients. Do not rely on this draft as proof that a transfer mechanism has been completed.</p>
      <h2>6. Retention</h2>
      <p>Account and profile information is intended to be retained while an account is active. Saved conversations remain until you delete them or the account is removed. AI document/image content is processed for the requested operation and is not designed as a permanent file library in the inspected application. Analytics aggregates are currently held in bounded application memory and may be lost on restart. Security logs, provider logs and backups may have separate retention periods controlled by the relevant provider. The controller must approve and publish exact retention periods after confirming provider settings and legal obligations. See the <Link to="/privacy-requests">Data Protection / Privacy Requests</Link> page to request access or deletion.</p>
      <h2>7. Security</h2>
      <p>Existing technical controls include database row-level security for user-owned records, Cloudflare edge security headers, HTTPS/HSTS configuration, request validation, bounded upload processing and rate limits. These measures are reviewed and improved over time. No internet service can guarantee absolute security. The controller must also maintain access-control procedures, backups, incident response, processor oversight and periodic security testing.</p>
      <h2>8. Your rights</h2>
      <p>Subject to the NDPA and applicable exceptions, you may request access, correction, erasure, restriction, objection, portability, information about processing and withdrawal of consent where consent is the basis. You may use the authenticated <Link to="/privacy-requests">privacy request centre</Link>, update your <Link to="/profile">profile</Link>, or change your <Link to="/settings">privacy preferences</Link>. A request is assessed and verified; submission does not automatically delete records that must lawfully be retained.</p>
      <h2>9. Children</h2>
      <p>The current registration interface accepts ages from 13. This means children may attempt to use the service. The platform has not yet implemented a verified parental-authorisation process. The controller must obtain Nigerian legal advice on section 31 of the NDPA, GAID Article 18, age thresholds and any applicable child-protection legislation, and either implement a compliant child-user process or restrict registration until the issue is resolved. Do not submit another person's student records or sensitive information without authority.</p>
      <h2>10. Complaints and contact</h2>
      <p>First raise a privacy concern through the platform's privacy request process. The operator's verified legal name, postal address, privacy email and DPO contact must be inserted here before publication. You may also lodge a complaint directly with the Nigeria Data Protection Commission (NDPC): No. 12 Clement Isong Street, Asokoro, Abuja; email <a href="mailto:info@ndpc.gov.ng">info@ndpc.gov.ng</a>; telephone +234 916 061 5551; website <a href="https://ndpc.gov.ng/" target="_blank" rel="noreferrer">ndpc.gov.ng</a>; online services <a href="https://services.ndpc.gov.ng/" target="_blank" rel="noreferrer">NDPC Information Management Portal</a>. The NDPC also provides a <a href="https://forms.ndpc.gov.ng/dsar-request/" target="_blank" rel="noreferrer">data-subject access request form</a>. A complaint to the Commission does not depend on using the platform's internal process first.</p>
      <h2>11. Changes</h2>
      <p>Material changes will be reflected in an updated notice with an effective date. Where required, the platform will seek fresh consent rather than treating continued use or silence as consent.</p>
      <p className="legal-related">Related: <Link to="/cookies">Cookie Policy</Link> · <Link to="/terms">Terms of Service</Link> · <Link to="/privacy-requests">Privacy Requests</Link>.</p>
    </article>
  </>;
}

export function TermsAndConditions() {
  return <>
    <PageHeader eyebrow="LEGAL / SERVICE TERMS" title="Terms of service" description="Rules for accessing and using Hashee Lab."/>
    <article className="legal-document">
      <LegalDraftNotice/>
      <p className="legal-updated">Draft date: 22 December 2026. These terms require review by Nigerian counsel and completion of the operator details.</p>
      <h2>1. Agreement and eligibility</h2>
      <p>These terms govern guest and registered access to Hashee Lab. By using the service, you agree to them and the <Link to="/privacy">Privacy Policy</Link>. The service's current registration interface accepts users aged 13 or older, but its child-consent arrangements are not yet verified. The operator must resolve this eligibility issue before final publication. Do not create an account if you are not legally able to accept these terms or lack required parent/guardian authority.</p>
      <h2>2. The service</h2>
      <p>Hashee Lab provides educational chemistry tools, calculators, reference information, AI-assisted explanations and document/image workflows. Features may change, be suspended or become unavailable. The service is free at present; no paid service level or service-level guarantee is created by these terms.</p>
      <h2>3. Accounts and security</h2>
      <p>You must provide accurate information, keep credentials confidential, use your own account and notify the operator if you suspect unauthorised access. You must not impersonate another person or bypass authentication, usage controls or security safeguards.</p>
      <h2>4. Acceptable use</h2>
      <p>You must not use the service to violate law or third-party rights; upload malware; probe, disrupt or overload systems; access another user's data; attempt to reverse engineer restricted components; submit content you lack authority to disclose; or use scientific outputs to facilitate unsafe, unlawful or harmful activity.</p>
      <h2>5. Scientific and AI content</h2>
      <p>Calculations, generated explanations, compound data and other outputs are educational resources, not certified laboratory instructions or professional advice. AI outputs may be incomplete, outdated or incorrect. Independently validate important calculations, assumptions, references and conclusions. Follow institutional risk assessments, safety data sheets, approved laboratory procedures and qualified supervision. See the <Link to="/scientific-disclaimer">Scientific Disclaimer</Link>.</p>
      <h2>6. Your content and intellectual property</h2>
      <p>You retain rights you hold in content you submit. You grant the operator a limited, non-exclusive permission to host, process and transmit that content only as reasonably necessary to provide the feature you request, maintain security and comply with law. Hashee Lab's software, design, branding and original platform materials remain protected by applicable intellectual-property law. Third-party scientific datasets and libraries remain subject to their own terms and licences.</p>
      <h2>7. Third-party services</h2>
      <p>Authentication, hosting, database, scientific-data and AI functions may depend on third-party services. Their availability and processing are subject to applicable third-party terms. The operator remains responsible for its own NDPA obligations and processor oversight.</p>
      <h2>8. Availability, suspension and termination</h2>
      <p>The operator may reasonably restrict or suspend access to address security threats, abuse, legal requirements or service integrity. You may stop using the service and request account deletion through the <Link to="/privacy-requests">privacy request centre</Link>. Any retained information must be limited to a lawful, documented exception and the applicable retention period.</p>
      <h2>9. Warranties and liability</h2>
      <p>The service is provided on an “as available” basis. To the extent permitted by applicable law, the operator does not warrant uninterrupted availability or error-free scientific output. Nothing in these terms excludes or limits liability, consumer rights, remedies or statutory duties that cannot lawfully be excluded or limited under Nigerian law. Any limitation is subject to mandatory provisions of the Federal Competition and Consumer Protection Act 2018 and other applicable law.</p>
      <h2>10. Governing law and disputes</h2>
      <p>These terms are subject to applicable laws of the Federal Republic of Nigeria, including mandatory consumer and data-protection law. Nothing excludes the jurisdiction of Nigerian courts or the NDPC's statutory authority. The operator's verified address and appropriate dispute-resolution contact must be added before final publication.</p>
      <h2>11. Contact and updates</h2>
      <p>The operator's full legal identity and contact details have not yet been verified in the repository. They must be completed before these terms are treated as final. Updated terms will show a revised effective date.</p>
      <p className="legal-related"><Link to="/privacy">Privacy Policy</Link> · <Link to="/copyright">Copyright Policy</Link> · <Link to="/contact-legal">Contact / Legal Notice</Link>.</p>
    </article>
  </>;
}

export function ScientificDisclaimer() {
  return <>
    <PageHeader eyebrow="LEGAL / SCIENTIFIC USE" title="Scientific disclaimer" description="Important limits on chemistry calculations, AI explanations and scientific tools."/>
    <article className="legal-document">
      <h2>Educational purpose only</h2>
      <p>Hashee Lab's chemistry calculators, compound references, reaction analysis, spectroscopy tools, thermodynamics models and AI assistant are provided for education, exploration and general information. They are not a substitute for professional laboratory procedures, validated instruments, approved standard operating procedures, qualified supervision or professional scientific judgement.</p>
      <h2>Verify important results</h2>
      <p>Users must independently validate calculations, input assumptions, units, model limitations, citations, compound identity and scientific conclusions before relying on them. AI-generated content may contain factual errors, omissions, fabricated references or unsafe recommendations. Numerical output can also be affected by incorrect input, model assumptions, rounding or incomplete data.</p>
      <h2>Laboratory safety</h2>
      <p>Do not use the platform as the sole basis for handling chemicals, designing experiments, selecting protective equipment, setting reaction conditions, disposing of waste or assessing hazards. Consult current safety data sheets, institutional procedures, applicable regulations and qualified personnel. Do not perform an experiment solely because a tool or AI response suggests it.</p>
      <h2>No guarantee</h2>
      <p>Hashee Lab does not guarantee error-free calculations, complete scientific data, predictive accuracy, availability of external references or suitability for a particular research, clinical, industrial or regulatory purpose. Users are responsible for interpreting outputs appropriately and deciding whether further verification is required.</p>
      <p className="legal-related">See also <Link to="/terms">Terms of Service</Link>.</p>
    </article>
  </>;
}

export function CookiePolicy() {
  return <>
    <PageHeader eyebrow="LEGAL / TRACKING" title="Cookie and storage policy" description="What browser storage and tracking technologies Hashee Lab uses."/>
    <article className="legal-document">
      <LegalDraftNotice/>
      <h2>1. Technologies in use</h2>
      <p>The inspected application uses the Neon Auth session cookie for sign-in/session continuity and browser local/session storage for workspace preferences and optional analytics consent/identifiers. These browser storage mechanisms may include cookies, local storage or similar technologies; the legal rules for tracking tools may apply based on their function, not just their technical name.</p>
      <h2>2. Necessary storage</h2>
      <p>Authentication session storage and essential security/network functionality are necessary to provide a requested account feature. Theme and display preferences are stored to remember the user's chosen workspace settings. Necessary authentication storage may still operate when optional analytics is rejected.</p>
      <h2>3. Optional analytics</h2>
      <p>Optional first-party analytics is disabled until a user affirmatively enables it. When enabled, it sends a limited event name, allowlisted route, random pseudonymous visitor/session identifiers and timestamp to Hashee Lab's own API. It does not intentionally collect prompts, formulas, chemical queries, uploaded file content, email, account identifiers or credentials. There are no advertising pixels or third-party analytics SDKs identified in the reviewed source.</p>
      <h2>4. Choices and withdrawal</h2>
      <p>The consent dialog offers Accept All, Reject Optional and Manage Choices. You can change the analytics choice later in <Link to="/settings">Settings</Link> or through the <Link to="/privacy-requests">privacy centre</Link>. Rejecting analytics does not disable necessary authentication storage. Withdrawal stops future analytics events and clears local pseudonymous identifiers; previously aggregated counts may not be attributable to an individual.</p>
      <h2>5. Provider changes</h2>
      <p>If the platform adds optional third-party trackers, advertising technologies or additional analytics categories, this policy and consent interface must be updated before those technologies are activated. The operator's identity and privacy contact must be added before final publication.</p>
    </article>
  </>;
}

export function CopyrightPolicy() {
  return <>
    <PageHeader eyebrow="LEGAL / COPYRIGHT" title="Copyright policy" description="Respecting copyright and handling infringement notices."/>
    <article className="legal-document">
      <LegalDraftNotice/>
      <h2>1. Respect for rights</h2>
      <p>Hashee Lab respects copyright and related rights under the Nigerian Copyright Act 2022 and other applicable law. Users must submit only material they own, are licensed to use, or are otherwise legally entitled to provide. Do not upload textbooks, articles, datasets, images or other protected works without an applicable right or exception.</p>
      <h2>2. Infringement notice</h2>
      <p>A rights holder or authorised representative should provide: identification of the protected work; the exact URL or location of the material; an explanation of the alleged infringement; contact details; evidence of ownership or authority; and a good-faith statement that the use is not authorised. Do not include unnecessary personal or confidential information.</p>
      <h2>3. Review and response</h2>
      <p>The operator will review sufficiently detailed notices, may temporarily restrict access to disputed material where appropriate, and may request further information from the notifier or user. Counter-notices and restoration decisions must be handled consistently with applicable law and procedural fairness. Repeat or deliberate infringement may lead to account restrictions.</p>
      <h2>4. Contact</h2>
      <p>The operator's verified copyright-notice email and legal address have not yet been supplied. They must be published here before the policy is final. Do not treat the platform's generic privacy request form as a substitute for a complete statutory notice where law requires a specific form or service method.</p>
      <p className="legal-related">See <Link to="/terms">Terms of Service</Link>.</p>
    </article>
  </>;
}

export function ContactLegalNotice() {
  return <>
    <PageHeader eyebrow="LEGAL / OPERATOR" title="Contact and legal notice" description="Operator details and official channels for legal correspondence."/>
    <article className="legal-document">
      <LegalDraftNotice/>
      <h2>Platform</h2>
      <p>Hashee Lab — educational chemistry platform at <a href="https://lab.hashee.space">lab.hashee.space</a>.</p>
      <h2>Legal operator</h2>
      <p>The legal name of the individual or entity operating Hashee Lab, registration details (if any), jurisdiction and physical service address have not been independently verified from the repository or public site. No company name, registration number or address is invented here. The operator must supply and verify these particulars before publication.</p>
      <h2>Privacy and data protection contact</h2>
      <p>A dedicated privacy email and DPO contact have not yet been supplied. The authenticated <Link to="/privacy-requests">privacy request centre</Link> is available for signed-in users, but it does not replace publication of the controller's required contact details.</p>
      <h2>Regulatory information</h2>
      <p>Hashee Lab does not claim to be registered, certified or approved by the Nigeria Data Protection Commission. Any applicable registration or audit obligations must be assessed against the operator's actual activities and NDPC designation.</p>
    </article>
  </>;
}
