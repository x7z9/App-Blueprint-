import { commonThreats, defineCategory, endUser, platformOps, provider, support, timestamps } from "./base";
import { commonSystemEntities, entity, f, screen, stdTimestamps, userTable } from "./_helpers";

/* -------------------------------------------------------------------------- */
/* Content publishing / CMS                                                    */
/* -------------------------------------------------------------------------- */

export const contentPlatform = defineCategory({
  id: "content-platform",
  name: "Content platform / publication",
  group: "Media",
  tagline: "Editorial workflow, publishing, and discovery",
  summary:
    "A publishing product where SEO, editorial control, and delivery speed dominate. The failure modes are broken permalinks after a redesign, unauthorised publishing, and Core Web Vitals regressions under ad or embed weight.",
  typicalScale: "Hundreds of editors; millions of anonymous readers",
  defaultPlatform: "web",
  featureHints: ["seo", "media", "search", "rbac", "audit-log", "cache", "accessibility"],
  roles: [
    { ...endUser, id: "subscriber", name: "Subscriber", permissions: ["article:read.premium", "comment:create.verified", "newsletter:opt-in"] },
    { id: "author", name: "Author", description: "Writes drafts and submits for review; cannot publish.", permissions: ["draft:create.own", "draft:update.own", "media:upload.own", "draft:submit"] },
    { id: "editor", name: "Editor", description: "Edits any draft, approves publication, and owns taxonomy.", permissions: ["draft:edit.any", "article:publish", "taxonomy:manage", "author:assign"] },
    { id: "seo-lead", name: "SEO and analytics lead", description: "Owns metadata, redirects, and sitemap hygiene.", permissions: ["metadata:manage", "redirect:manage", "sitemap:manage", "report:read"] },
    { id: "admin", name: "Administrator", description: "Manages staff, templates, and integrations.", permissions: ["user:manage", "template:manage", "integration:manage", "audit:read"] },
    support,
    platformOps,
  ],
  journeys: [
    {
      id: "j-workflow",
      name: "Draft to publish",
      goal: "An article moves through review with no accidental publication.",
      steps: [
        { actor: "Author", action: "Writes a draft with images and metadata", systemResponse: "Autosave with version history; alt text required before submission" },
        { actor: "Editor", action: "Reviews and requests changes", systemResponse: "Comments anchored to content blocks; author notified once per batch" },
        { actor: "Editor", action: "Schedules publication", systemResponse: "Publication is server-timed; preview links are tokenised and expiring" },
        { actor: "System", action: "Publishes and invalidates caches", systemResponse: "Sitemap updated, CDN purged, and canonical URL verified" },
      ],
    },
    {
      id: "j-redesign",
      name: "URL migration",
      goal: "An information-architecture change preserves search rankings.",
      steps: [
        { actor: "SEO lead", action: "Defines the mapping from old to new slugs", systemResponse: "Mapping table validated for chains and loops" },
        { actor: "System", action: "Serves 301 redirects for legacy paths", systemResponse: "Redirect chains collapsed; 404 rate monitored" },
        { actor: "SEO lead", action: "Verifies sitemap and canonical tags", systemResponse: "Automated crawl check reports mismatches before launch" },
      ],
    },
  ],
  entities: [
    userTable(),
    entity("articles", "Article", "Versioned editorial content with explicit workflow states.", [
      f("id", "uuid"),
      f("slug", "string(160)", "unique per locale", { indexed: true }),
      f("locale", "char(5)", "BCP-47", { indexed: true }),
      f("title", "string(200)"),
      f("status", "enum(draft, in_review, scheduled, published, archived)", undefined, { indexed: true }),
      f("authorId", "uuid", undefined, { indexed: true }),
      f("body", "jsonb", "block-based content, validated to a schema"),
      f("publishedAt", "timestamptz | null", undefined, { indexed: true }),
      f("canonicalUrl", "string(300)"),
      f("revision", "integer", "optimistic concurrency"),
      ...stdTimestamps,
    ], [{ to: "revisions", type: "1:N" }, { to: "media", type: "1:N" }]),
    entity("revisions", "Revision", "Immutable snapshot of an article at save or publish time.", [
      f("id", "uuid"),
      f("articleId", "uuid", undefined, { indexed: true }),
      f("revisionNumber", "integer"),
      f("snapshot", "jsonb"),
      f("createdById", "uuid"),
      f("createdAt", "timestamptz"),
    ], [{ to: "articles", type: "N:1" }]),
    entity("media", "MediaAsset", "Image with required alt text, dimensions, and generated renditions.", [
      f("id", "uuid"),
      f("storageKey", "string(200)"),
      f("altText", "string(200)", "required; validated on insert"),
      f("width", "integer"),
      f("height", "integer"),
      f("credit", "string(200)", "licence attribution"),
      f("renditions", "jsonb", "responsive sizes and formats"),
      ...stdTimestamps,
    ]),
    entity("redirects", "Redirect", "Legacy path to new path mapping with chain detection.", [
      f("id", "uuid"),
      f("fromPath", "string(300)", "unique", { indexed: true }),
      f("toPath", "string(300)"),
      f("statusCode", "smallint", "301 or 308"),
      f("createdAt", "timestamptz"),
    ]),
    entity("taxonomy_terms", "TaxonomyTerm", "Category or tag with ordering and descriptions.", [
      f("id", "uuid"),
      f("kind", "enum(category, tag)"),
      f("slug", "string(120)", "unique per kind", { indexed: true }),
      f("name", "string(120)"),
      f("description", "text"),
    ]),
    ...commonSystemEntities,
  ],
  screens: [
    screen("s-home", "Home page", "/", "Lead story, curated modules, and newsletter capture.", ["anonymous", "subscriber"], ["loading", "ready", "stale-cache"]),
    screen("s-article", "Article", "/[section]/[slug]", "Reading experience with permalink, citations, and related content.", ["anonymous", "subscriber"], ["ready", "paywalled", "archived", "not-found"]),
    screen("s-section", "Section index", "/[section]", "Paginated list with canonical sequencing.", ["anonymous"]),
    screen("s-search", "Search", "/search", "Relevance search over published content.", ["anonymous"]),
    screen("s-editor", "Editor", "/cms/articles/[id]", "Block editor with metadata, SEO, and preview.", ["author", "editor"], ["draft", "autosaving", "validation-error", "conflict"]),
    screen("s-review", "Review queue", "/cms/review", "Drafts awaiting editorial decision.", ["editor", "seo-lead"]),
    screen("s-redirects", "Redirect manager", "/cms/redirects", "Mapping table with chain and loop validation.", ["seo-lead", "admin"]),
  ],
  businessRules: [
    "Only editors may publish; authors cannot publish their own work.",
    "Publishing requires alt text on every image and an SEO title and description within limits.",
    "Published slugs are immutable; changes create a redirect automatically and record the change.",
    "Preview links are signed, expiring, and scoped to the draft version they were created for.",
    "Cache invalidation follows publication; stale content beyond 60 seconds is treated as an incident.",
    "Paywalled content is never sent to anonymous clients in full, even when hidden in CSS.",
    "Every revision is retained for the configured retention window and restored through an audited action.",
  ],
  integrations: [
    "CDN with purge-on-publish and image transformation",
    "Search index synchronised on publication events",
    "Newsletter platform with double opt-in",
    "Structured data validation and sitemap pings",
    "Analytics with consent mode and no PII",
  ],
  edgeCases: [
    "A scheduled article publishes while the editor is editing it: the schedule is version-pinned and the editor is warned on conflict.",
    "Media deleted while referenced by a live article: deletion blocked with reference count and replacement flow.",
    "Redirect loop introduced by a bulk import: validation rejects it before save.",
    "Ad blocker prevents analytics: editorial metrics have a fallback signal and never gate core reading.",
  ],
  metrics: [
    { name: "Core Web Vitals (article)", target: "LCP < 2.5 s, INP < 200 ms, CLS < 0.1 at p75", source: "RUM field data" },
    { name: "Publication error rate", target: "< 0.1% of publications needing manual repair", source: "publish job logs" },
    { name: "404 rate", target: "< 0.5% of pageviews", source: "edge logs" },
  ],
  threats: [
    ...commonThreats,
    {
      id: "T-CONTENT-EDIT",
      stride: "Tampering",
      asset: "Published content",
      threat: "A compromised author account publishes malware links or defacement.",
      control: "Role separation between author and publisher, MFA for editors, review of external links, and instant unpublish with audit trail.",
      asvs: "V8 Authorization",
      severity: "high",
    },
    {
      id: "T-STALE-CACHE",
      stride: "Information disclosure",
      asset: "Unpublished drafts",
      threat: "Cache misconfiguration serves a draft or paywalled article to anonymous users.",
      control: "Draft responses marked no-store, cache keys include publication state, and automated tests assert anonymous access rules.",
      asvs: "V1.12 Sensitive Data Protection",
      severity: "high",
    },
  ],
  complianceNotes: [
    "Cookie consent for analytics and ads must be jurisdiction-aware and cannot pre-tick.",
    "Accessibility: reading experience must meet WCAG 2.2 AA; captions and transcripts for video.",
    "Editorial corrections policy: post-publication corrections should be visible and dated.",
  ],
});

