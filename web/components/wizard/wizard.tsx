"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  CircleAlert,
  CreditCard,
  Database,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  Loader2,
  Lock,
  MessagesSquare,
  Palette,
  ServerCog,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { categories } from "@/lib/domain/categories";
import { validateIntake, LIMITS } from "@/lib/domain/validation";
import { assessRisk } from "@/lib/domain/risk";
import { applicableSteps, nextStep, previousStep, type WizardStep } from "@/lib/domain/wizard";
import { IS_STATIC } from "@/lib/deployment";
import { generateBlueprint } from "@/lib/generator";
import {
  APP_STAGES,
  AUTH_METHODS,
  BUDGET_BANDS,
  COMPLIANCE_REGIMES,
  DATA_SENSITIVITIES,
  PAYMENTS,
  PLATFORMS,
  SCALE_TARGETS,
  TEAM_SHAPES,
  TENANCIES,
  type ComplianceRegime,
  type AuthMethod,
  type Intake,
} from "@/lib/domain/types";
import { AUTH_LABEL, COMPLIANCE_LABEL, PAYMENT_LABEL, SENSITIVITY_LABEL } from "@/lib/ui/format";
import { cn } from "@/lib/ui/cn";
import { Badge, RiskBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";
import { OptionGrid } from "@/components/wizard/option-grid";
import { TagInput } from "@/components/wizard/tag-input";

type IconComponent = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;

const MessageSquareIcon: IconComponent = MessagesSquare;

const CATEGORY_ICONS: Record<string, IconComponent> = {
  saas: Layers,
  ecommerce: ShoppingBag,
  marketplace: Store,
  crm: Users,
  erp: Building2,
  "project-management": BriefcaseBusiness,
  "analytics-dashboard": Database,
  healthcare: HeartPulse,
  lms: GraduationCap,
  booking: MessageSquareIcon,
  fintech: Landmark,
  social: MessagesSquare,
  "ai-app": Sparkles,
  "content-platform": ServerCog,
  portfolio: Palette,
};


const STORAGE_KEY = "blueprint-draft-v1";

const EMPTY_DRAFT: Intake = {
  categoryId: "saas",
  platform: "web",
  stage: "mvp",
  productName: "",
  oneLiner: "",
  tenancy: "multi-tenant",
  payments: "none",
  authMethods: ["email-password"],
  dataSensitivity: "personal",
  compliance: [],
  scaleTarget: "small",
  teamShape: "small-team",
  budgetBand: "moderate",
  integrations: [],
  mustHaveFeatures: [],
  outOfScope: [],
  notes: "",
};

export function Wizard() {
  const router = useRouter();
  const [draft, setDraft] = useState<Intake>(EMPTY_DRAFT);
  const [hydrated, setHydrated] = useState(false);
  const [stepId, setStepId] = useState<string>("category");
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<{ path: string; message: string }[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mountedRef = useRef(false);

  // Restore the draft once on mount. Existing drafts win over the URL hint.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<Intake>;
        setDraft((current) => ({ ...current, ...parsed, categoryId: parsed.categoryId ?? current.categoryId }));
      }
    } catch {
      /* corrupt draft: start clean */
    }
    setHydrated(true);
    mountedRef.current = true;
  }, []);

  // Persist with a light debounce so typing does not thrash storage.
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
      } catch {
        /* storage full or blocked: autosave is best-effort */
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);

  // Seed the category from `?category=` on first load. Done after hydration so
  // the page stays static (a CDN build has no server to read searchParams).
  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("category");
    if (!requested || !categories.some((c) => c.id === requested)) return;
    setDraft((current) =>
      // Only prefill when the user has not chosen anything yet, so a stored
      // draft is never silently overwritten.
      current.categoryId === "" ? { ...current, categoryId: requested } : current,
    );
  }, [hydrated]);

  const steps = useMemo(() => applicableSteps(draft), [draft]);
  const currentStep = useMemo<WizardStep>(() => steps.find((s) => s.id === stepId) ?? steps[0]!, [steps, stepId]);
  const currentIndex = steps.findIndex((s) => s.id === currentStep.id);

  const category = categories.find((c) => c.id === draft.categoryId);
  const risk = useMemo(() => assessRisk(draft), [draft]);
  const validation = useMemo(() => validateIntake(draft), [draft]);

  const fieldErrors = useMemo(() => {
    const map = new Map<string, string>();
    for (const issue of serverErrors) map.set(issue.path, issue.message);
    if (!validation.ok) {
      for (const issue of validation.issues) {
        // Only surface local validation once a field has been touched, to avoid
        // shouting at a user who has not typed anything yet.
        if (touched[issue.path] && !map.has(issue.path)) map.set(issue.path, issue.message);
      }
    }
    return map;
  }, [serverErrors, validation, touched]);

  const set = useCallback(<K extends keyof Intake>(key: K, value: Intake[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setTouched((t) => ({ ...t, [key]: true }));
    setServerErrors((errors) => errors.filter((e) => e.path !== key));
  }, []);

  function focusHeading(): void {
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }

  function goNext(): void {
    const nxt = nextStep(draft, currentStep.id);
    if (!nxt) return;
    setStepId(nxt.id);
    focusHeading();
  }

  function goBack(): void {
    const prev = previousStep(draft, currentStep.id);
    if (!prev) return;
    setStepId(prev.id);
    focusHeading();
  }

  const stepValid = useMemo(() => {
    const issues = validateIntake(draft).issues;
    if (issues.length === 0) return true;
    return !issues.some((i) => currentStep.fields.includes(i.path as keyof Intake));
  }, [draft, currentStep]);

  async function submit(): Promise<void> {
    setSubmitting(true);
    setSubmitError(null);
    setServerErrors([]);
    try {
      // Static (CDN) build: there is no server to POST to, but the generator is
      // a pure function, so run it here. The blueprint is handed to the viewer
      // through sessionStorage instead of a database. Nothing is persisted and
      // no share link is minted, because there is no one to mint it against.
      if (IS_STATIC) {
        const result = validateIntake(draft);
        if (!result.ok || !result.intake) {
          setServerErrors(result.issues);
          setSubmitError("Some answers need attention before generating.");
          const first = result.issues[0]?.path;
          const target = first ? steps.find((s) => s.fields.includes(first as keyof Intake)) : undefined;
          if (target) setStepId(target.id);
          return;
        }
        const blueprint = generateBlueprint(result.intake, { now: new Date().toISOString() });
        try {
          window.sessionStorage.setItem("blueprint:static", JSON.stringify(blueprint));
        } catch {
          setSubmitError("This browser blocked session storage, so the blueprint could not be opened.");
          return;
        }
        window.localStorage.removeItem(STORAGE_KEY);
        // The blueprint id is a deterministic hash of the intake, so it is a
        // stable, shareable-within-the-session key even without a database.
        router.push(`/blueprint/${blueprint.id}`);
        return;
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = (await response.json()) as
        | { shareId: string }
        | { error: { code: string; message: string; details?: { path: string; message: string }[] } };

      if (!response.ok || !("shareId" in payload)) {
        const details = "error" in payload ? payload.error.details : undefined;
        if (details) setServerErrors(details);
        setSubmitError("error" in payload ? payload.error.message : "Generation failed. Please try again.");
        const first = details?.[0]?.path;
        if (first) {
          const target = steps.find((s) => s.fields.includes(first as keyof Intake));
          if (target) setStepId(target.id);
        }
        return;
      }

      window.localStorage.removeItem(STORAGE_KEY);
      router.push(`/blueprint/${payload.shareId}`);
    } catch {
      setSubmitError("The server could not be reached. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const progress = ((currentIndex + 1) / steps.length) * 100;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between gap-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium" aria-label="Progress">
            {steps.map((step, index) => {
              const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "todo";
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (index <= currentIndex) {
                        setStepId(step.id);
                        focusHeading();
                      }
                    }}
                    disabled={index > currentIndex}
                    aria-current={state === "current" ? "step" : undefined}
                    className={cn(
                      "rounded-full px-2.5 py-1 transition-colors",
                      state === "current"
                        ? "bg-ink-900 text-ink-50 dark:bg-amber-400 dark:text-ink-950"
                        : state === "done"
                          ? "text-jade-700 hover:bg-jade-50 dark:text-jade-200 dark:hover:bg-jade-700/20"
                          : "text-[color:var(--text-subtle)]",
                    )}
                  >
                    {index + 1}. {step.title}
                  </button>
                </li>
              );
            })}
          </ol>
          <span className="hidden shrink-0 font-mono text-[11px] text-[color:var(--text-subtle)] sm:block">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[color:var(--surface-sunken)]">
          <div
            className="h-full rounded-full bg-amber-400 transition-[width] duration-300"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Blueprint progress"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
            {currentStep.title}
          </h1>
          <p className="mt-1 text-sm text-[color:var(--text-muted)]">{currentStep.description}</p>

          <div className="mt-6 space-y-5">
            {currentStep.id === "category" ? (
              <OptionGrid
                name="Application category"
                columns={3}
                value={draft.categoryId}
                onChange={(v) => {
                  const id = v as string;
                  const cat = categories.find((c) => c.id === id);
                  setDraft((current) => ({
                    ...current,
                    categoryId: id,
                    platform: cat?.defaultPlatform ?? current.platform,
                    tenancy: id === "portfolio" || id === "content-platform" ? "single-tenant" : current.tenancy,
                  }));
                  setTouched((t) => ({ ...t, categoryId: true }));
                }}
                options={categories.map((c) => {
                  const Icon = CATEGORY_ICONS[c.id] ?? Layers;
                  return { value: c.id, label: c.name, description: c.tagline, icon: <Icon className="h-4 w-4" /> };
                })}
              />
            ) : null}

            {currentStep.id === "product" ? (
              <>
                <Field id="productName" label="Product name" required error={fieldErrors.get("productName")} hint={`${draft.productName.length}/${LIMITS.productName} characters`}>
                  <input
                    id="productName"
                    className={inputClass}
                    value={draft.productName}
                    maxLength={LIMITS.productName}
                    onChange={(e) => set("productName", e.target.value)}
                    placeholder="e.g. Fieldnote"
                    autoComplete="off"
                  />
                </Field>
                <Field
                  id="oneLiner"
                  label="One sentence: who is it for and what job does it do?"
                  required
                  error={fieldErrors.get("oneLiner")}
                  hint="Concrete beats clever. This sentence anchors every generated requirement."
                >
                  <textarea
                    id="oneLiner"
                    className={textareaClass}
                    value={draft.oneLiner}
                    maxLength={LIMITS.oneLiner}
                    onChange={(e) => set("oneLiner", e.target.value)}
                    placeholder="A scheduling tool that lets independent physiotherapists manage home visits, invoices, and client notes in one place."
                  />
                </Field>
                <div className="flex items-center justify-between text-[11px] text-[color:var(--text-subtle)]">
                  <span>{draft.oneLiner.length}/{LIMITS.oneLiner}</span>
                  <span>{draft.oneLiner.length >= 60 ? "Good detail" : "Aim for at least 60 characters"}</span>
                </div>
              </>
            ) : null}

            {currentStep.id === "shape" ? (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium">Delivery surface</p>
                  <OptionGrid name="platform" columns={3} value={draft.platform} onChange={(v) => set("platform", v as Intake["platform"])} options={PLATFORMS.map((p) => ({ value: p, label: p === "web-and-mobile" ? "Web + mobile" : p === "web" ? "Web" : "Mobile", description: p === "web" ? "Browser-first, responsive" : p === "mobile" ? "iOS and Android" : "Both surfaces, shared domain" }))} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Where are you now?</p>
                  <OptionGrid name="stage" columns={2} value={draft.stage} onChange={(v) => set("stage", v as Intake["stage"])} options={APP_STAGES.map((s) => ({ value: s, label: { idea: "Idea", mvp: "Building an MVP", launched: "Launched", scaling: "Scaling" }[s], description: { idea: "Nothing built yet", mvp: "First version in progress", launched: "Real users today", scaling: "Growth is straining the build" }[s] }))} />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="teamShape" label="Team" required>
                    <select id="teamShape" className={selectClass} value={draft.teamShape} onChange={(e) => set("teamShape", e.target.value as Intake["teamShape"])}>
                      {TEAM_SHAPES.map((t) => <option key={t} value={t}>{t === "solo" ? "Solo" : t === "small-team" ? "Small team (2-8)" : "Multiple teams"}</option>)}
                    </select>
                  </Field>
                  <Field id="scaleTarget" label="Target scale" required>
                    <select id="scaleTarget" className={selectClass} value={draft.scaleTarget} onChange={(e) => set("scaleTarget", e.target.value as Intake["scaleTarget"])}>
                      {SCALE_TARGETS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field id="budgetBand" label="Budget band" required>
                    <select id="budgetBand" className={selectClass} value={draft.budgetBand} onChange={(e) => set("budgetBand", e.target.value as Intake["budgetBand"])}>
                      {BUDGET_BANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </Field>
                </div>
              </>
            ) : null}

            {currentStep.id === "access" ? (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium">How do users sign in? <span className="font-normal text-[color:var(--text-subtle)]">Select all that apply</span></p>
                  <OptionGrid
                    name="Authentication methods"
                    multiple
                    columns={2}
                    value={draft.authMethods}
                    onChange={(v) => set("authMethods", (v as string[]).length ? (v as AuthMethod[]) : ["email-password"])}
                    options={AUTH_METHODS.map((m) => ({ value: m, label: AUTH_LABEL[m] ?? m }))}
                  />
                  {fieldErrors.get("authMethods") ? <p role="alert" className="mt-2 text-xs font-medium text-rust-600 dark:text-rust-200">{fieldErrors.get("authMethods")}</p> : null}
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Tenancy</p>
                  <OptionGrid
                    name="Tenancy"
                    columns={1}
                    value={draft.tenancy}
                    onChange={(v) => set("tenancy", v as Intake["tenancy"])}
                    options={[
                      { value: "multi-tenant", label: "Multi-tenant", description: "One deployment serves many organisations; isolation bugs expose other customers." },
                      { value: "single-tenant", label: "Single tenant", description: "One organisation per deployment. Simpler isolation, higher hosting cost." },
                      { value: "personal-isolated", label: "Personal, isolated data", description: "Individuals with private records and no shared workspace." },
                    ]}
                  />
                  {fieldErrors.get("tenancy") ? <p role="alert" className="mt-2 text-xs font-medium text-rust-600 dark:text-rust-200">{fieldErrors.get("tenancy")}</p> : null}
                </div>
              </>
            ) : null}

            {currentStep.id === "data" ? (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium">What is the most sensitive data you hold?</p>
                  <OptionGrid
                    name="Data sensitivity"
                    columns={2}
                    value={draft.dataSensitivity}
                    onChange={(v) => set("dataSensitivity", v as Intake["dataSensitivity"])}
                    options={DATA_SENSITIVITIES.map((d) => ({ value: d, label: SENSITIVITY_LABEL[d] ?? d, description: { public: "Marketing content; no personal data", personal: "Names, emails, addresses, usage", sensitive: "Financial details, private messages, location", regulated: "Health, biometric, identity, children's data" }[d] }))}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Regimes that apply <span className="font-normal text-[color:var(--text-subtle)]">Select all that apply</span></p>
                  <OptionGrid
                    name="Compliance regimes"
                    multiple
                    columns={3}
                    value={draft.compliance}
                    onChange={(v) => set("compliance", v as ComplianceRegime[])}
                    options={COMPLIANCE_REGIMES.filter((r) => r !== "none").map((r) => ({ value: r, label: COMPLIANCE_LABEL[r] ?? r }))}
                  />
                  {fieldErrors.get("compliance") ? <p role="alert" className="mt-2 text-xs font-medium text-rust-600 dark:text-rust-200">{fieldErrors.get("compliance")}</p> : null}
                  <p className="mt-2 text-[11px] text-[color:var(--text-subtle)]">Not sure? Leave blank and the package will flag it as an open question rather than guess.</p>
                </div>
              </>
            ) : null}

            {currentStep.id === "commerce" ? (
              <OptionGrid
                name="Payment model"
                columns={2}
                value={draft.payments}
                onChange={(v) => set("payments", v as Intake["payments"])}
                options={PAYMENTS.map((p) => ({ value: p, label: PAYMENT_LABEL[p] ?? p, description: { none: "Free product or invoices handled elsewhere", "one-time": "Single purchases, deposits", subscriptions: "Recurring billing with seats or usage", "marketplace-payouts": "Split payments and seller payouts" }[p] }))}
              />
            ) : null}

            {currentStep.id === "scope" ? (
              <>
                <Field id="mustHaveFeatures" label="Must-have capabilities for the first release" hint="These become requirement blocks with their own acceptance criteria.">
                  <TagInput id="mustHaveFeatures" value={draft.mustHaveFeatures} onChange={(v) => set("mustHaveFeatures", v)} placeholder="e.g. bulk import, audit log, CSV export" />
                </Field>
                <Field id="integrations" label="Third-party integrations" hint="Each integration adds a failure mode and a credential to rotate.">
                  <TagInput id="integrations" value={draft.integrations} onChange={(v) => set("integrations", v)} placeholder="e.g. Stripe, SendGrid, Google Calendar" />
                </Field>
                <Field id="outOfScope" label="Explicitly out of scope" hint="Naming exclusions is how scope stays honest.">
                  <TagInput id="outOfScope" value={draft.outOfScope} onChange={(v) => set("outOfScope", v)} placeholder="e.g. native apps, multi-language" />
                </Field>
                <Field id="notes" label="Anything else the plan should respect" hint={`${draft.notes.length}/${LIMITS.notes} characters`}>
                  <textarea id="notes" className={textareaClass} value={draft.notes} maxLength={LIMITS.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Constraints, prior attempts, team skills, deadlines…" />
                </Field>
              </>
            ) : null}

            {currentStep.id === "review" ? (
              <ReviewPanel draft={draft} />
            ) : null}
          </div>

          {submitError ? (
            <div role="alert" className="mt-5 flex items-start gap-2 rounded-md border border-rust-200 bg-rust-50 px-3 py-2.5 text-sm text-rust-700 dark:border-rust-600 dark:bg-rust-600/20 dark:text-rust-100">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[color:var(--border)] pt-5">
            <Button variant="ghost" onClick={goBack} disabled={currentIndex === 0 || submitting}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
            </Button>
            {currentStep.id === "review" ? (
              <Button variant="accent" onClick={submit} loading={submitting} disabled={!validation.ok}>
                {submitting ? "Generating…" : "Generate blueprint"}
                {!submitting ? <Sparkles className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            ) : (
              <Button onClick={goNext} disabled={!stepValid || submitting}>
                Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {/* Live risk sidebar */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="surface-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Live risk</p>
              <RiskBadge tier={risk.tier} />
            </div>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {risk.score}<span className="text-base font-normal text-[color:var(--text-subtle)]">/100</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--surface-sunken)]">
              <div className="h-full rounded-full bg-gradient-to-r from-jade-400 via-amber-400 to-rust-500 transition-[width] duration-300" style={{ width: `${risk.score}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-[color:var(--text-muted)]">Target assurance: OWASP ASVS {risk.asvsLevel}</p>

            <ul className="mt-4 space-y-1.5">
              {risk.drivers.length === 0 ? <li className="text-[11px] text-[color:var(--text-subtle)]">No risk drivers yet.</li> : null}
              {risk.drivers.slice(0, 5).map((d) => (
                <li key={d.label} className="flex items-start justify-between gap-2 text-[11.5px]">
                  <span className="text-[color:var(--text-muted)]">{d.label}</span>
                  <span className="font-mono font-medium text-[color:var(--text)]">+{d.points}</span>
                </li>
              ))}
            </ul>

            {category ? (
              <div className="mt-4 border-t border-[color:var(--border)] pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Level of detail</p>
                <div className="flex flex-wrap gap-1">
                  <Badge tone="neutral">{category.roles.length} roles</Badge>
                  <Badge tone="neutral">{category.screens.length} screens</Badge>
                  <Badge tone="neutral">{category.threats.length} threats</Badge>
                </div>
              </div>
            ) : null}

            {!validation.ok ? (
              <div className="mt-4 border-t border-[color:var(--border)] pt-3">
                <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Lock className="h-3 w-3" aria-hidden="true" /> Before generating
                </p>
                <ul className="space-y-1 text-[11.5px] text-[color:var(--text-muted)]">
                  {validation.issues.slice(0, 4).map((i) => (
                    <li key={i.path} className="flex gap-1.5"><span aria-hidden="true">·</span>{i.message}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-1.5 border-t border-[color:var(--border)] pt-3 text-[11.5px] font-medium text-jade-700 dark:text-jade-200">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Ready to generate
              </p>
            )}
          </div>

          <div className="mt-3 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-3 text-[11px] leading-relaxed text-[color:var(--text-muted)]">
            Your draft is stored in this browser only. Generated blueprints are saved on the server behind an unguessable link.
          </div>
        </aside>
      </div>

      {!hydrated ? (
        <p className="sr-only" role="status">Restoring your draft…</p>
      ) : null}
      {submitting ? (
        <p className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-raised)] px-4 py-2 text-sm shadow-[var(--shadow-lift)]" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Assembling documents…
        </p>
      ) : null}
    </div>
  );
}

function ReviewPanel({ draft }: { draft: Intake }) {
  const validation = validateIntake(draft);
  const category = categories.find((c) => c.id === draft.categoryId);
  const risk = assessRisk(draft);

  return (
    <div className="space-y-4">
      {validation.issues.length > 0 ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-900/25">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <CircleAlert className="h-4 w-4" aria-hidden="true" /> {validation.issues.length} thing{validation.issues.length === 1 ? "" : "s"} to resolve
          </p>
          <ul className="mt-2 space-y-1 text-[13px] text-amber-800 dark:text-amber-100/90">
            {validation.issues.map((i) => (
              <li key={i.path} className="flex gap-2"><span aria-hidden="true">·</span>{i.message}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-md border border-jade-200 bg-jade-50 p-4 dark:border-jade-700 dark:bg-jade-700/20">
          <p className="flex items-center gap-2 text-sm font-semibold text-jade-700 dark:text-jade-100">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Consistent and ready
          </p>
          <p className="mt-1 text-[13px] text-jade-700/85 dark:text-jade-100/85">No contradictions detected. Generation takes under a second.</p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3">
        {[
          ["Product", draft.productName || "—"],
          ["Category", category?.name ?? "—"],
          ["Surface", draft.platform],
          ["Tenancy", draft.tenancy],
          ["Sensitivity", SENSITIVITY_LABEL[draft.dataSensitivity]],
          ["Payments", PAYMENT_LABEL[draft.payments]],
          ["Sign-in", draft.authMethods.map((a) => AUTH_LABEL[a]).join(", ") || "—"],
          ["Regimes", draft.compliance.length ? draft.compliance.map((c) => COMPLIANCE_LABEL[c]).join(", ") : "None declared"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-raised)] p-3">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">{k}</dt>
            <dd className="mt-1 text-[13px] font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Risk assessment</p>
          <RiskBadge tier={risk.tier} />
        </div>
        <ul className="mt-2 space-y-1 text-[12.5px] text-[color:var(--text-muted)]">
          {risk.drivers.map((d) => (
            <li key={d.label} className="flex justify-between gap-3">
              <span>{d.label}</span>
              <span className="font-mono">+{d.points}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
