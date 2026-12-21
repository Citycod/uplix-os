import { z } from "zod";

export const relationshipTags = ["partner", "mentor", "friend", "peer", "client", "family", "fellowship", "other"] as const;
export const relationshipTagSchema = z.enum(relationshipTags);

export const personSchema = z.object({
  name: z.string().trim().min(1, "Add a name.").max(160),
  relationshipTag: relationshipTagSchema,
  contactRhythmDays: z.number().int().min(7).max(365).nullable(),
  nextFollowupAt: z.iso.date().nullable(),
  notes: z.string().max(4000),
});

export const personIdSchema = z.object({ personId: z.uuid() });
export const personDeleteSchema = personIdSchema.extend({ confirmationName: z.string().trim().min(1).max(160) });
export const logInteractionSchema = personIdSchema.extend({
  kind: z.enum(["call", "message", "meeting", "event", "other"]),
  note: z.string().trim().max(2000),
});
export const snoozePersonSchema = personIdSchema.extend({ days: z.union([z.literal(1), z.literal(3), z.literal(7)]) });

export type PersonInput = z.infer<typeof personSchema>;
export type RelationshipTag = z.infer<typeof relationshipTagSchema>;
export type InteractionKind = z.infer<typeof logInteractionSchema>["kind"];
