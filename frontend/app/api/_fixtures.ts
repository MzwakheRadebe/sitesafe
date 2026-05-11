// Demo fixtures used by the Next.js route handlers when DEMO mode is on.
// Mirrors the shape returned by the real Django API in API.md.

export const triage = {
  as_of: new Date().toISOString().slice(0, 10),
  counts: { red: 2, amber: 4, yellow: 3, blue: 1 },
  red: [
    { kind: "worker_doc", id: "w-1", label: "J. Mokoena — Working at Heights expired Sat 22 Apr (deploy blocked)", deep_link: "/workers/w-1" },
    { kind: "company_doc", id: "c-1", label: "Company COIDA letter expired yesterday (audit risk)", deep_link: "/reports" },
  ],
  amber: [
    { kind: "worker_doc", id: "w-2", label: "S. Nkosi — Annexure 3 medical expires in 12 days", days: 12, deep_link: "/workers/w-2" },
    { kind: "worker_doc", id: "w-3", label: "T. Dlamini — First Aid expires in 18 days", days: 18, deep_link: "/workers/w-3" },
    { kind: "permit", id: "p-1", label: "Kendal Hot Work permit expires in 3 days", days: 3, deep_link: "/permits/p-1" },
    { kind: "company_doc", id: "c-2", label: "BEE certificate expires in 23 days", days: 23, deep_link: "/reports" },
  ],
  yellow: [
    { kind: "approval", id: "u-1", label: "Document pending review — medical_smith.pdf (Sarah, Friday)", deep_link: "/workers/w-4" },
    { kind: "approval", id: "u-2", label: "Document pending review — heights_naidoo.pdf",                deep_link: "/workers/w-5" },
    { kind: "approval", id: "u-3", label: "1 permit awaiting Site Rep approval",                          deep_link: "/permits" },
  ],
  blue: [
    { kind: "info", label: "12 documents approved this week. Last HSE file export: Kendal, 3 days ago." },
  ],
};

export const workers = {
  count: 6,
  results: [
    { id: "w-1", clock_no: "EK1023", full_name: "J. Mokoena",   job_title: "Boilermaker",     status: "active",   id_number_masked: "XXXXXXXXXXX1234" },
    { id: "w-2", clock_no: "EK1041", full_name: "S. Nkosi",      job_title: "Rigger",          status: "active",   id_number_masked: "XXXXXXXXXXX5678" },
    { id: "w-3", clock_no: "EK1058", full_name: "T. Dlamini",    job_title: "Welder",          status: "active",   id_number_masked: "XXXXXXXXXXX9012" },
    { id: "w-4", clock_no: "EK1077", full_name: "B. Smith",      job_title: "Foreman",         status: "active",   id_number_masked: "XXXXXXXXXXX3456" },
    { id: "w-5", clock_no: "EK1085", full_name: "K. Naidoo",     job_title: "Electrician",     status: "active",   id_number_masked: "XXXXXXXXXXX7890" },
    { id: "w-6", clock_no: "EK1102", full_name: "P. van der Merwe", job_title: "Site Supervisor", status: "inactive", id_number_masked: "XXXXXXXXXXX1122" },
  ],
};

export const sites = {
  count: 3,
  results: [
    { id: "s-1", name: "Eskom Kendal Power Station", region: "Mpumalanga", status: "active" },
    { id: "s-2", name: "Eskom Kriel Power Station",   region: "Mpumalanga", status: "active" },
    { id: "s-3", name: "Sasol Secunda",               region: "Mpumalanga", status: "active" },
  ],
};

export const permits = {
  count: 4,
  results: [
    { id: "p-1", permit_type: "Hot Work",       site: "Eskom Kendal", valid_to: "2026-04-29", status: "approved" },
    { id: "p-2", permit_type: "Confined Space", site: "Eskom Kriel",  valid_to: "2026-05-04", status: "approved" },
    { id: "p-3", permit_type: "Working at Heights", site: "Eskom Kendal", valid_to: "2026-05-12", status: "submitted" },
    { id: "p-4", permit_type: "Excavation",     site: "Sasol Secunda", valid_to: "2026-05-20", status: "draft" },
  ],
};

export const expiryForecast = {
  count: 5,
  items: [
    { id: "wd-1", worker: "J. Mokoena", doc: "Working at Heights",    expiry: "2026-04-22", days: -3 },
    { id: "wd-2", worker: "S. Nkosi",    doc: "Medical (Annexure 3)",  expiry: "2026-05-08", days: 12 },
    { id: "wd-3", worker: "T. Dlamini",  doc: "First Aid Level 1",     expiry: "2026-05-14", days: 18 },
    { id: "wd-4", worker: "B. Smith",    doc: "Forklift Licence",      expiry: "2026-05-29", days: 33 },
    { id: "wd-5", worker: "K. Naidoo",   doc: "Working at Heights",    expiry: "2026-06-10", days: 45 },
  ],
};
