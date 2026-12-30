const assert = require("assert");

const base = require("../noticeAudience");

const results = [];
const check = (name, fn) => {
  try {
    fn();
    results.push(`  ok  ${name}`);
  } catch (err) {
    results.push(`  FAIL ${name}\n       ${err.message}`);
    process.exitCode = 1;
  }
};

console.log("[noticeAudience] parsing OU paths (default config)");

check("degree + branch + intake year", () => {
  const parsed = base.parseOrgUnit("/Students/BTech/CSE/2023");
  assert.strictEqual(parsed.branch, "CSE");
  assert.strictEqual(parsed.batch, "2023");
  assert.strictEqual(parsed.year, null, "no year label in the path, and CURRENT_ACAD_YEAR unset");
});

check("labelled year, branch in any order", () => {
  const parsed = base.parseOrgUnit("/Students/3rd Year/CSE");
  assert.strictEqual(parsed.year, "Y3");
  assert.strictEqual(parsed.branch, "CSE");
});

check("Year N above the branch", () => {
  const parsed = base.parseOrgUnit("/Students/BTech/Year 2/AIML");
  assert.strictEqual(parsed.year, "Y2");
  assert.strictEqual(parsed.branch, "AIML");
});

check("semesters count two to a year", () => {
  const parsed = base.parseOrgUnit("/Students/Sem 5/Mechanical");
  assert.strictEqual(parsed.year, "Y3");
  assert.strictEqual(parsed.branch, "Mechanical");
});

check("flat OU invents nothing", () => {
  const parsed = base.parseOrgUnit("/Students");
  assert.deepStrictEqual([parsed.year, parsed.branch, parsed.batch], [null, null, null]);
});

check("container words are never a branch", () => {
  const parsed = base.parseOrgUnit("/dypiu.ac.in/Students/BTech/Computer Science/IV");
  assert.strictEqual(parsed.branch, "Computer Science");
  assert.strictEqual(parsed.year, "Y4");
});

check("staff OU keeps its department", () => {
  const parsed = base.parseOrgUnit("/Faculty/Bioengineering");
  assert.strictEqual(parsed.branch, "Bioengineering");
  assert.strictEqual(parsed.year, null);
});

console.log("[noticeAudience] intake year becomes a year when CURRENT_ACAD_YEAR is set");

process.env.CURRENT_ACAD_YEAR = "2026";
delete require.cache[require.resolve("../noticeAudience")];
const withAcad = require("../noticeAudience");

check("2023 intake is the 4th year of the 2026 academic year", () => {
  const parsed = withAcad.parseOrgUnit("/Students/BTech/CSE/Batch 2023-2027");
  assert.strictEqual(parsed.batch, "2023");
  assert.strictEqual(parsed.year, "Y4");
  assert.strictEqual(parsed.branch, "CSE");
});

check("branch aliases fold to one audience", () => {
  process.env.OU_BRANCH_MAP = '{"cs":"CSE","computer science":"CSE"}';
  delete require.cache[require.resolve("../noticeAudience")];
  const aliased = require("../noticeAudience");
  assert.strictEqual(aliased.parseOrgUnit("/Students/BTech/CS/Y1").branch, "CSE");
  assert.strictEqual(aliased.parseOrgUnit("/Students/Computer Science/Y1").branch, "CSE");
  assert.strictEqual(
    aliased.segmentMatches({ year: "Y1", branch: "Computer Science" }, { audience_branches: ["cse"] }),
    true,
    "an aliased branch matches a notice addressed to the folded name"
  );
  delete process.env.OU_BRANCH_MAP;
  delete require.cache[require.resolve("../noticeAudience")];
  require("../noticeAudience");
});

check("a branch is stored as spelled but compared without case", () => {
  assert.strictEqual(base.canonicalBranch("Bioengineering"), "Bioengineering");
  assert.strictEqual(base.foldBranch("Bioengineering"), base.foldBranch("bioENGINEERING"));
});

delete process.env.CURRENT_ACAD_YEAR;

console.log("[noticeAudience] the audience test");

check("an unrestricted notice reaches everyone, as before this feature", () => {
  assert.strictEqual(base.segmentMatches({ year: null, branch: null }, {}), true);
  assert.strictEqual(base.segmentMatches({ year: "Y2", branch: "AIML" }, { audience_years: null, audience_branches: "{}" }), true);
});

check("a year restriction only admits that year", () => {
  const notice = { audience_years: ["Y3"] };
  assert.strictEqual(base.segmentMatches({ year: "Y3", branch: "CSE" }, notice), true);
  assert.strictEqual(base.segmentMatches({ year: "Y2", branch: "CSE" }, notice), false);
  assert.strictEqual(base.segmentMatches({ year: null, branch: "CSE" }, notice), false, "unclassified students are not leaked a targeted notice");
});

check("year and branch are both honoured", () => {
  const notice = { audience_years: ["Y3"], audience_branches: ["CSE"] };
  assert.strictEqual(base.segmentMatches({ year: "Y3", branch: "CSE" }, notice), true);
  assert.strictEqual(base.segmentMatches({ year: "Y3", branch: "AIML" }, notice), false);
  assert.strictEqual(base.segmentMatches({ year: "Y2", branch: "CSE" }, notice), false);
});

check("a year never excludes staff, whose OU has no year in it", () => {
  const notice = { audience_years: ["Y3"] };
  assert.strictEqual(base.segmentMatches({ year: null, branch: null, roles: ["staff"] }, notice), true);
  assert.strictEqual(base.segmentMatches({ year: "Y3", branch: null, roles: ["student"] }, notice), true);
  assert.strictEqual(
    base.segmentMatches({ year: null, branch: "AIML", roles: ["staff"] }, { audience_branches: ["CSE"] }),
    false,
    "a staff OU does carry a department, so a branch restriction still applies"
  );
});

check("matching ignores case and the Y prefix", () => {
  const notice = { audience_years: ["y3", "Y4"], audience_branches: ["cse"] };
  assert.strictEqual(base.segmentMatches({ year: "3", branch: "CSE" }, notice), true);
});

check("a Postgres array literal is read like an array", () => {
  assert.deepStrictEqual(base.toList("{Y3,CSE}"), ["Y3", "CSE"]);
  assert.deepStrictEqual(base.toList(["Y3", " CSE "]), ["Y3", "CSE"]);
  assert.deepStrictEqual(base.toList(null), []);
  assert.strictEqual(base.segmentMatches({ year: "Y3", branch: "CSE" }, { audience_years: "{Y3}", audience_branches: "{CSE}" }), true);
});

console.log(results.join("\n"));
console.log(process.exitCode ? "[noticeAudience] FAILED" : "[noticeAudience] all checks passed");
