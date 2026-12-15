import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/authz'
import { perm } from '@/lib/permissions'
import { Grading } from '@/features/grading'

export const Route = createFileRoute('/_authenticated/grading/')({
  beforeLoad: requirePermission([perm('grading-reports', 'view')]),
  component: Grading,
})
