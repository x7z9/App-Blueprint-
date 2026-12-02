import type { Intake } from "@/lib/domain/types";

/**
 * Wizard step model.
 *
 * Steps are conditional: a public portfolio never sees the tenancy question,
 * and a project with no payments never sees payment auth depth. Keeping this
 * logic in one pure module makes it testable and shared by client and server.
 */

export interface WizardStep {
  id: string;
  title: string;
  description: string;
  fields: (keyof Intake)[];
  /** If false, the step is skipped for the current answers. */
  applies: (draft: Intake) => boolean;
}

export const WIZARD_STEPS: WizardStep[] = [
  {
    id: "category",
    title: "What are you building?",
    description: "The category selects the role model, journeys, data entities, and threat register.",
    fields: ["categoryId"],
    applies: () => true,
  },
  {
    id: "product",
    title: "Name and purpose",
    description: "One sentence is enough. It becomes the north star for every generated requirement.",
    fields: ["productName", "oneLiner"],
    applies: () => true,
  },
  {
    id: "shape",
    title: "Delivery shape",
    description: "Surface, stage, team size, and budget change the architecture and the estimate.",
    fields: ["platform", "stage", "teamShape", "scaleTarget", "budgetBand"],
    applies: () => true,
  },
  {
    id: "access",
    title: "Accounts and tenancy",
    description: "How users sign in, and whether one deployment serves many customers.",
    fields: ["authMethods", "tenancy"],
    applies: (draft) => draft.categoryId !== "portfolio",
  },
  {
    id: "data",
    title: "Data sensitivity",
    description: "This drives the assurance level. Regulated data is not a checkbox — it changes the whole plan.",
    fields: ["dataSensitivity", "compliance"],
    applies: () => true,
  },
  {
    id: "commerce",
    title: "Money movement",
    description: "Payments add correctness obligations: idempotency, reconciliation, and PCI scope.",
    fields: ["payments"],
    applies: (draft) => !["portfolio", "content-platform"].includes(draft.categoryId),
  },
  {
    id: "scope",
    title: "Scope",
    description: "What must exist on day one, what integrates with it, and what is explicitly out.",
    fields: ["mustHaveFeatures", "integrations", "outOfScope", "notes"],
    applies: () => true,
  },
  {
    id: "review",
    title: "Review and generate",
    description: "Check the risk drivers and any contradictions before generating.",
    fields: [],
    applies: () => true,
  },
];

/** Every intake field the wizard can ask about, in question order. */
export const WIZARD_FIELDS: (keyof Intake)[] = WIZARD_STEPS.flatMap((step) => step.fields);

/**
 * Every field on `Intake`, listed so a test can prove the wizard can reach it.
 * A field the user cannot edit is a field the generator guesses at.
 */
export const INTAKE_FIELD_COVERAGE: readonly (keyof Intake)[] = [
  "categoryId", "platform", "stage", "productName", "oneLiner", "tenancy",
  "payments", "authMethods", "dataSensitivity", "compliance", "scaleTarget",
  "teamShape", "budgetBand", "integrations", "mustHaveFeatures", "outOfScope", "notes",
];

export function applicableSteps(draft: Intake): WizardStep[] {
  return WIZARD_STEPS.filter((step) => step.applies(draft));
}

/**
 * Number of questions the user will actually be asked, for the given answers.
 * Derived, never hand-counted: a step that disappears for a portfolio must not
 * still be advertised on the landing page.
 */
export function questionCount(draft: Intake): number {
  return applicableSteps(draft).reduce((total, step) => total + step.fields.length, 0);
}

export function stepIndexFor(id: string): number {
  const index = WIZARD_STEPS.findIndex((s) => s.id === id);
  return index === -1 ? 0 : index;
}

export function nextStep(draft: Intake, currentId: string): WizardStep | null {
  const steps = applicableSteps(draft);
  const index = steps.findIndex((s) => s.id === currentId);
  return index === -1 ? (steps[0] ?? null) : (steps[index + 1] ?? null);
}

export function previousStep(draft: Intake, currentId: string): WizardStep | null {
  const steps = applicableSteps(draft);
  const index = steps.findIndex((s) => s.id === currentId);
  return index <= 0 ? null : (steps[index - 1] ?? null);
}
