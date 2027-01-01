import {catalog} from './challenges.js';
import {
  getDb,
  handleErrors,
  methodNotAllowed
} from "../_lib/event-platform.js";
import { getPublicProject, listPublicProjects } from "../_lib/domain/submissions.js";
import { errorResponse, jsonResponse, optionsResponse } from "../_shared/submissions.js";

export function onRequestOptions() {
  return optionsResponse();
}

export async function onRequestGet(context) {
  return handleErrors(async () => {
    const url = new URL(context.request.url);
    const eventSlug = context.params?.eventSlug || url.searchParams.get("event") || "";
    const projectSlug = context.params?.projectSlug || url.searchParams.get("project") || url.searchParams.get("slug") || "";
    const db = getDb(context.env);
    if (projectSlug) {
      const project = await getPublicProject(db, { eventSlug, projectSlug });
      if (!project) return errorResponse("Project not found.", 404);
      return jsonResponse({ ok: true, event_slug: eventSlug, project });
    }
    const projects = await listPublicProjects(db, { eventSlug });
    if(context.request.headers.get('X-HTV-Include')==='challenges' && (!eventSlug || eventSlug.startsWith('challenge-'))){
      const ids=new Set(projects.map(p=>p.id));
      const extra=(await catalog(db)).flatMap(m=>m.projects).filter(p=>{
        if(ids.has(p.id)||(eventSlug && p.event_slug!==eventSlug))return false;
        ids.add(p.id);
        return true;
      });
      projects.unshift(...extra);
    }
    return jsonResponse({ ok: true, event_slug: eventSlug, projects, count: projects.length });
  });
}

export async function onRequest() {
  return methodNotAllowed(["GET", "OPTIONS"]);
}
