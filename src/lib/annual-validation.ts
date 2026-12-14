import { z } from "zod";
import { isWithinOneYear, partnerKey } from "./proposal-form-helpers";
const text = (length = 150) => z.string().trim().min(1).max(length);
const location = z.object({
  id: text(),
  country: text(),
  district: text(),
  community: text(),
  localAuthority: text(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  description: z.string().max(2000).default(""),
});
const assessment = z.object({
  locationId: text(),
  povertySituation: text(2000),
  keyChallenges: text(1000),
  selectionJustification: text(1000),
  interventionJustification: text(2000),
  expectedBenefits: text(1500),
});
export const submission = z.object({
  confirmed: z.literal(true),
  form: z
    .object({
      organisation: text().refine((x) => !!partnerKey(x)),
      reference: text(),
      contactPerson: text(),
      contactPosition: text(),
      contactEmail: text().email(),
      contactPhone: text(),
      title: text(),
      description: text(2000),
      objectives: text(2000),
      startDate: text(),
      endDate: text(),
      programmeYear: z.number().int().min(1).max(3),
      annualBudget: z.number().finite().positive(),
      currency: z.string().regex(/^[A-Z]{3}$/),
      budgetPlanFileName: text(255),
      budgetPlanFileSize: z.number().int().positive().max(10485760),
      budgetPlanFileUrl: text(500),
      locations: z.array(location).min(1),
      communityAssessments: z.array(assessment).min(1),
      generalObjective: text(500),
      targetPopulation: text(2000),
      acknowledgements: z
        .record(z.string(), z.boolean())
        .refine((a) => [1, 2, 3, 4, 5, 6].every((n) => a[n] === true)),
    })
    .refine((f) => isWithinOneYear(f.startDate, f.endDate))
    .refine((f) => {
      const ids = new Set(f.locations.map((l) => l.id));
      return (
        ids.size === f.locations.length &&
        f.communityAssessments.length === ids.size &&
        f.communityAssessments.every((a) => ids.delete(a.locationId))
      );
    }),
});
