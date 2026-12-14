// What an expert application must upload. The form checks this before uploading, the server again before it
// hands out upload links, and the storage bucket enforces the 2 MB limit and file types on its own.
export const MAX_DOC_BYTES = 2 * 1024 * 1024;

const PDF_OR_IMAGE = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const WORD = ["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export const DOC_RULES = {
  certificate: { label: "Certificates", noun: "certificates", min: 1, max: 3, types: PDF_OR_IMAGE, accept: ".pdf,.jpg,.jpeg,.png,.webp", formats: "PDF, JPG, PNG or WebP" },
  id: { label: "ID card", noun: "ID card", min: 1, max: 2, types: PDF_OR_IMAGE, accept: ".pdf,.jpg,.jpeg,.png,.webp", formats: "PDF, JPG, PNG or WebP" },
  resume: { label: "Resume", noun: "resume", min: 0, max: 1, types: ["application/pdf", ...WORD], accept: ".pdf,.doc,.docx", formats: "PDF or Word" },
} as const;
export type DocKind = keyof typeof DOC_RULES;
export type DocMeta = { kind: DocKind; type: string; size: number };

export const EXT: Record<string, string> = {
  "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "application/msword": "doc", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

// Some systems leave File.type empty (often for Word files), so fall back to the extension.
export function typeOf(file: { name: string; type: string }) {
  if (file.type) return file.type === "image/jpg" ? "image/jpeg" : file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return Object.keys(EXT).find((t) => EXT[t] === ext || (ext === "jpeg" && t === "image/jpeg")) ?? "";
}

// Creators prove their audience with links, so certificates are optional for them.
export const minDocs = (kind: DocKind, applicant: string) => (kind === "certificate" && applicant === "creator" ? 0 : DOC_RULES[kind].min);

// The first problem as a sentence for the applicant, or null when the set is fine.
export function checkDocs(docs: DocMeta[], applicant: string): string | null {
  if (docs.some((d) => !(d.kind in DOC_RULES))) return "Something went wrong with your files. Please pick them again.";
  for (const kind of Object.keys(DOC_RULES) as DocKind[]) {
    const rule = DOC_RULES[kind];
    const mine = docs.filter((d) => d.kind === kind);
    if (mine.length < minDocs(kind, applicant)) return `Please add your ${rule.noun}.`;
    if (mine.length > rule.max) return `${rule.label}: up to ${rule.max} ${rule.max === 1 ? "file" : "files"}.`;
    for (const d of mine) {
      if (!(rule.types as readonly string[]).includes(d.type)) return `${rule.label}: please use ${rule.formats}.`;
      if (!(d.size > 0)) return `${rule.label}: one of the files is empty.`;
      if (d.size > MAX_DOC_BYTES) return `${rule.label}: each file must be 2 MB or smaller.`;
    }
  }
  return null;
}
