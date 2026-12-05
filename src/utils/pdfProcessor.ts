/**
 * PDF template processor using pdf-lib.
 * Preserves original PDF page backgrounds, vector graphics, borders, and logos
 * while filling form fields or drawing visual text overlays.
 */
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface PdfFieldOverlay {
  id: string;
  pageIndex: number; // 0-based
  x: number;
  y: number; // from bottom-left
  width: number;
  height: number;
  fieldKey: string;
  label?: string;
  fontSize: number;
  align?: 'left' | 'right' | 'center';
}

export interface PdfAnalysisResult {
  pageCount: number;
  formFieldNames: string[];
  pageSize: { width: number; height: number };
}

/**
 * Inspects a PDF file for pages and fillable form fields
 */
export async function analyzePdfFile(arrayBuffer: ArrayBuffer): Promise<PdfAnalysisResult> {
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pageCount = pdfDoc.getPageCount();
  const firstPage = pdfDoc.getPage(0);
  const { width, height } = firstPage.getSize();

  const formFieldNames: string[] = [];
  try {
    const form = pdfDoc.getForm();
    const fields = form.getFields();
    for (const f of fields) {
      formFieldNames.push(f.getName());
    }
  } catch (e) {
    // PDF may not have an interactive form, which is normal for flat templates
  }

  return {
    pageCount,
    formFieldNames,
    pageSize: { width, height },
  };
}

/**
 * Fills an existing PDF template with field values.
 * If form fields exist, fills them.
 * Also renders visual overlays directly onto the existing background page.
 */
export async function fillPdfTemplate(
  templateBuffer: ArrayBuffer,
  fieldValues: Record<string, string>,
  overlays: PdfFieldOverlay[] = []
): Promise<Blob> {
  const pdfDoc = await PDFDocument.load(templateBuffer, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // 1. Try filling interactive form fields if present
  try {
    const form = pdfDoc.getForm();
    for (const [key, val] of Object.entries(fieldValues)) {
      try {
        const textField = form.getTextField(key);
        if (textField) {
          textField.setText(val);
        }
      } catch (err) {
        // Field might not exist or might be another type
      }
    }
  } catch (e) {
    // No AcroForm, proceed to overlays
  }

  // 2. Render visual field overlays over the page
  const pageCount = pdfDoc.getPageCount();
  for (const overlay of overlays) {
    if (overlay.pageIndex >= pageCount) continue;
    const page = pdfDoc.getPage(overlay.pageIndex);
    const value = fieldValues[overlay.fieldKey] || '';
    if (!value) continue;

    const fontSize = overlay.fontSize || 10;
    const textWidth = font.widthOfTextAtSize(value, fontSize);

    let drawX = overlay.x;
    if (overlay.align === 'center') {
      drawX = overlay.x + (overlay.width - textWidth) / 2;
    } else if (overlay.align === 'right') {
      drawX = overlay.x + overlay.width - textWidth;
    }

    page.drawText(value, {
      x: Math.max(overlay.x, drawX),
      y: overlay.y,
      size: fontSize,
      font: font,
      color: rgb(0.1, 0.1, 0.1),
    });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as any], { type: 'application/pdf' });
}
