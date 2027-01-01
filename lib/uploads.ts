import "server-only";
// Looks inside every file before we keep it. A file's name and the type a
// browser claims can both be made up, so the type comes from the bytes. Files
// that can run something (macros, scripts in a PDF or an SVG) are turned away.
// This is not a virus scanner: it has no list of known viruses.

export type Checked = { ok: true; type: string; ext: string } | { ok: false; error: string };

const OFFICE = "application/vnd.openxmlformats-officedocument";
const no = (error: string): Checked => ({ ok: false, error });
const yes = (type: string, ext: string): Checked => ({ ok: true, type, ext });

export function checkUpload(b: Buffer): Checked {
  const at = (from: number, to: number) => b.toString("latin1", from, to);
  if (b.length < 12) return no("That file is empty.");

  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return yes("image/jpeg", "jpg");
  if (at(0, 8) === "\x89PNG\r\n\x1a\n") return yes("image/png", "png");
  if (at(0, 4) === "RIFF" && at(8, 12) === "WEBP") return yes("image/webp", "webp");
  if (at(0, 6) === "GIF87a" || at(0, 6) === "GIF89a") return yes("image/gif", "gif");

  if (at(0, 5) === "%PDF-") {
    if (/\/(JavaScript|Launch|EmbeddedFiles?|RichMedia)\b|\/JS\s*[(<\d]/.test(b.toString("latin1"))) {
      return no("That PDF has a script or another file inside it. Print it to a new PDF and try again.");
    }
    return yes("application/pdf", "pdf");
  }

  if (at(0, 4) === "PK\x03\x04") {
    const inside = b.toString("latin1");
    if (/vbaProject|activeX/i.test(inside)) return no("That file has macros in it. Save it without macros and try again.");
    if (inside.includes("[Content_Types].xml")) {
      if (inside.includes("word/document")) return yes(`${OFFICE}.wordprocessingml.document`, "docx");
      if (inside.includes("xl/workbook")) return yes(`${OFFICE}.spreadsheetml.sheet`, "xlsx");
      if (inside.includes("ppt/presentation")) return yes(`${OFFICE}.presentationml.presentation`, "pptx");
    }
    return no("We can't take zip files.");
  }

  // Word, Excel and PowerPoint files from before 2007 can hide macros.
  if (b.readUInt32BE(0) === 0xd0cf11e0) return no("That's an older Office file. Save it as .docx, .xlsx, .pptx or PDF and try again.");

  // Plain words only. Anything that starts like a web page or an SVG is out.
  if (!b.includes(0) && !b.toString("utf8").includes("\ufffd")) {
    if (/^\s*<|<(script|svg|html|iframe)\b/i.test(b.toString("utf8"))) return no("We can't take web pages or SVG files. Use a PNG or JPG for pictures.");
    return yes("text/plain", "txt");
  }
  return no("That kind of file isn't supported. Try an image, PDF or Office file.");
}
