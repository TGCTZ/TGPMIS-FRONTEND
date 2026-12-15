import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeading } from '@/components/page-heading'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  createGradingReport,
  fetchGradingReport,
  finalizeGradingReport,
  gemmologistCandidatesQuery,
  gradingWorklistQuery,
  saveGradingReport,
  speciesOptionsQuery,
} from './data/api'
import { type GradingReport } from './data/schema'

const GRADE_OPTIONS: readonly (readonly [string, string])[] = [
  ['poor', 'Poor'],
  ['fair', 'Fair'],
  ['good', 'Good'],
  ['very_good', 'Very good'],
  ['excellent', 'Excellent'],
]
const LEVEL_OPTIONS: readonly (readonly [string, string])[] = [
  ['none', 'None'],
  ['faint', 'Faint'],
  ['slight', 'Slight'],
  ['moderate', 'Moderate'],
  ['strong', 'Strong'],
]
const CLARITY_OPTIONS: readonly (readonly [string, string])[] = [
  ['eye_clean', 'Eye clean'],
  ['slight', 'Slight'],
  ['moderate', 'Moderate'],
  ['heavy', 'Heavy'],
  ['severe', 'Severe'],
]
const FIELD_GROUPS = [
  {
    title: 'Stone details',
    fields: [
      ['stone_name', 'Stone name', 'text'],
      ['shape', 'Shape', 'text'],
      ['cutting_style', 'Cutting style', 'text'],
      ['weight', 'Carat weight', 'number'],
      ['length_mm', 'Length (mm)', 'number'],
      ['width_mm', 'Width (mm)', 'number'],
      ['depth_mm', 'Depth (mm)', 'number'],
    ],
  },
  {
    title: 'Color',
    fields: [
      ['tone', 'Tone (2–8)', 'number'],
      ['hue', 'Hue abbreviation', 'text'],
      ['saturation', 'Saturation (1–6)', 'number'],
      ['color_notation', 'Color notation', 'text'],
      ['color_zoning', 'Color zoning', 'level'],
      ['pleochroism', 'Pleochroism', 'level'],
      ['overall_color_grade', 'Overall color grade', 'grade'],
    ],
  },
  {
    title: 'Clarity',
    fields: [
      ['clarity_grade', 'Clarity grade', 'clarity'],
      ['durability_effect', 'Effect on durability and appearance', 'effect'],
    ],
  },
  {
    title: 'Cut and proportions',
    fields: [
      ['girdle_percentage', 'Girdle thickness (%)', 'number'],
      ['girdle_grade', 'Girdle grade', 'grade'],
      ['girdle_descriptor', 'Girdle descriptor', 'text'],
      ['length_width_rating', 'Length / width rating', 'rating'],
      ['crown_measurement', 'Crown measurement', 'number'],
      ['pavilion_measurement', 'Pavilion measurement', 'number'],
      ['crown_pavilion_bucket', 'Crown / pavilion ratio bucket', 'bucket'],
      ['brilliant_grade', 'Brilliant grade', 'grade'],
      ['symmetry', 'Symmetry', 'grade'],
      ['appeal', 'Appeal', 'grade'],
      ['pavilion_bulge', 'Pavilion bulge', 'level'],
    ],
  },
  {
    title: 'Finish',
    fields: [
      ['polish', 'Polish', 'grade'],
      ['facet_symmetry', 'Facet symmetry', 'grade'],
      ['facet_survey', 'Facet survey', 'grade'],
      ['finish_defect_visibility', 'Finish defect visibility', 'visibility'],
    ],
  },
] as const

type FormState = Record<string, string>
const INITIAL: FormState = {
  species: '',
  variety_name: '',
  graded_on: new Date().toISOString().slice(0, 10),
}

function reportToForm(report: GradingReport): FormState {
  const values: FormState = { ...INITIAL }
  for (const key of Object.keys(report)) {
    const value = (report as unknown as Record<string, unknown>)[key]
    if (value !== null && value !== undefined && typeof value !== 'object')
      values[key] = String(value)
  }
  values.species = report.species ? String(report.species) : ''
  values.variety_name = report.variety_detail?.name ?? ''
  values.weight = report.stone_weight ?? ''
  return values
}

function selectOptions(kind: string): readonly (readonly [string, string])[] {
  if (kind === 'grade') return GRADE_OPTIONS
  if (kind === 'level') return LEVEL_OPTIONS
  if (kind === 'clarity') return CLARITY_OPTIONS
  if (kind === 'effect')
    return [
      ['none', 'None'],
      ['negative', 'Negative'],
      ['severely_negative', 'Severely negative'],
    ]
  if (kind === 'rating')
    return [
      ['preferred', 'Preferred'],
      ['acceptable', 'Acceptable'],
      ['too_long', 'Too long'],
      ['too_short', 'Too short'],
      ['square', 'Square'],
      ['round', 'Round'],
    ]
  if (kind === 'bucket')
    return [
      ['1:2', '1:2'],
      ['1:3', '1:3'],
      ['1:4', '1:4'],
      ['1:5', '1:5'],
      ['1:6+', '1:6 and above'],
    ]
  return [
    ['prominent', 'Prominent'],
    ['obvious', 'Obvious'],
    ['noticeable', 'Noticeable'],
    ['minor', 'Minor'],
    ['minute', 'Minute'],
  ]
}

