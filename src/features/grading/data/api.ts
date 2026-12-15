import { z } from 'zod'
import { queryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { paginatedSchema } from '@/lib/api-query'
import { gradingReportSchema, gradingStoneSchema } from './schema'

const stonesSchema = paginatedSchema(gradingStoneSchema)
const speciesSchema = z.object({ id: z.number(), name: z.string() })

export const gradingWorklistQuery = queryOptions({
  queryKey: ['grading', 'worklist'],
  queryFn: async () => {
    const response = await api.get('/grading-reports/worklist', {
      params: { page_size: 100 },
    })
    return stonesSchema.parse(response.data).results
  },
})

export const speciesOptionsQuery = queryOptions({
  queryKey: ['grading', 'species'],
  queryFn: async () => {
    const response = await api.get('/species', {
      params: { page_size: 100, 'filter[is_active]': 1, ordering: 'name' },
    })
    return z
      .object({ results: z.array(speciesSchema) })
      .passthrough()
      .parse(response.data).results
  },
})

export const gemmologistCandidatesQuery = queryOptions({
  queryKey: ['grading', 'gemmologist-candidates'],
  queryFn: async () => {
    const response = await api.get('/grading-reports/gemmologist-candidates')
    return z
      .array(z.object({ id: z.number(), label: z.string() }))
      .parse(response.data)
  },
})

export async function fetchGradingReport(id: number) {
  const response = await api.get(`/grading-reports/${id}`)
  return gradingReportSchema.parse(response.data)
}

export async function createGradingReport(stone: number) {
  const response = await api.post('/grading-reports', { stone })
  return gradingReportSchema.parse(response.data)
}

export async function saveGradingReport(
  id: number,
  payload: Record<string, unknown>
) {
  const response = await api.put(`/grading-reports/${id}`, payload)
  return gradingReportSchema.parse(response.data)
}

export async function finalizeGradingReport(id: number, verified_by: number) {
  const response = await api.post(`/grading-reports/${id}/finalize`, {
    verified_by,
  })
  return gradingReportSchema.parse(response.data)
}
