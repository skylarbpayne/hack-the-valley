import {
  getDb,
  handleErrors,
  jsonResponse,
  listEventSeries,
  methodNotAllowed,
  readJson,
  requireAdmin,
  requireOrganizerAccess,
  getCurrentUserFromRequest
} from "../../_lib/event-platform.js";
import { createEventSeriesFromAdminRoute, isPublicEvent } from "../../_lib/domain/events.js";

// The planning and organizer clients explicitly request the full catalog.
async function planningAccess(request, env) {
  try {
    await requireOrganizerAccess(request, env);
    return () => true;
  } catch (error) {
    if (error.status === 401) return () => false;
    if (error.status !== 403) throw error;
  }
  const db = getDb(env);
  const user = await getCurrentUserFromRequest(db, request, env);
  const { results } = await db.prepare(`
    SELECT scope_id FROM roles WHERE user_id = ? AND revoked_at IS NULL
      AND scope_type = 'event' AND role IN ('organizer', 'admin', 'super_admin')
  `).bind(user.id).all();
  const assigned = new Set(results.map(row => row.scope_id));
  return slug => assigned.has(slug);
}

export async function onRequestGet(context) {
  return handleErrors(async () => {
    const url = new URL(context.request.url);
    const includeArchived = url.searchParams.get("include_archived") === "1";
    const db = getDb(context.env);
    const canPlan = includeArchived ? await planningAccess(context.request, context.env) : () => false;
    const series = await listEventSeries(db, { includeArchived });
    const events = series.flatMap(event => {
      if (canPlan(event.slug)) return [event];
      if (!isPublicEvent(event)) return [];
      const instances = event.instances.filter(isPublicEvent);
      return [{ ...event, instances, instance_count: instances.length }];
    });
    return jsonResponse({ events }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

export async function onRequestPost(context) {
  return handleErrors(async () => {
    const access = await requireAdmin(context.request, context.env);
    const db = getDb(context.env);
    const input = await readJson(context.request);
    const event = await createEventSeriesFromAdminRoute(db, { input, access });
    return jsonResponse({ success: true, event }, { status: 201 });
  });
}

export async function onRequest(context) {
  return methodNotAllowed(["GET", "POST"]);
}
