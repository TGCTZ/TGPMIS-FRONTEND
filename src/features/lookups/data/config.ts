import { z } from 'zod'
import { type PermissionResource } from '@/lib/permissions'

/**
 * Lookup (reference-data) screens.
 *
 * Every lookup endpoint in the API shares one contract — `name`,
 * `description`, `is_active`, soft deletes, restore — so all of them are
 * served by a single screen (`features/lookups/`) parameterised by the
 * `lookupConfigs` array below, rather than by a near-identical feature folder
 * each.
 */

/**
 * How an extra field is edited and rendered.
 *
 * `select` covers two different sources: a fixed list supplied inline through
 * `options` (an API enum, which has no endpoint of its own), or the rows of
 * another reference table through `optionsFrom`.
 */
export type LookupFieldType =
  | 'text'
  | 'url'
  | 'color'
  | 'select'
  | 'number'
  | 'money'

export type LookupField = {
  key: string
  label: string
  type?: LookupFieldType
  /** Fixed choices for a `select`, for values the API defines as an enum. */
  options?: { value: string; label: string }[]
  /**
   * Reference table to draw a `select`'s options from.
   *
   * The API exposes the chosen row twice — the id under `key`, and the whole
   * row under `<key>_detail` — so the table column can render a name without a
   * second request.
   */
  optionsFrom?: PermissionResource
  placeholder?: string
  required?: boolean
}

export type LookupConfig = {
  /**
   * URL segment, e.g. `shape-cuts`.
   *
   * Typed against the permission registry rather than left as a free string:
   * the screen resolves its own gates through `perm(resource, …)`, so a segment
   * with no registry entry is a compile error instead of a screen that silently
   * hides itself from every user.
   */
  resource: PermissionResource
  /** Route path segment under /lookups. */
  slug: string
  title: string
  description?: string
  /**
   * Beyond `name`, `description` and `is_active`.
   *
   * Keep to two: the table renders Name, up to two extras, then Active, and a
   * fifth column pushes the row actions off a laptop screen.
   */
  extraFields: LookupField[]
}

/** Broad colour families. Mirrors `ColorGroup` in `apps/gems/enums.py`. */
const COLOR_GROUPS = [
  { value: 'white_grey_black', label: 'White / Grey / Black' },
  { value: 'purple_violet', label: 'Purple / Violet' },
  { value: 'red_pink', label: 'Red / Pink' },
  { value: 'orange_yellow', label: 'Orange / Yellow' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
  { value: 'brown', label: 'Brown' },
]

/**
 * The reference tables the lab maintains.
 *
 * Adding one takes three edits and no new components:
 *
 *   1. An entry here — `resource` doubles as the URL segment *and* the subject
 *      of its permission gates (`gems.view_color`, …), so it must match the API
 *      exactly.
 *   2. A sidebar link under Reference data.
 *   3. An entry in `lib/subject-types.ts`, if you want its audit history.
 */
const lookupConfigs: LookupConfig[] = [
  {
    resource: 'stone-categories',
    slug: 'stone-categories',
    title: 'Stone categories',
    description: 'Fees are per tier; unpriced tiers cannot be billed.',
    extraFields: [
      { key: 'price', label: 'Gem identification fee', type: 'money' },
      { key: 'grading_price', label: 'Gem grading fee', type: 'money' },
    ],
  },
  {
    resource: 'stone-types',
    slug: 'stone-types',
    title: 'Stone types',
    description: 'Pricing comes from the selected category.',
    extraFields: [
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        optionsFrom: 'stone-categories',
        required: true,
      },
    ],
  },
  {
    resource: 'species',
    slug: 'species',
    title: 'Species',
    extraFields: [],
  },
  {
    resource: 'varieties',
    slug: 'varieties',
    title: 'Varieties',
    description: 'Names are unique within each species.',
    extraFields: [
      {
        key: 'species',
        label: 'Species',
        type: 'select',
        optionsFrom: 'species',
        required: true,
      },
    ],
  },
  {
    resource: 'clarity-type-rules',
    slug: 'clarity-type-rules',
    title: 'Clarity type rules',
    description: 'Maps species and varieties to their clarity type.',
    extraFields: [
      {
        key: 'species',
        label: 'Species',
        type: 'select',
        optionsFrom: 'species',
        required: true,
      },
      {
        key: 'clarity_type',
        label: 'Clarity type',
        type: 'select',
        options: [
          { value: 'I', label: 'Type I' },
          { value: 'II', label: 'Type II' },
          { value: 'III', label: 'Type III' },
        ],
        required: true,
      },
    ],
  },
  {
    resource: 'colors',
    slug: 'colors',
    title: 'Colours',
    extraFields: [
      {
        key: 'group',
        label: 'Colour family',
        type: 'select',
        options: COLOR_GROUPS,
        required: true,
      },
    ],
  },
  {
    resource: 'origins',
    slug: 'origins',
    title: 'Origins',
    extraFields: [],
  },
  {
    resource: 'shape-cuts',
    slug: 'shape-cuts',
    title: 'Shapes and cuts',
    extraFields: [],
  },
  {
    resource: 'treatments',
    slug: 'treatments',
    title: 'Treatments',
    description: 'Treatments and enhancements recorded during identification.',
    extraFields: [],
  },
  {
    resource: 'instruments',
    slug: 'instruments',
    title: 'Instruments',
    extraFields: [],
  },
  {
    resource: 'user-statuses',
    slug: 'user-statuses',
    title: 'User statuses',
    extraFields: [],
  },
  {
    resource: 'genders',
    slug: 'genders',
    title: 'Genders',
    extraFields: [],
  },
]