/* -------------------------------------------------------------------------- */
/* Portfolio / business website                                                */
/* -------------------------------------------------------------------------- */

export const portfolio = defineCategory({
  id: "portfolio",
  name: "Portfolio / business website",
  group: "Marketing",
  tagline: "Brochure site with a contact pipeline",
  summary:
    "A focused marketing site for a person or small business. Scope discipline matters: static-first delivery, excellent Core Web Vitals, accessible forms, and a spam-resistant contact path. It should not become a CMS with a database it does not need.",
  typicalScale: "Traffic in the thousands per month; occasional press spikes",
  defaultPlatform: "web",
  featureHints: ["seo", "accessibility", "forms", "analytics"],
  roles: [
    { id: "visitor", name: "Visitor", description: "Unauthenticated reader or prospective client.", permissions: ["page:read", "contact:submit"] },
    { id: "owner", name: "Site owner", description: "Updates content and reviews enquiries. Often the same person as the developer.", permissions: ["content:update", "enquiry:read", "settings:update"] },
    { id: "agency-editor", name: "Agency editor", description: "External contractor with content-only access, time-limited.", permissions: ["content:update", "media:manage"] },
  ],
  journeys: [
    {
      id: "j-evaluate",
      name: "Evaluate and enquire",
      goal: "A prospect understands the offer and sends a credible enquiry.",
      steps: [
        { actor: "Visitor", action: "Lands on the home page from search", systemResponse: "Static HTML with correct metadata and structured data renders fast before hydration" },
        { actor: "Visitor", action: "Reads case studies", systemResponse: "Images lazy-load with fixed dimensions; no layout shift" },
        { actor: "Visitor", action: "Submits the contact form", systemResponse: "Server-side validation, honeypot plus timing check, and rate limiting" },
        { actor: "Owner", action: "Receives the enquiry", systemResponse: "Email delivered with reply-to set; stored with a deletion date" },
      ],
    },
    {
      id: "j-update",
      name: "Publish a new case study",
      goal: "The owner adds work without breaking the design system.",
      steps: [
        { actor: "Owner", action: "Adds a case study from the CMS", systemResponse: "Schema-validated fields; required alt text and summary" },
        { actor: "System", action: "Rebuilds and invalidates caches", systemResponse: "Preview deploy reviewed before production promotion" },
      ],
    },
  ],
  entities: [
    entity("pages", "Page", "Static marketing page with content blocks.", [
      f("id", "uuid"),
      f("slug", "string(120)", "unique", { indexed: true }),
      f("title", "string(120)"),
      f("seoDescription", "string(160)"),
      f("blocks", "jsonb", "schema-validated content blocks"),
      f("publishedAt", "timestamptz | null"),
      ...stdTimestamps,
    ]),
    entity("case_studies", "CaseStudy", "Project write-up with results and media.", [
      f("id", "uuid"),
      f("slug", "string(120)", "unique", { indexed: true }),
      f("title", "string(160)"),
      f("summary", "string(300)"),
      f("body", "jsonb"),
      f("coverMediaId", "uuid | null"),
      f("results", "jsonb", "labelled claims; no invented metrics"),
      ...stdTimestamps,
    ]),
    entity("enquiries", "Enquiry", "Contact submission retained for a short, defined period.", [
      f("id", "uuid"),
      f("name", "string(120)", undefined, { sensitive: true }),
      f("email", "citext", undefined, { sensitive: true }),
      f("message", "text", undefined, { sensitive: true }),
      f("source", "string(120)", "page and campaign"),
      f("spamScore", "numeric(4,2)"),
      f("purgeAfter", "date", "deletion date enforced by a job", { indexed: true }),
      f("createdAt", "timestamptz"),
    ]),
    ...commonSystemEntities,
  ],
  screens: [
    screen("s-home", "Home", "/", "Value proposition, proof, and primary call to action.", ["visitor"], ["ready"]),
    screen("s-work", "Work index", "/work", "Case study grid with filters.", ["visitor"]),
    screen("s-case", "Case study", "/work/[slug]", "Narrative, process, outcomes, and next step.", ["visitor"]),
    screen("s-about", "About", "/about", "Credibility, team, and contact details.", ["visitor"]),
    screen("s-contact", "Contact", "/contact", "Enquiry form with validation and confirmation.", ["visitor"], ["idle", "invalid", "rate-limited", "sent", "server-error"]),
    screen("s-admin", "Content admin", "/admin", "Edit pages and case studies, review enquiries.", ["owner", "agency-editor"]),
  ],
  businessRules: [
    "Pages are statically generated and revalidated on publish; no per-request database read on the public site.",
    "Contact submissions are rate-limited per IP hash and require a human-timing signal; failures are logged without the message body.",
    "Enquiries are purged automatically after the retention window (default 180 days).",
    "External links open with rel=noopener and are checked for rot monthly.",
    "The site works without JavaScript for all core reading and contact paths.",
  ],
  integrations: [
    "Email delivery for enquiries with SPF, DKIM, and DMARC",
    "Privacy-friendly analytics with no cookies where possible",
    "Form spam protection that does not rely on a third-party CAPTCHA by default",
    "Structured data for organisation and person profiles",
  ],
  edgeCases: [
    "Email provider outage: enquiry is stored and retried, and the visitor sees a success state only after durable storage.",
    "Spam wave on the contact form: honeypot, timing, rate limit, and a moderation queue rather than silent drops.",
    "Owner edits content while a preview deploy is open: preview is pinned to a commit.",
  ],
  metrics: [
    { name: "Lighthouse performance", target: ">= 95 mobile on the home page", source: "CI Lighthouse run" },
    { name: "Contact completion", target: "> 60% of form starts", source: "analytics" },
    { name: "Enquiry response time", target: "< 2 business days", source: "inbox discipline" },
  ],
  threats: [
    ...commonThreats,
    {
      id: "T-SPAM",
      stride: "Denial of service",
      asset: "Contact inbox",
      threat: "Automated spam and phishing submissions flood the owner's inbox.",
      control: "Rate limiting, honeypot with accessible hiding, timing checks, content scoring, and a moderation queue.",
      asvs: "V2 Validation and Business Logic",
      severity: "moderate",
    },
  ],
  complianceNotes: [
    "Privacy notice is mandatory if any personal data is collected; keep it short and specific.",
    "Analytics must be consent-aware under GDPR/ePrivacy; prefer cookieless measurement.",
    "Accessibility is a legal requirement in many markets; treat WCAG 2.2 AA as the baseline.",
  ],
});
