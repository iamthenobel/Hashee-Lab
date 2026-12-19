import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/AppShell';

export function PrivacyPolicy() {
  return <>
    <PageHeader eyebrow="LEGAL / PRIVACY" title="Privacy policy" description="How Hashee Lab handles account information and workspace data."/>
    <article className="legal-document">
      <p className="legal-updated">Effective date: 19 December 2026</p>
      <h2>1. Information we collect</h2>
      <p>When you create an account, we process account identifiers and contact details supplied by your authentication provider, together with profile information you choose to provide, such as your name, age, country, education level, occupation and product preferences.</p>
      <p>If you use signed-in features, we may store conversation titles and messages so that your chat history can be retrieved across sessions. We also store settings needed to remember your workspace preferences. Guest activity may not be associated with a persistent account.</p>
      <h2>2. How information is used</h2>
      <p>Information is used to authenticate you, provide and maintain the scientific workspace, save your preferences and conversations, respond to requests, protect the service, and improve reliability. Optional product announcements are sent only when you enable the relevant consent.</p>
      <h2>3. Optional product analytics</h2>
      <p>Optional product analytics is disabled by default and is sent only after you enable it in Settings. If enabled, we collect limited event counts such as page views, tool opens and successful registrations, together with an allowlisted route and random pseudonymous browser and session identifiers. We do not intentionally collect formulas, chemical search terms, reaction equations, prompts, uploaded files, document contents, passwords, API keys, email addresses or account identifiers through this event collector. You can withdraw consent in Settings; withdrawal stops future events, but previously aggregated anonymous counts cannot be linked back to you. Current analytics aggregates are held in application process memory and may be reset when the service restarts.</p>
      <h2>4. Controlled beta feedback</h2>
      <p>When the controlled beta is enabled, feedback submitted through the beta form is stored in a separate staging database for triage and product improvement. The form collects a report category, perceived severity, summary, description, optional reproduction steps and expected/actual results, a page path without query parameters, and a beta build label. It does not request an email address, account identifier, file upload, or private chat content. The service does not persist the submitter's IP address in the feedback table. Authorized project maintainers can access reports for review and resolution. Do not submit passwords, API keys, personal information, patient data, confidential research, or private conversations. A retention schedule will be confirmed before external beta invitations; reports are not intended as a permanent archive.</p>
      <h2>5. Service providers and processing</h2>
      <p>Hashee Lab relies on infrastructure and service providers for authentication, database storage, hosting and AI-assisted features. Information necessary to fulfil a request may be processed by those providers. Their processing is subject to their own terms and privacy documentation.</p>
      <h2>6. Storage and security</h2>
      <p>Account data and saved workspace information are stored using access controls intended to restrict records to their account owner. No internet service can guarantee absolute security. Keep your sign-in credentials private and contact the service team if you suspect unauthorised access.</p>
      <h2>7. Retention and your choices</h2>
      <p>Saved profile information, preferences and conversations are retained to provide account features until they are changed or deleted, or the account is removed through an available account-management process. You can edit profile information and workspace preferences in the app. Chat history can be managed from the AI Chat Room.</p>
      <h2>8. Children and age requirements</h2>
      <p>Hashee Lab accounts are intended for users aged 13 or older. Users under the age of majority in their location should use the service with any supervision required by local law.</p>
      <h2>9. Changes and contact</h2>
      <p>This policy may be updated as the service changes. The current version will be published on this page. For privacy questions or requests, use the contact channel made available by the service operator.</p>
      <p className="legal-related">See also the <Link to="/terms">Terms and Conditions</Link>.</p>
    </article>
  </>;
}

export function TermsAndConditions() {
  return <>
    <PageHeader eyebrow="LEGAL / SERVICE TERMS" title="Terms and conditions" description="Conditions governing access to and use of Hashee Lab."/>
    <article className="legal-document">
      <p className="legal-updated">Effective date: 19 December 2026</p>
      <h2>1. Acceptance of these terms</h2>
      <p>By accessing or using Hashee Lab, you agree to these Terms and Conditions and the <Link to="/privacy">Privacy Policy</Link>. If you do not agree, do not use the service. These terms apply to guest and registered use.</p>
      <h2>2. The service</h2>
      <p>Hashee Lab provides scientific and educational tools, calculators, reference material and AI-assisted features. Features may change, be unavailable, or be limited from time to time. We do not guarantee uninterrupted availability or that every feature will be suitable for every purpose.</p>
      <h2>3. Accounts and security</h2>
      <p>You are responsible for the accuracy of information you provide and for maintaining the confidentiality of your account credentials. You must not impersonate another person, attempt to access another user's data, or use the service in a way that compromises its security or operation.</p>
      <h2>4. Scientific and AI-generated information</h2>
      <p>Calculations, explanations, generated content and reference outputs are provided for informational and educational purposes. AI-generated content can be incomplete or incorrect. Independently verify important results, assumptions, citations and safety-critical conclusions before relying on them. The service is not a substitute for qualified professional judgement, laboratory protocols or institutional safety procedures.</p>
      <h2>5. Acceptable use</h2>
      <p>You must not use the service for unlawful activity, to infringe another person's rights, to distribute malicious code, to interfere with the service, or to circumvent access controls. You must not submit content that you are not authorised to use or disclose.</p>
      <h2>6. Your content and service materials</h2>
      <p>You retain rights you hold in content you submit. You grant the service the limited permission needed to process, store and display that content to provide the features you request. The service interface, branding and underlying software remain protected by applicable intellectual-property laws.</p>
      <h2>7. Third-party services</h2>
      <p>Authentication, hosting, database and AI features may depend on third-party providers. Their services may be governed by separate terms and may experience outages or changes outside the service operator's control.</p>
      <h2>8. Disclaimer and limitation</h2>
      <p>To the extent permitted by applicable law, the service is provided on an “as is” and “as available” basis without warranties not expressly stated. To the extent permitted by law, the service operator is not liable for indirect or consequential losses arising from use of the service. Nothing in these terms excludes liability that cannot legally be excluded.</p>
      <h2>9. Suspension and changes</h2>
      <p>Access may be restricted where reasonably necessary to protect users, the service or comply with law. These terms may be updated; continued use after updated terms take effect constitutes acceptance where permitted by applicable law.</p>
      <h2>10. Governing law</h2>
      <p>Applicable consumer and other mandatory laws continue to apply. Where a governing law or dispute-resolution process is required, it will be determined by the service operator's applicable legal jurisdiction and communicated through the service.</p>
      <p className="legal-related">Read the <Link to="/privacy">Privacy Policy</Link> for details about data handling.</p>
    </article>
  </>;
}