/**
 * The human-readable label for a configured field's stored value.
 *
 * A select stores a code (`semi_precious`) or an FK id, neither of which means
 * anything in a table cell. Static choices are resolved through the config's
 * own `options`; an FK through the `<key>_detail` object the API expands
 * alongside the id, so no second request is needed.
 *
 * @param field - The field being rendered.
 * @param record - The whole row, since the label may live under another key.
 * @returns The label, or null when the value speaks for itself.
 */
export function lookupFieldLabel(
  field: LookupField,
  record: Record<string, unknown>
): string | null {
  const value = record[field.key]
  if (value === null || value === undefined || value === '') return null

  if (field.options) {
    return (
      field.options.find((option) => option.value === String(value))?.label ??
      null
    )
  }

  if (field.optionsFrom) {
    const detail = record[`${field.key}_detail`]
    if (detail && typeof detail === 'object' && 'name' in detail) {
      return String((detail as { name: unknown }).name)
    }
  }

  return null
}

export function lookupConfigBySlug(slug: string): LookupConfig | undefined {
  return lookupConfigs.find((config) => config.slug === slug)
}

/** Every configured lookup, for building navigation. */
export function allLookupConfigs(): LookupConfig[] {
  return lookupConfigs
}

/**
 * A lookup row.
 *
 * `.loose()` keeps the per-resource extras (category, price, species and its
 * expanded `species_detail`) without needing a schema per lookup — they are
 * read through the config's `extraFields` rather than by name.
 */
export const lookupRowSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable().default(null),
    is_active: z.boolean().default(true),
    created_at: z.string().nullable().default(null),
    updated_at: z.string().nullable().default(null),
    deleted_at: z.string().nullable().default(null),
  })
  .loose()

export type LookupRow = z.infer<typeof lookupRowSchema>

/**
 * One option in a reference-table dropdown.
 *
 * `.loose()` because the endpoint returns the whole row; only the id and name
 * are needed to render a choice.
 *
 * `category_detail` is the one extra typed by name: a stone type's tier is what
 * prices it, so a form offering stone types needs to show the fee that choice
 * commits the customer to. Optional, because no other lookup has one.
 */
export const lookupOptionSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    species: z.number().nullable().optional(),
    category: z.number().nullable().optional(),
    price: z.string().nullable().optional(),
    category_detail: z
      .object({
        id: z.number(),
        name: z.string(),
        price: z.string().nullable().default(null),
      })
      .nullable()
      .optional(),
  })
  .loose()

export type LookupOption = z.infer<typeof lookupOptionSchema>
