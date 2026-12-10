/**
 * Checks the Heist maths engine against the NCERT chapter's own examples and exercises.
 * Run: npx jiti scripts/check-heist-math.ts
 */
import { classify, equivalent, isolatedVar, parseEquation, ratios, solvePair, type Equation } from "../src/heist/math/linear";
import { fmt, parseQ } from "../src/heist/math/rational";

let fails = 0;
let passes = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) passes++;
  else {
    fails++;
    console.log(`  FAIL ${name} ${detail}`);
  }
};

const XY: [string, string] = ["x", "y"];
const P = (t: string, vars: string[] = ["x", "y"]): Equation => {
  const r = parseEquation(t, vars);
  if (!r.ok) throw new Error(`could not parse "${t}": ${r.error}`);
  return r.value;
};
const sol = (a: string, b: string, vars: [string, string] = XY) => {
  const s = solvePair(P(a, vars), P(b, vars), vars);
  return s ? vars.map((v) => fmt(s[v])).join(",") : "none";
};

// --- Solutions (NCERT examples and exercises 3.2, 3.3) ---
check("Ex 4 substitution", sol("7x - 15y = 2", "x + 2y = 3") === "49/29,19/29", sol("7x - 15y = 2", "x + 2y = 3"));
check("Ex 3.2 1(i)", sol("x + y = 14", "x - y = 4") === "9,5");
check("Ex 3.2 1(ii) fractions", sol("s - t = 3", "s/3 + t/2 = 6", ["s", "t"]) === "9,6");
check("Ex 3.2 1(iv) decimals", sol("0.2x + 0.3y = 1.3", "0.4x + 0.5y = 2.3") === "2,3");
check("Ex 3.2 1(vi)", sol("3x/2 - 5y/3 = -2", "x/3 + y/2 = 13/6") === "2,3");
check("Ex 5 ages", sol("s - 7 = 7(t - 7)", "s + 3 = 3(t + 3)", ["s", "t"]) === "42,12");
check("Ex 8 incomes", sol("9x - 4y = 2000", "7x - 3y = 2000") === "2000,4000");
check("Ex 3.3 1(i)", sol("x + y = 5", "2x - 3y = 4") === "19/5,6/5");
check("Ex 3.3 1(iii)", sol("3x - 5y - 4 = 0", "9x = 2y + 7") === "9/13,-5/13");
check("Ex 3.3 1(iv)", sol("x/2 + 2y/3 = -1", "x - y/3 = 3") === "2,-3");
check("Ex 3.1 1(ii) pens", sol("5x + 7y = 50", "7x + 5y = 46") === "3,5");

// --- Classification (Table 3.1, Exercise 3.1 Q2–Q4, Examples 6, 7, 9) ---
const kind = (a: string, b: string) => classify(P(a), P(b), XY);
check("Table 3.1 (i)", kind("x - 2y = 0", "3x + 4y - 20 = 0") === "unique");
check("Table 3.1 (ii)", kind("2x + 3y - 9 = 0", "4x + 6y - 18 = 0") === "infinite");
check("Table 3.1 (iii)", kind("x + 2y - 4 = 0", "2x + 4y - 12 = 0") === "none");
check("Ex 3.1 2(i)", kind("5x - 4y + 8 = 0", "7x + 6y - 9 = 0") === "unique");
check("Ex 3.1 2(ii)", kind("9x + 3y + 12 = 0", "18x + 6y + 24 = 0") === "infinite");
check("Ex 3.1 2(iii)", kind("6x - 3y + 10 = 0", "2x - y + 9 = 0") === "none");
check("Ex 3.1 3(ii)", kind("2x - 3y = 8", "4x - 6y = 9") === "none");
check("Ex 3.1 3(iii)", kind("3x/2 + 5y/3 = 7", "9x - 10y = 14") === "unique");
check("Ex 3.1 3(iv)", kind("5x - 3y = 11", "-10x + 6y = -22") === "infinite");
check("Ex 3.1 3(v)", kind("4x/3 + 2y = 8", "2x + 3y = 12") === "infinite");
check("Ex 2 coincident", kind("5x - 8y + 1 = 0", "3x - 24y/5 + 3/5 = 0") === "infinite");
check("Ex 6", kind("2x + 3y = 9", "4x + 6y = 18") === "infinite");
check("Ex 9", kind("2x + 3y = 8", "4x + 6y = 7") === "none");

