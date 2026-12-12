import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { PageHeader } from '../components/ui'
import { ROUTE_METADATA } from '../lib/seoConfig'

export function PrivacyPolicy() {
  return (
    <>
      <SEO
        title={ROUTE_METADATA.privacy.title}
        description={ROUTE_METADATA.privacy.description}
        canonical={ROUTE_METADATA.privacy.canonicalPath}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: '/privacy' }]}
      />
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        intro="How Geotech collects, uses, and protects information submitted through our website and client portal."
      />
      <article className="container-page section">
        <div className="article-body">
          <p className="!mt-0 text-sm text-muted">Last updated: December 2026</p>

          <h2>1. Information We Collect</h2>
          <p>
            When you submit a project inquiry on our Start a Project form or communicate via a private conversation
            link, we collect the contact details you provide—such as your name, email address, phone or WhatsApp
            number, company name, project description, budget range, and any files you choose to attach.
          </p>

          <h2>2. How We Use Your Information</h2>
          <p>
            We use your information strictly to review your project request, prepare scopes and quotes, communicate
            with you through email or your private conversation thread, and deliver contracted engineering or security
            services. We do not sell, rent, or trade your personal data to third parties.
          </p>

          <h2>3. Private Conversation Links &amp; File Uploads</h2>
          <p>
            Each inquiry generates a private conversation URL protected by a high-entropy token. Anyone with that link
            can view and reply to the thread while it remains open, so treat the link as confidential. Uploaded
            attachments are stored in private, access-controlled storage and accessed via short-lived signed URLs.
          </p>

          <h2>4. Data Retention &amp; Security</h2>
          <p>
            We apply strict access controls, server-side rate limiting, encrypted transport (HTTPS), and row-level
            security policies to protect your records. You may request access to, correction of, or deletion of your
            inquiry data at any time by contacting us.
          </p>

          <h2>5. Contact</h2>
          <p>
            For privacy questions or data deletion requests, reach out via our{' '}
            <Link to="/contact" className="font-semibold text-accent underline underline-offset-4">
              Contact page
            </Link>
            .
          </p>
        </div>
      </article>
    </>
  )
}

export function TermsOfService() {
  return (
    <>
      <SEO
        title={ROUTE_METADATA.terms.title}
        description={ROUTE_METADATA.terms.description}
        canonical={ROUTE_METADATA.terms.canonicalPath}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Terms of Service', path: '/terms' }]}
      />
      <PageHeader
        eyebrow="Legal"
        title="Terms of Service"
        intro="Terms governing use of the Geotech website, published pricing estimates, and project inquiries."
      />
      <article className="container-page section">
        <div className="article-body">
          <p className="!mt-0 text-sm text-muted">Last updated: December 2026</p>

          <h2>1. Scope of Published Pricing</h2>
          <p>
            Prices listed on our Services pages (including starting-from and fixed-tier estimates) are provided for
            transparency and planning. Final project pricing, deliverables, and timelines are confirmed in a written
            proposal or statement of work after discovery.
          </p>

          <h2>2. Inquiries &amp; Confidentiality</h2>
          <p>
            Submitting an inquiry does not create a binding contract. Information shared during initial scoping is
            treated as confidential and used solely to evaluate and respond to your request.
          </p>

          <h2>3. Acceptable Use</h2>
          <p>
            You agree not to abuse, probe, or attempt to bypass rate limits, authentication, or access controls on this
            website or its APIs. Security assessments are performed only under explicit, written authorization.
          </p>

          <h2>4. Intellectual Property</h2>
          <p>
            All website content, branding, and original materials belong to Geotech (Nexyvon Technologies) unless
            otherwise stated. Client project ownership and licensing terms are governed by each project agreement.
          </p>

          <h2>5. Questions</h2>
          <p>
            If you have questions about these terms, please{' '}
            <Link to="/contact" className="font-semibold text-accent underline underline-offset-4">
              contact us
            </Link>
            .
          </p>
        </div>
      </article>
    </>
  )
}
