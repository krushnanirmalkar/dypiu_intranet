/**
 * Turns a Google Workspace organisational-unit path ("/Students/BTech/CSE/2023")
 * into the two extra notice audiences the publisher can pick: a year and a
 * branch. The college's real OU names are not known to this file, so every rule
 * below is a default that the environment can override — see SPEC.md §14. The
 * paths themselves are read at login by the directory service
 * (infra/keycloak/directory-role-service) and never hand-typed here.
 */

/** Segments that are containers, not a branch: a path segment in this list can
 * never become an audience value, so "/Students/BTech/CSE" yields CSE. */
const DEFAULT_STOP_WORDS = [
  "students", "student", "faculty", "staff", "users", "root", "university",
  "academics", "academic", "administration", "admin", "office", "department",
  "school", "college", "centre", "center", "library", "hostel", "alumni",
  "btech", "be", "bsc", "bs", "ba", "bcom", "bba", "bca", "b.arch", "barch",
  "b.pharm", "bpharm", "b.ed", "b.edu", "b.sc", "llb", "llm", "diploma",
  "mtech", "me", "msc", "ms", "ma", "mcom", "mba", "mca", "m.arch", "march",
  "m.pharm", "mpharm", "m.sc", "m.ed", "phd", "ug", "pg", "integrated",
  "dual", "full time", "fulltime", "part time", "parttime", "online", "main"
];

/** Academic year in which the current batch of first-years started, e.g. 2026.
 * With it set, an intake year found in an OU ("2023") also becomes a year (Y4). */
const CURRENT_ACAD_YEAR = Number.parseInt(process.env.CURRENT_ACAD_YEAR || "", 10) || null;

const WORKSPACE_DOMAIN = String(process.env.GOOGLE_WORKSPACE_DOMAIN || "dypiu.ac.in").toLowerCase();

const readMap = (name) => {
  const raw = process.env[name];
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    // A bad env value must not stop logins; fall back to the heuristic.
    console.warn(`Ignoring ${name}: not valid JSON.`);
    return {};
  }
};

/** Exact-segment overrides, e.g. OU_YEAR_MAP='{"third year":"Y3"}'. */
const YEAR_MAP = readMap("OU_YEAR_MAP");
/** Alias folding so one branch written two ways is one audience,
 * e.g. OU_BRANCH_MAP='{"cs":"CSE","computer science":"CSE"}'. */
const BRANCH_MAP = readMap("OU_BRANCH_MAP");

const STOP_WORDS = new Set(
  DEFAULT_STOP_WORDS.concat(
    String(process.env.OU_STOP_WORDS || "")
      .split(",")
      .map((word) => word.trim().toLowerCase())
      .filter(Boolean)
  )
);

const ROMAN_YEARS = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };

const clean = (value) => String(value == null ? "" : value).replace(/\s+/g, " ").trim();

const yearLabel = (n) => {
  const year = Number.parseInt(n, 10);
  return Number.isFinite(year) && year >= 1 && year <= 5 ? `Y${year}` : null;
};

/** The name an audience shows: alias-folded and tidied, but still spelled the
 * way the college spells it, because this value is stored and listed. */
const canonicalBranch = (segment) => {
  const text = clean(segment).toLowerCase();
  const alias = BRANCH_MAP[text] ?? BRANCH_MAP[clean(segment)];
  return clean(typeof alias === "string" && alias ? alias : clean(segment));
};

/** The value a comparison uses. "CSE", "cse" and an alias folded to CSE are one
 * branch; without this a differently-cased OU silently delivers nothing. */
const foldBranch = (segment) => canonicalBranch(segment).toLowerCase();

const yearFromSegment = (segment) => {
  const text = clean(segment);
  const key = text.toLowerCase();
  const mapped = YEAR_MAP[key];
  if (typeof mapped === "string" && mapped) return yearLabel(mapped.replace(/^y/i, "")) || null;

  let match = text.match(/^(?:year|class|level|yr)[\s._-]*([1-5])$/i);
  if (match) return yearLabel(match[1]);

  match = text.match(/^y([1-5])$/i);
  if (match) return yearLabel(match[1]);

  // Semester counts two per year: "Sem 5" belongs to the third year.
  match = text.match(/^(?:sem|semester)[\s._-]*(\d{1,2})$/i);
  if (match) return yearLabel(Math.ceil(Number.parseInt(match[1], 10) / 2));

  match = text.match(/^([1-5])(?:st|nd|rd|th)(?:[\s._-]*(?:year|class|sem|semester))?$/i);
  if (match) return yearLabel(match[1]);

  match = text.match(/^(i|ii|iii|iv|v)(?:[\s._-]*(?:year|class))?$/i);
  if (match) return yearLabel(ROMAN_YEARS[match[1].toLowerCase()]);

  return null;
};

