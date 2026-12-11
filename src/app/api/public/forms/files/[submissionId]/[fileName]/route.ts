import { NextResponse, type NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { get as getBlob } from "@vercel/blob";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ submissionId: string; fileName: string }> };

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  pdf: "application/pdf",
  csv: "text/csv; charset=utf-8",
};

export async function GET(_request: NextRequest, context: Context) {
  const { submissionId, fileName } = await context.params;
  if (!/^[\da-f-]{36}$/i.test(submissionId) || !/^[\da-f-]{36}\.(png|jpg|gif|webp|pdf|csv)$/i.test(fileName)) {
    return NextResponse.json({ message: "File not found." }, { status: 404 });
  }

  const submission = await prisma.formSubmission.findUnique({
    where: { id: submissionId },
    select: { data: true },
  });
  const files = submission?.data && typeof submission.data === "object" && !Array.isArray(submission.data)
    ? (submission.data as Record<string, unknown>)._files
    : null;
  const fileRecord = Array.isArray(files)
    ? files.find((file) => file && typeof file === "object" && (file as Record<string, unknown>).name === fileName) as Record<string, unknown> | undefined
    : undefined;

  if (!fileRecord) {
    return NextResponse.json({ message: "File not found." }, { status: 404 });
  }

  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  const headers = {
    "Content-Type": MIME_BY_EXTENSION[extension] || "application/octet-stream",
    "Content-Disposition": `attachment; filename="upload.${extension}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };

  try {
    if (fileRecord.storage === "blob") {
      if (typeof fileRecord.blobUrl !== "string") {
        return NextResponse.json({ message: "File not found." }, { status: 404 });
      }
      const blob = await getBlob(fileRecord.blobUrl, { access: "private", useCache: false });
      if (!blob || blob.statusCode !== 200 || !blob.stream) {
        return NextResponse.json({ message: "File not found." }, { status: 404 });
      }
      return new Response(blob.stream, { headers });
    }
    if (fileRecord.storage !== undefined && fileRecord.storage !== "local") {
      return NextResponse.json({ message: "File not found." }, { status: 404 });
    }

    // Backwards compatibility for existing submissions saved to local disk.
    const bytes = await readFile(path.join(process.cwd(), "public", "uploads", "forms", submissionId, fileName));
    return new Response(bytes, { headers });
  } catch {
    return NextResponse.json({ message: "File not found." }, { status: 404 });
  }
}
