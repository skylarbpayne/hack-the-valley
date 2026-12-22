import {
  getDb,
  getEventSeries,
  handleErrors,
  jsonResponse,
  methodNotAllowed,
  readJson,
  requireOrganizerAccess
} from "../../_lib/event-platform.js";
import { updateEventSeriesFromAdminRoute, isPublicEvent, listEventInstances } from "../../_lib/domain/events.js";

export async function onRequestGet(context) {
  return handleErrors(async () => {
    const db = getDb(context.env);
    const event = await getEventSeries(db, context.params.slug);
    if (!isPublicEvent(event)) {
      return jsonResponse({ error: "Event not found" }, { status: 404 });
    }
    event.instance_count = (await listEventInstances(db, event.slug)).filter(isPublicEvent).length;
    return jsonResponse({ event });
  });
}

export async function onRequestPatch(context) {
  return handleErrors(async () => {
    const access = await requireOrganizerAccess(context.request, context.env, { scopeType: "event", scopeId: context.params.slug });
    const db = getDb(context.env);
    const input = await readJson(context.request);
    const event = await updateEventSeriesFromAdminRoute(db, {
      slug: context.params.slug,
      input,
      access
    });
    return jsonResponse({ success: true, event });
  });
}

export async function onRequest(context) {
  return methodNotAllowed(["GET", "PATCH"]);
}
