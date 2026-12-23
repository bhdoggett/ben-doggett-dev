// Prints resume/resume.html to PDF with headless Chrome.
// Usage: npm run resume:pdf [-- output.pdf]
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const source = join(root, "resume/resume.html");
const output = resolve(
  process.argv[2] ?? join(root, "public/assets/ben_doggett_resume.pdf"),
);

const chrome = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));

if (!chrome) {
  throw new Error("Chrome not found. Set CHROME_PATH to its executable.");
}

// A separate profile keeps this working while Chrome is already open. Print to
// a temporary file so a failed run can't be mistaken for a fresh export.
const workDir = mkdtempSync(join(tmpdir(), "resume-"));
const printed = join(workDir, "resume.pdf");

try {
  execFileSync(
    chrome,
    [
      "--headless",
      "--disable-gpu",
      "--no-first-run",
      `--user-data-dir=${join(workDir, "profile")}`,
      "--no-pdf-header-footer",
      `--print-to-pdf=${printed}`,
      pathToFileURL(source).href,
    ],
    { stdio: "pipe", timeout: 60_000 },
  );

  const pdf = readFileSync(printed);
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
  writeFileSync(output, pdf);
  console.log(`Wrote ${output} (pages: ${pages})`);
} finally {
  rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
}
