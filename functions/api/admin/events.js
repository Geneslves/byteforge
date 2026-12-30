import { createHandler } from '../../lib/platform/adapter.js'
import { apiError, json, optionsResponse } from '../../lib/http.js'

const METHODS = 'GET, OPTIONS'
const types = new Set(['view', 'click', 'search', 'share'])
const pageSize = 50

export const onRequestGet = createHandler({
  methods: METHODS,
  auth: 'admin',
  handler: async ({ request, env, db }) => {
    const params = new URL(request.url).searchParams
    const type = params.get('type') || ''
    const documentId = params.get('documentId')?.trim() || ''
    const day = params.get('day') || ''
    const page = Number(params.get('page') ?? '1')
    const start = day && new Date(`${day}T00:00:00.000Z`)
    const validDay = !day || (/^\d{4}-\d{2}-\d{2}$/.test(day)
      && day >= '0001-01-01' && day <= '9999-12-30'
      && Number.isFinite(start.getTime()) && start.toISOString().slice(0, 10) === day)

    if ((type && !types.has(type)) || documentId.length > 160 || !validDay
      || !Number.isInteger(page) || page < 1 || page > 200) {
      return apiError('invalid_filter', 400, 'Invalid event filter', request, env, METHODS)
    }

    const clauses = []
    const args = []
    if (type) {
      clauses.push('event_type = ?')
      args.push(type)
    }
    if (documentId) {
      clauses.push('document_id = ?')
      args.push(documentId)
    }
    if (start) {
      const end = new Date(start.getTime() + 86_400_000)
      clauses.push('created_at >= ? AND created_at < ?')
      args.push(start.toISOString(), end.toISOString())
    }

    const rows = await db.query(`
      SELECT id, event_type, document_id, route_path, created_at
      FROM content_events
      ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `, [...args, pageSize + 1, (page - 1) * pageSize])

    return json({
      ok: true,
      events: rows.slice(0, pageSize),
      hasNext: rows.length > pageSize && page < 200,
    }, {}, request, env, METHODS)
  },
})

export const onRequestOptions = ({ request, env }) => optionsResponse(request, env, METHODS)
