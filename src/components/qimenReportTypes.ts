// These are the portions of a saved report that the views consume. Old reports
// can omit newer analyses even when today's engine always computes them.
import type { buildCaseReading } from "../qimenCaseReading.js";
import type { assessJobCompound } from "../qimenJobCompound.js";
import type { buildModernStudy, resolveModernRoles } from "../qimenModern.js";
import type { analyzeAdversePatterns } from "../qimenAdverse.js";
import type { analyzeQimenTiming } from "../qimenTiming.js";
import type { assessQimenRule } from "../qimenRuleAssessment.js";
import type { emptyIndependentReading } from "../qimenIndependent.js";
import type { QuestionResults } from "./QimenQuestionFeedback.tsx";

export type Timing = ReturnType<typeof analyzeQimenTiming>;
// Questions about one outcome omit the sections for other outcomes.
type FullReading = ReturnType<typeof buildCaseReading>;
type Debt = FullReading["debt"];
type Partner = FullReading["partner"];
export interface CaseReading {
  synthesis?: FullReading["synthesis"];
  debt?: Omit<Debt, "amount"> & Partial<Pick<Debt, "amount">>;
  partner?: Omit<Partner, "benefit" | "profit"> &
    Partial<Pick<Partner, "benefit" | "profit">>;
}
type JobCompound = ReturnType<typeof assessJobCompound>;
export type Source = {
  sectionId: string;
  printedPages: number[];
  pdfPages: number[];
};
export interface Compound {
  id: string;
  label: string;
  met: boolean | null;
  boundary: string;
  sharedWith?: string;
  sharedNote?: string;
  sourceRefs?: Source[];
  alternative?: JobCompound["alternative"];
  subjectProof?: JobCompound["subjectProof"];
  cautions?: string[];
  parts: {
    id: string;
    label: string;
    met: boolean | null;
    facts: string[];
    sourceRefs?: Source[];
  }[];
  matches: { names: string[]; facts: string[]; sourceRefs: Source[] }[];
  blocked: { names: string[]; reasons: string[]; sourceRefs?: Source[] }[];
}

type GeneratedStudy = ReturnType<typeof buildModernStudy>;
type Classified = Extract<GeneratedStudy, { reading: unknown }>;
type Stem = GeneratedStudy["states"]["palaces"][number]["stems"][number];
type IdentityStem = Pick<Stem, "monthLife" | "branchStates"> & {
  stem: string;
  element: string;
  monthState: string;
};
export type Study = Pick<
  GeneratedStudy,
  "scope" | "reference" | "status" | "patterns" | "conditions" | "relations"
> &
  Partial<
    Pick<Classified, "roleContext" | "protocol" | "boundary" | "timing">
  > & {
    reading?: CaseReading & { compounds: Compound[] };
    roles: ReturnType<typeof resolveModernRoles>;
    adverse?: ReturnType<typeof analyzeAdversePatterns>;
    states: GeneratedStudy["states"] & {
      identities?: {
        roleLabel: string;
        palaceName: string;
        monthBranch: string;
        note: string;
        real: IdentityStem;
        position: IdentityStem;
        sourceIds: string[];
      }[];
    };
  };

type Assessment = ReturnType<typeof assessQimenRule>;
type Scoped = Extract<Assessment, { locationScope: object }>;
export type RuleAssessment = Pick<
  Assessment,
  "version" | "issued" | "boundary"
> & {
  locationScope?: Scoped["locationScope"];
  gates: { reason: string }[];
  forecast?: Scoped["forecast"] & {
    eventDefinition?: string;
    interpretationNote?: string;
  };
};

type IndependentReading = Omit<
  ReturnType<typeof emptyIndependentReading>,
  "answers"
> & {
  importedAt: string;
  afterFeedback: boolean;
  answers: {
    index: number;
    question: string;
    outcome: string;
    reason: string;
    sources: string[];
    timing: { status: string; from: string; to: string; reason: string };
    baseline: { outcome: string; reason: string };
    actionChange: { status: string; note: string };
  }[];
};
type Feedback = {
  result: string;
  timing: string;
  actual: string;
  questionResults?: QuestionResults;
};
export interface SavedRecord {
  report: {
    createdAt: string;
    caseInfo: { purpose: string; deadline: string };
    questions: {
      index: number;
      question: string;
      successCriterion?: string;
      ruleAssessment?: RuleAssessment;
    }[];
  };
  seal?: { legacy: boolean; sealedAt: string };
  events?: {
    type: string;
    seq: number;
    at: string;
    hash: string;
    payload: { feedback?: Feedback; reading?: IndependentReading };
  }[];
  feedback?: Feedback;
  readings?: IndependentReading[];
}
