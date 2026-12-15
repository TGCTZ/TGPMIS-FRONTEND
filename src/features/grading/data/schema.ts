import { z } from 'zod'

export const gradingStoneSchema = z.object({
  id: z.number(),
  label: z.string(),
  order_reference: z.string(),
  customer_name: z.string(),
  stone_category: z.string(),
  weight: z.string().nullable().default(null),
  grading_report_detail: z
    .object({ id: z.number(), is_finalized: z.boolean() })
    .nullable()
    .default(null),
})

export const gradingReportSchema = z
  .object({
    id: z.number(),
    stone: z.number(),
    stone_label: z.string().nullable().default(null),
    order_reference: z.string().nullable().default(null),
    customer_name: z.string().nullable().default(null),
    report_number: z.string(),
    graded_on: z.string().nullable().default(null),
    stone_name: z.string().default(''),
    species: z.number().nullable().default(null),
    species_detail: z
      .object({ id: z.number(), name: z.string() })
      .nullable()
      .default(null),
    variety_name: z.string().default(''),
    variety_detail: z
      .object({ id: z.number(), name: z.string() })
      .nullable()
      .default(null),
    shape: z.string().default(''),
    cutting_style: z.string().default(''),
    length_mm: z.string().nullable().default(null),
    width_mm: z.string().nullable().default(null),
    depth_mm: z.string().nullable().default(null),
    weight: z.string().nullable().default(null),
    stone_weight: z.string().nullable().default(null),
    tone: z.number().nullable().default(null),
    hue: z.string().default(''),
    saturation: z.number().nullable().default(null),
    color_notation: z.string().default(''),
    color_zoning: z.string().default(''),
    pleochroism: z.string().default(''),
    overall_color_grade: z.string().default(''),
    clarity_type: z.string().default(''),
    clarity_grade: z.string().default(''),
    durability_effect: z.string().default(''),
    girdle_percentage: z.string().nullable().default(null),
    girdle_grade: z.string().default(''),
    girdle_descriptor: z.string().default(''),
    length_width_rating: z.string().default(''),
    crown_measurement: z.string().nullable().default(null),
    pavilion_measurement: z.string().nullable().default(null),
    crown_pavilion_bucket: z.string().default(''),
    brilliant_grade: z.string().default(''),
    symmetry: z.string().default(''),
    appeal: z.string().default(''),
    pavilion_bulge: z.string().default(''),
    polish: z.string().default(''),
    facet_symmetry: z.string().default(''),
    facet_survey: z.string().default(''),
    finish_defect_visibility: z.string().default(''),
    analysis_notes: z.string().default(''),
    length_width_ratio: z.string().nullable().default(null),
    total_depth_percentage: z.string().nullable().default(null),
    clarity_lookup_missing: z.boolean().default(true),
    is_finalized: z.boolean().default(false),
    verified_by_label: z.string().nullable().default(null),
  })
  .passthrough()

export type GradingStone = z.infer<typeof gradingStoneSchema>
export type GradingReport = z.infer<typeof gradingReportSchema>