export function Grading() {
  const client = useQueryClient()
  const {
    data: stones = [],
    isLoading,
    isError,
  } = useQuery(gradingWorklistQuery)
  const { data: species = [] } = useQuery(speciesOptionsQuery)
  const [report, setReport] = useState<GradingReport | null>(null)
  const [form, setForm] = useState<FormState>(INITIAL)
  const [verifiedBy, setVerifiedBy] = useState('')
  const { data: candidates = [] } = useQuery({
    ...gemmologistCandidatesQuery,
    enabled: Boolean(report),
  })

  const save = useMutation({
    mutationFn: () => saveGradingReport(report!.id, formPayload(form)),
    onSuccess: (saved) => {
      setReport(saved)
      setForm(reportToForm(saved))
      client.invalidateQueries({ queryKey: ['grading', 'worklist'] })
      toast.success('Grading draft saved')
    },
    onError: () => toast.error('The grading draft could not be saved'),
  })
  const finalize = useMutation({
    mutationFn: async () => {
      const saved = await saveGradingReport(report!.id, formPayload(form))
      return finalizeGradingReport(saved.id, Number(verifiedBy))
    },
    onSuccess: () => {
      setReport(null)
      client.invalidateQueries({ queryKey: ['grading', 'worklist'] })
      client.invalidateQueries({ queryKey: ['certificates'] })
      toast.success('Grading certificate issued')
    },
    onError: (error) =>
      toast.error('The report was not finalized', {
        description: error instanceof Error ? error.message : undefined,
      }),
  })

  const computed = useMemo(() => {
    const length = Number(form.length_mm)
    const width = Number(form.width_mm)
    const depth = Number(form.depth_mm)
    return {
      ratio: length > 0 && width > 0 ? (length / width).toFixed(3) : '—',
      depth:
        depth > 0 && width > 0 ? `${((depth / width) * 100).toFixed(2)}%` : '—',
    }
  }, [form.length_mm, form.width_mm, form.depth_mm])

  async function openStone(stoneId: number, existingId: number | undefined) {
    try {
      const next = existingId
        ? await fetchGradingReport(existingId)
        : await createGradingReport(stoneId)
      setForm(reportToForm(next))
      setReport(next)
      setVerifiedBy('')
    } catch {
      toast.error('Could not open the grading form')
    }
  }

  function setValue(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  return (
    <>
      <Header fixed>
        <ThemeSwitch />
        <ProfileDropdown />
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <PageHeading
          title='Gem Grading'
          description='Complete grading findings for paid gem grading orders.'
        />
        {report ? (
          <section className='space-y-5 rounded-lg border bg-card p-4'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <h2 className='text-lg font-semibold'>
                  Grading report {report.report_number}
                </h2>
                <p className='text-sm text-muted-foreground'>
                  {report.customer_name} · Stone {report.stone_label} ·{' '}
                  {report.order_reference}
                </p>
              </div>
              <Button variant='outline' onClick={() => setReport(null)}>
                Back to worklist
              </Button>
            </div>
            {report.is_finalized ? (
              <p className='rounded border p-3 text-sm'>
                This report is finalized and its certificate has been issued.
              </p>
            ) : (
              <>
                <div className='grid gap-4 sm:grid-cols-3'>
                  <label className='space-y-1 text-sm'>
                    Species
                    <select
                      className='h-9 w-full rounded-md border bg-background px-3'
                      value={form.species ?? ''}
                      onChange={(event) =>
                        setValue('species', event.target.value)
                      }
                    >
                      <option value=''>Select species</option>
                      {species.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className='space-y-1 text-sm'>
                    Variety (type to save for reuse)
                    <Input
                      value={form.variety_name ?? ''}
                      onChange={(event) =>
                        setValue('variety_name', event.target.value)
                      }
                    />
                  </label>
                  <label className='space-y-1 text-sm'>
                    Grading date
                    <Input
                      type='date'
                      value={form.graded_on ?? ''}
                      onChange={(event) =>
                        setValue('graded_on', event.target.value)
                      }
                    />
                  </label>
                </div>
                {report.clarity_lookup_missing && (
                  <p className='rounded border border-amber-500/50 bg-amber-50 p-3 text-sm text-amber-900'>
                    No clarity type rule matches this species and variety. Add a
                    rule under Reference data before finalizing.
                  </p>
                )}
                <div className='grid gap-4 sm:grid-cols-2'>
                  <ReadOnly
                    label='Clarity type (lookup)'
                    value={report.clarity_type || 'No rule found'}
                  />
                  <ReadOnly
                    label='Length / width ratio (calculated)'
                    value={computed.ratio}
                  />
                  <ReadOnly
                    label='Total depth (calculated)'
                    value={computed.depth}
                  />
                </div>
                {FIELD_GROUPS.map((group) => (
                  <fieldset
                    key={group.title}
                    className='space-y-3 rounded-md border p-4'
                  >
                    <legend className='px-2 font-medium'>{group.title}</legend>
                    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                      {group.fields.map(([name, label, kind]) => (
                        <Field
                          key={name}
                          name={name}
                          label={label}
                          kind={kind}
                          value={form[name] ?? ''}
                          onChange={setValue}
                        />
                      ))}
                    </div>
                  </fieldset>
                ))}
                <label className='block space-y-1 text-sm'>
                  Gemstone quality analysis
                  <textarea
                    className='min-h-24 w-full rounded-md border bg-background p-3'
                    value={form.analysis_notes ?? ''}
                    onChange={(event) =>
                      setValue('analysis_notes', event.target.value)
                    }
                  />
                </label>
                <div className='flex flex-wrap items-end justify-between gap-3 border-t pt-4'>
                  <label className='min-w-64 space-y-1 text-sm'>
                    Second gemmologist
                    <select
                      className='h-9 w-full rounded-md border bg-background px-3'
                      value={verifiedBy}
                      onChange={(event) => setVerifiedBy(event.target.value)}
                    >
                      <option value=''>Select a different gemmologist</option>
                      {candidates.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className='flex gap-2'>
                    <Button
                      variant='outline'
                      disabled={save.isPending || finalize.isPending}
                      onClick={() => save.mutate()}
                    >
                      Save draft
                    </Button>
                    <Button
                      disabled={
                        !verifiedBy || save.isPending || finalize.isPending
                      }
                      onClick={() => finalize.mutate()}
                    >
                      Finalize and issue certificate
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className='overflow-hidden rounded-lg border bg-card'>
            <div className='border-b px-4 py-3 font-medium'>
              Paid stones awaiting grading
            </div>
            {isLoading ? (
              <p className='p-6 text-sm text-muted-foreground'>
                Loading grading worklist…
              </p>
            ) : isError ? (
              <p className='p-6 text-sm text-destructive'>
                Could not load the grading worklist.
              </p>
            ) : stones.length === 0 ? (
              <p className='p-6 text-sm text-muted-foreground'>
                No paid grading orders are waiting.
              </p>
            ) : (
              <div className='divide-y'>
                {stones.map((stone) => (
                  <div
                    key={stone.id}
                    className='flex flex-wrap items-center justify-between gap-3 p-4'
                  >
                    <div>
                      <p className='font-medium'>
                        {stone.order_reference} · Stone {stone.label}
                      </p>
                      <p className='text-sm text-muted-foreground'>
                        {stone.customer_name} · {stone.stone_category}
                      </p>
                    </div>
                    <Button
                      onClick={() =>
                        void openStone(
                          stone.id,
                          stone.grading_report_detail?.id
                        )
                      }
                    >
                      {stone.grading_report_detail
                        ? 'Continue draft'
                        : 'Start grading'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </Main>
    </>
  )
}

function formPayload(values: FormState): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ...values,
    species: values.species ? Number(values.species) : null,
  }
  for (const key of [
    'weight',
    'tone',
    'saturation',
    'length_mm',
    'width_mm',
    'depth_mm',
    'girdle_percentage',
    'crown_measurement',
    'pavilion_measurement',
  ]) {
    const value = values[key]
    payload[key] = value ? Number(value) : null
  }
  payload.graded_on = values.graded_on || null
  return payload
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className='space-y-1 text-sm'>
      <span className='text-muted-foreground'>{label}</span>
      <div className='rounded-md border bg-muted/40 px-3 py-2'>{value}</div>
    </div>
  )
}

function Field({
  name,
  label,
  kind,
  value,
  onChange,
}: {
  name: string
  label: string
  kind: string
  value: string
  onChange: (name: string, value: string) => void
}) {
  if (kind === 'textarea')
    return (
      <label className='space-y-1 text-sm'>
        {label}
        <textarea
          className='w-full rounded border bg-background p-2'
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
        />
      </label>
    )
  if (
    [
      'grade',
      'level',
      'clarity',
      'effect',
      'rating',
      'bucket',
      'visibility',
    ].includes(kind)
  )
    return (
      <label className='space-y-1 text-sm'>
        {label}
        <select
          className='h-9 w-full rounded-md border bg-background px-3'
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
        >
          <option value=''>Select</option>
          {selectOptions(kind).map(([option, text]) => (
            <option key={option} value={option}>
              {text}
            </option>
          ))}
        </select>
      </label>
    )
  return (
    <label className='space-y-1 text-sm'>
      {label}
      <Input
        type={kind === 'number' ? 'number' : 'text'}
        step={kind === 'number' ? 'any' : undefined}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
      />
    </label>
  )
}
