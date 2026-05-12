import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Registration } from "@/types/registration";

const PAGE_WIDTH = 297.64;
const PAGE_HEIGHT = 419.53;
const BORDER_INSET = 16;
const BORDER_WIDTH = 4;

export async function buildNameTagPdf(
  reg: Registration,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Black border rectangle inset from edges
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_WIDTH - BORDER_INSET * 2,
    height: PAGE_HEIGHT - BORDER_INSET * 2,
    borderColor: rgb(0, 0, 0),
    borderWidth: BORDER_WIDTH,
  });

  // "EVENT PASS" label near the top
  const labelText = "EVENT PASS";
  const labelSize = 12;
  const labelWidth = helvetica.widthOfTextAtSize(labelText, labelSize);
  page.drawText(labelText, {
    x: (PAGE_WIDTH - labelWidth) / 2,
    y: PAGE_HEIGHT - BORDER_INSET - 28,
    size: labelSize,
    font: helvetica,
    color: rgb(0, 0, 0),
  });

  // Name centered around y=60% of page height, auto-shrink to fit width
  const maxNameWidth = PAGE_WIDTH - (BORDER_INSET + 12) * 2;
  let nameSize = 28;
  const nameText = reg.name || "";
  while (
    nameSize > 8 &&
    helveticaBold.widthOfTextAtSize(nameText, nameSize) > maxNameWidth
  ) {
    nameSize -= 1;
  }
  const nameWidth = helveticaBold.widthOfTextAtSize(nameText, nameSize);
  const nameY = PAGE_HEIGHT * 0.6;
  page.drawText(nameText, {
    x: (PAGE_WIDTH - nameWidth) / 2,
    y: nameY,
    size: nameSize,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });

  // Organization (if present) centered below the name
  if (reg.organization && reg.organization.trim().length > 0) {
    const orgText = reg.organization;
    const orgSize = 14;
    let orgDrawSize = orgSize;
    while (
      orgDrawSize > 6 &&
      helvetica.widthOfTextAtSize(orgText, orgDrawSize) > maxNameWidth
    ) {
      orgDrawSize -= 1;
    }
    const orgWidth = helvetica.widthOfTextAtSize(orgText, orgDrawSize);
    page.drawText(orgText, {
      x: (PAGE_WIDTH - orgWidth) / 2,
      y: nameY - nameSize - 8,
      size: orgDrawSize,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
  }

  // RefCode at the bottom third
  const refText = `REF: ${reg.refCode}`;
  const refSize = 22;
  let refDrawSize = refSize;
  while (
    refDrawSize > 8 &&
    helveticaBold.widthOfTextAtSize(refText, refDrawSize) > maxNameWidth
  ) {
    refDrawSize -= 1;
  }
  const refWidth = helveticaBold.widthOfTextAtSize(refText, refDrawSize);
  page.drawText(refText, {
    x: (PAGE_WIDTH - refWidth) / 2,
    y: PAGE_HEIGHT / 3,
    size: refDrawSize,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });

  return await pdfDoc.save();
}