// --- Ratios (Table 3.1 row 1: 1/3, -2/4, 0/-20) ---
const r = ratios(P("x - 2y = 0"), P("3x + 4y - 20 = 0"), XY);
check("ratio a", r.a !== null && fmt(r.a) === "1/3");
check("ratio b", r.b !== null && fmt(r.b) === "-1/2");
check("ratio c", r.c !== null && fmt(r.c) === "0");
const r2 = ratios(P("2x + 3y - 9 = 0"), P("4x + 6y - 18 = 0"), XY);
check("ratio c (ii)", r2.c !== null && fmt(r2.c) === "1/2");

// --- Equivalent ways of writing the same line ---
const base = P("y - x = 2").form;
for (const t of ["-x + y - 2 = 0", "2y = 2x + 4", "y = x + 2", "x - y + 2 = 0", "x + 2 = y", "3(y - x) = 6"]) check(`same line: ${t}`, equivalent(base, P(t).form));
for (const t of ["x - y = 2", "y = x - 2", "y = 2x + 2", "x + y = 2"]) check(`different line: ${t}`, !equivalent(base, P(t).form));

// --- "Write one variable in terms of the other" ---
check("isolated x", isolatedVar(P("x = 3 - 2y")) === "x");
check("isolated on the right", isolatedVar(P("3 - 2y = x")) === "x");
check("not isolated", isolatedVar(P("x + 2y = 3")) === null);
check("not isolated (2x)", isolatedVar(P("2x = 3 - 2y")) === null);
check("not isolated (x on both sides)", isolatedVar(P("x = 3 - 2y + x")) === null);

// --- Things a student might type that must be refused politely ---
for (const t of ["xy = 3", "2x + 3z = 1", "x =", "= 4", "x = = 2", "2x + (3y = 4", "x / y = 2", "x = 4 / 0"]) {
  const res = parseEquation(t, ["x", "y"]);
  check(`refuses "${t}"`, !res.ok, res.ok ? "" : `(${res.error})`);
}
check("unicode minus", sol("x − y = 4", "x + y = 14") === "9,5");
check("implicit times", sol("2(x + 1) = y", "x + y = 8") === "2,6");

// --- Fraction entry ---
check("parse 49/29", fmt(parseQ("49/29")!) === "49/29");
check("parse -3", fmt(parseQ("−3")!) === "-3");
check("parse 0.25", fmt(parseQ("0.25")!) === "1/4");
check("parse 6/-4", fmt(parseQ("6/-4")!) === "-3/2");

// --- Our own puzzle numbers (docs/job-01) ---
check("gate", sol("x + y = 12", "y - x = 2") === "5,7");
check("hall C", sol("x + y = 5", "2x - y = 1") === "2,3");
check("hall A", kind("2x - y = -2", "4x - 2y = -4") === "infinite");
check("hall B", kind("x + y = 2", "x + y = 5") === "none");
check("fuse 1", kind("4x + 3y = 7", "2x - 5y = 1") === "unique");
check("fuse 2", kind("3x - 6y = 9", "x - 2y = 3") === "infinite");
check("fuse 3", kind("5x + 10y = 12", "x + 2y = 3") === "none");
check("fuse 4", kind("6x + 4y = 3", "9x + 6y = 2") === "none");
check("safe", sol("s - 4 = 16(g - 4)", "s + 4 = 6(g + 4)", ["s", "g"]) === "68,8");
check("drawer", kind("3x + 2y = 40", "6x + 4y = 80") === "infinite");
check("vault", sol("3x + 4y = 190", "5x + 2y = 200") === "30,25");
check("decoy", kind("x + 2y = 5", "3x + 6y = 12") === "none");
check("box", sol("x + y = 9", "y - x = 3") === "3,6");
check("taxi", sol("f + 6k = 64", "f + 11k = 104", ["f", "k"]) === "16,8");

console.log(fails ? `${fails} failed, ${passes} passed` : `All ${passes} checks passed.`);
process.exitCode = fails ? 1 : 0;
