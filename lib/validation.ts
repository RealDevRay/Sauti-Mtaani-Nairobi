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

export const submissionSchema = z.object({
  pollId: z.string().uuid(),
  voterUuid: z.string().uuid(),
  // Coarse, privacy-limited browser signal components (never raw fingerprinting).
  browserSignal: z.object({
    uaFamily: z.string().max(40),
    screenClass: z.enum(["small", "medium", "large", "unknown"]),
    timezone: z.string().max(60),
    language: z.string().max(20),
  }),
  answers: z.array(answerSchema).min(1).max(50),
});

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

export const deletionRequestSchema = z.object({
  voterUuid: z.string().uuid(),
  reason: z.string().max(500).optional().default(""),
});
