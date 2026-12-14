import { describe, expect, it } from "vitest";
import { checkDocs, MAX_DOC_BYTES, typeOf, type DocMeta } from "./expert-docs";

const pdf = (kind: DocMeta["kind"], size = 500_000): DocMeta => ({ kind, type: "application/pdf", size });

describe("expert documents", () => {
  it("needs a certificate and an ID card; the resume is optional", () => {
    expect(checkDocs([pdf("certificate"), pdf("id")], "coach")).toBeNull();
    expect(checkDocs([pdf("certificate"), pdf("id"), pdf("resume")], "coach")).toBeNull();
    expect(checkDocs([pdf("id")], "coach")).toBe("Please add your certificates.");
    expect(checkDocs([pdf("certificate")], "coach")).toBe("Please add your ID card.");
    expect(checkDocs([pdf("id")], "creator")).toBeNull(); // creators show links, not certificates
  });

  it("allows 2 MB per file and nothing bigger", () => {
    expect(checkDocs([pdf("certificate", MAX_DOC_BYTES), pdf("id")], "coach")).toBeNull();
    expect(checkDocs([pdf("certificate", MAX_DOC_BYTES + 1), pdf("id")], "coach")).toBe("Certificates: each file must be 2 MB or smaller.");
    expect(checkDocs([pdf("certificate"), pdf("id"), pdf("resume", 3_000_000)], "coach")).toBe("Resume: each file must be 2 MB or smaller.");
    expect(checkDocs([pdf("certificate", 0), pdf("id")], "coach")).toBe("Certificates: one of the files is empty.");
  });

  it("limits file counts and types", () => {
    expect(checkDocs([pdf("certificate"), pdf("certificate"), pdf("certificate"), pdf("certificate"), pdf("id")], "coach")).toBe("Certificates: up to 3 files.");
    expect(checkDocs([pdf("certificate"), pdf("id"), pdf("resume"), pdf("resume")], "coach")).toBe("Resume: up to 1 file.");
    expect(checkDocs([{ kind: "certificate", type: "application/zip", size: 10 }, pdf("id")], "coach")).toBe("Certificates: please use PDF, JPG, PNG or WebP.");
    expect(checkDocs([pdf("certificate"), { kind: "id", type: "application/msword", size: 10 }], "coach")).toBe("ID card: please use PDF, JPG, PNG or WebP.");
    expect(checkDocs([pdf("certificate"), pdf("id"), { kind: "resume", type: "application/msword", size: 10 }], "coach")).toBeNull();
    expect(checkDocs([pdf("certificate"), pdf("id"), { kind: "selfie" as DocMeta["kind"], type: "image/png", size: 10 }], "coach")).toMatch(/pick them again/);
  });

  it("reads the type from the extension when the browser leaves it empty", () => {
    expect(typeOf({ name: "CV.DOCX", type: "" })).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(typeOf({ name: "id.jpeg", type: "" })).toBe("image/jpeg");
    expect(typeOf({ name: "id.jpg", type: "image/jpg" })).toBe("image/jpeg");
    expect(typeOf({ name: "cert.png", type: "image/png" })).toBe("image/png");
    expect(typeOf({ name: "notes.txt", type: "" })).toBe("");
  });
});