const batchFromSegment = (segment) => {
  const text = clean(segment);
  const mapped = YEAR_MAP[text.toLowerCase()];
  if (typeof mapped === "string" && /^(19|20)\d{2}$/.test(mapped)) return mapped;

  let match = text.match(/^b(?:atch)?[\s._-]*((?:19|20)\d{2})(?:[\s._/-](?:\d{2}|\d{4}))?$/i);
  if (match) return match[1];

  match = text.match(/^((?:19|20)\d{2})(?:[-/]((?:19|20)?\d{2}))?$/);
  if (match) {
    const end = match[2];
    // "23-27" and "2023-2027" both mean the batch that started in 2023.
    if (!end || Number(end) > Number(match[1])) return match[1];
  }
  return null;
};

const isDomainSegment = (segment) => {
  const text = clean(segment).toLowerCase();
  return text.includes(".") && (WORKSPACE_DOMAIN.endsWith(text) || text.endsWith(WORKSPACE_DOMAIN));
};

/**
 * "/Students/BTech/CSE/2023" -> { year, branch, batch, segments }.
 * The deepest segment that is neither a container word nor a year/batch is the
 * branch, so the order of the real OU tree matters less. A flat "/Students"
 * path yields no year and no branch: nothing is invented.
 */
function parseOrgUnit(orgUnitPath) {
  const segments = String(orgUnitPath || "")
    .split("/")
    .map(clean)
    .filter((segment) => segment && !isDomainSegment(segment));

  let year = null;
  let batch = null;
  let branch = null;

  for (const segment of segments) {
    if (!year) year = yearFromSegment(segment);
    if (!batch) batch = batchFromSegment(segment);
    if (STOP_WORDS.has(segment.toLowerCase())) continue;
    if (yearFromSegment(segment) || batchFromSegment(segment)) continue;
    branch = canonicalBranch(segment);
  }

  if (!year && batch && CURRENT_ACAD_YEAR) {
    year = yearLabel(CURRENT_ACAD_YEAR - Number.parseInt(batch, 10) + 1);
  }

  return { year, branch, batch, segments };
}

/** A TEXT[] column comes back as an array; a hand-written or seeded value may
 * be the Postgres literal "{Y3,CSE}". Both mean the same list. */
function toList(value) {
  if (value == null) return [];
  if (Array.isArray(value)) {
    return value.map((entry) => clean(entry)).filter(Boolean);
  }
  const text = clean(value).replace(/^\{|\}$/g, "");
  return text
    ? text
        .split(",")
        .map((entry) => entry.replace(/^"|"$/g, "").trim())
        .filter(Boolean)
  : [];
}

const foldYear = (value) => {
  const text = clean(value);
  if (!text) return null;
  const label = yearLabel(text.replace(/^y/i, ""));
  return label || null;
};

/** Staff and admin OUs (/Faculty, /Staff) carry no academic year, so a year can
 * never be true or false about them. The role filter in server.js decides staff;
 * this only ever decides students. */
function isStaffAudience(user) {
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  return roles.some((role) => ["staff", "admin", "super_admin"].includes(String(role).toLowerCase()));
}

/**
 * The year/branch half of the audience test, kept apart from the role test in
 * server.js so that one stays as it was written. An empty list restricts
 * nothing, which is how every notice published before this feature behaves.
 */
function segmentMatches(user, notice) {
  const years = toList(notice?.audienceYears ?? notice?.audience_years);
  const branches = toList(notice?.audienceBranches ?? notice?.audience_branches);

  if (years.length) {
    const userYear = foldYear(user?.year);
    if (!userYear) {
      // A student this file knows nothing about is left out rather than let in:
      // a notice meant for one year must not reach the whole university.
      if (!isStaffAudience(user)) return false;
    } else if (!years.some((entry) => foldYear(entry) === userYear)) {
      return false;
    }
  }

  if (branches.length) {
    const userBranch = user?.branch ? foldBranch(user.branch) : null;
    if (!userBranch) return false;
    if (!branches.some((entry) => foldBranch(entry) === userBranch)) return false;
  }

  return true;
}

module.exports = {
  parseOrgUnit,
  segmentMatches,
  toList,
  canonicalBranch,
  foldBranch,
  foldYear,
  CURRENT_ACAD_YEAR
};
