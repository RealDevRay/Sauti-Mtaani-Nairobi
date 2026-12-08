import { z } from "zod";
import { AGE_BANDS, GENDERS } from "./nairobi-wards";

export const registrationSchema = z.object({
  wardSlug: z.string().min(1, "Please select your ward"),
  ageBand: z.enum(AGE_BANDS as unknown as [string, ...string[]]),
  gender: z.enum(GENDERS as unknown as [string, ...string[]]),
  firstName: z
    .string()
    .max(60)
    .regex(/^[A-Za-z'’\-\s]*$/, "First name may only contain letters")
    .optional()
    .or(z.literal("")),
});

export const consentAckSchema = z.object({
  voterUuid: z.string().uuid(),
  consentVersion: z.string().min(1),
});

const choiceAnswer = z
  .object({
    questionId: z.string().uuid(),
    optionIds: z.array(z.string().uuid()).optional().default([]),
    otherText: z.string().max(200).optional(),
  })
  .strict();

const ratingAnswer = z
  .object({
    questionId: z.string().uuid(),
    ratingValue: z.number().int().min(1).max(5),
  })
  .strict();

const textAnswer = z
  .object({
    questionId: z.string().uuid(),
    textValue: z
      .string()
      .max(500, "Please keep your answer under 500 characters")
      .refine((s) => [...s].length <= 500, "Max 500 characters"),
  })
  .strict();

export const answerSchema = z.union([choiceAnswer, ratingAnswer, textAnswer]);

/** Public submission body — identity comes from the HttpOnly voter cookie only. */
export const submissionBodySchema = z.object({
  pollId: z.string().uuid(),
  // Coarse, privacy-limited browser signal components (never raw fingerprinting).
  browserSignal: z.object({
    uaFamily: z.string().max(40),
    screenClass: z.enum(["small", "medium", "large", "unknown"]),
    timezone: z.string().max(60),
    language: z.string().max(20),
  }),
  answers: z.array(answerSchema).min(1).max(50),
  receiptExists: z.boolean().optional(),
  /** National officeholder poll: must match registered voter county (validated server-side). */
  countyCode: z.string().regex(/^[0-9]{3}$/).optional(),
}).strict();

/** @deprecated Use submissionBodySchema; voter id is server-bound. */
export const submissionSchema = submissionBodySchema;

export type SubmissionInput = z.infer<typeof submissionSchema>;

export const pollCreateSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().max(2000).optional().default(""),
  intro: z.string().max(2000).optional().default(""),
  status: z.enum(["draft", "live", "closed"]).default("draft"),
  opensAt: z.string().optional().nullable(),
  closesAt: z.string().optional().nullable(),
  isPerennial: z.boolean().default(false),
});

// ---------- Poll authoring (all five question types) ----------
// Mirrors lib/polls-authoring.ts validateDraft(); the server copy is authoritative.

export const questionTypeSchema = z.enum([
  "single_choice",
  "multi_choice",
  "star_rating",
  "emoji_scale",
  "open_text",
]);

const requiresOptions = (type: z.infer<typeof questionTypeSchema>) =>
  type === "single_choice" || type === "multi_choice";

export const authoringQuestionSchema = z
  .object({
    type: questionTypeSchema,
    prompt: z.string().min(5).max(500),
    isRequired: z.boolean().default(false),
    maxChoices: z.number().int().min(1).max(20).nullable().optional().default(null),
    allowOther: z.boolean().default(false),
    options: z.array(z.object({ label: z.string().min(1).max(120) }).strict()).max(20).default([]),
  })
  .strict()
  .superRefine((q, ctx) => {
    const needs = requiresOptions(q.type);
    if (needs && q.options.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Choice questions need at least 2 options",
      });
    }
    if (!needs && q.options.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "This question type takes no options",
      });
    }
    if (q.type !== "multi_choice" && q.maxChoices !== null && q.maxChoices !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxChoices"],
        message: "Only multiple choice accepts maxChoices",
      });
    }
    if (q.type === "multi_choice" && q.maxChoices && q.maxChoices > Math.max(q.options.length, 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxChoices"],
        message: "maxChoices cannot exceed the number of options",
      });
    }
    if (!needs && q.allowOther) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allowOther"],
        message: "Only choice questions can allow other",
      });
    }
  });

export const pollCreateWithQuestionsSchema = pollCreateSchema
  .extend({ questions: z.array(authoringQuestionSchema).min(1).max(20) })
  .strict();

export type AuthoringQuestionInput = z.infer<typeof authoringQuestionSchema>;

export const deletionRequestSchema = z.object({
  reason: z.string().max(500).optional().default(""),
});
