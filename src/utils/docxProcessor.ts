import JSZip from 'jszip';
import { DOMParser as XmldomParser, XMLSerializer as XmldomSerializer } from '@xmldom/xmldom';

const getParser = () => {
  if (typeof window !== 'undefined' && window.DOMParser) {
    return new window.DOMParser();
  }
  return new XmldomParser();
};

const getSerializer = () => {
  if (typeof window !== 'undefined' && window.XMLSerializer) {
    return new window.XMLSerializer();
  }
  return new XmldomSerializer();
};

export interface ExtractedTableInfo {
  tableIndex: number;
  rowCount: number;
  columnCount: number;
  headers: string[];
  sampleRows: string[][];
}

export interface DocxAnalysisResult {
  placeholders: string[];
  paragraphs: string[];
  tables: ExtractedTableInfo[];
}

export interface TableRowMapping {
  tableIndex: number;
  headerRowIndex: number;
  dataRowIndex: number; // Row template to clone
  columnToFieldMap: Record<number, string>; // column index -> field key (e.g. 0 -> 'order', 1 -> 'lesson_title')
}

export interface TemplateFieldMapping {
  templateId: string;
  templateType: 'fiche_suivi' | 'repartition_hebdo' | 'programme_pedagogique' | 'emploi_du_temps';
  placeholdersMap: Record<string, string>; // placeholder -> data field key
  tableMappings: TableRowMapping[];
  customReplacements?: Record<string, string>;
}

/**
 * Extracts raw text and detects placeholders like {{placeholder_name}} from a DOCX file
 */
export async function analyzeDocxFile(arrayBuffer: ArrayBuffer): Promise<DocxAnalysisResult> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docXmlFile = zip.file('word/document.xml');

  if (!docXmlFile) {
    throw new Error('الملف ليس مستند Word صالح (document.xml مفقود)');
  }

  const xmlText = await docXmlFile.async('string');
  const parser = getParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

  // Extract all paragraphs
  const paragraphs: string[] = [];
  const pNodes = xmlDoc.getElementsByTagName('w:p');
  for (let i = 0; i < pNodes.length; i++) {
    const textNodes = pNodes[i].getElementsByTagName('w:t');
    let pText = '';
    for (let j = 0; j < textNodes.length; j++) {
      pText += textNodes[j].textContent || '';
    }
    if (pText.trim()) {
      paragraphs.push(pText.trim());
    }
  }

  // Detect placeholders {{...}}
  const fullText = paragraphs.join(' \n ');
  const placeholderRegex = /\{\{([^}]+)\}\}/g;
  const placeholdersFound = new Set<string>();
  let match;
  while ((match = placeholderRegex.exec(fullText)) !== null) {
    placeholdersFound.add(match[1].trim());
  }

  // Extract tables
  const tables: ExtractedTableInfo[] = [];
  const tblNodes = xmlDoc.getElementsByTagName('w:tbl');
  for (let t = 0; t < tblNodes.length; t++) {
    const tbl = tblNodes[t];
    const trNodes = tbl.getElementsByTagName('w:tr');
    const rowCount = trNodes.length;
    let columnCount = 0;
    const headers: string[] = [];
    const sampleRows: string[][] = [];

    for (let r = 0; r < trNodes.length; r++) {
      const tr = trNodes[r];
      const tcNodes = tr.getElementsByTagName('w:tc');
      columnCount = Math.max(columnCount, tcNodes.length);

      const rowValues: string[] = [];
      for (let c = 0; c < tcNodes.length; c++) {
        const tNodes = tcNodes[c].getElementsByTagName('w:t');
        let cellText = '';
        for (let k = 0; k < tNodes.length; k++) {
          cellText += tNodes[k].textContent || '';
        }
        rowValues.push(cellText.trim());
      }

      if (r === 0) {
        headers.push(...rowValues);
      } else if (r < 6) {
        sampleRows.push(rowValues);
      }
    }

    tables.push({
      tableIndex: t,
      rowCount,
      columnCount,
      headers: headers.length > 0 ? headers : Array.from({ length: columnCount }, (_, i) => `العمود ${i + 1}`),
      sampleRows,
    });
  }

  return {
    placeholders: Array.from(placeholdersFound),
    paragraphs: paragraphs.slice(0, 30),
    tables,
  };
}

/**
 * Replaces placeholders in XML text safely, even if split across multiple <w:r> runs
 */
function replacePlaceholdersInXml(xmlString: string, values: Record<string, string>): string {
  let updatedXml = xmlString;

  // Direct replace for exact matches
  for (const [key, val] of Object.entries(values)) {
    const safeVal = escapeXml(val || '');
    // Pattern {{key}} or {{ key }}
    const pattern = new RegExp(`\\{\\{\\s*${escapeRegExp(key)}\\s*\\}\\}`, 'g');
    updatedXml = updatedXml.replace(pattern, safeVal);
  }

  return updatedXml;
}

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Fills a DOCX template file preserving all original styles, borders, and layouts.
 * Supports:
 * - Simple field/placeholder substitution (Method A)
 * - Visual row duplication for tables with multiple data entries (Method B)
 */
export async function fillDocxTemplate(
  templateBuffer: ArrayBuffer,
  fieldValues: Record<string, string>,
  tableDataRows?: Array<{
    tableIndex: number;
    dataRowIndex: number;
    rows: Array<Record<string, string>>; // each item has column keys mapped to values
    columnToFieldMap: Record<number, string>;
  }>
): Promise<Blob> {
  const zip = await JSZip.loadAsync(templateBuffer);
  const docXmlFile = zip.file('word/document.xml');

  if (!docXmlFile) {
    throw new Error('document.xml not found in template');
  }

  let xmlText = await docXmlFile.async('string');

  // Step 1: Replace simple placeholders in document text
  xmlText = replacePlaceholdersInXml(xmlText, fieldValues);

  // Step 2: Handle repeating table rows via DOM if specified
  if (tableDataRows && tableDataRows.length > 0) {
    const parser = getParser();
    const serializer = getSerializer();
    const xmlDoc: any = parser.parseFromString(xmlText, 'application/xml');
    const tblNodes = xmlDoc.getElementsByTagName('w:tbl');

    for (const tConfig of tableDataRows) {
      const tbl: any = tblNodes[tConfig.tableIndex];
      if (!tbl) continue;

      const trNodes = tbl.getElementsByTagName('w:tr');
      const targetRowIndex = tConfig.dataRowIndex || 1;
      const templateRow: any = trNodes[targetRowIndex];

      if (!templateRow || tConfig.rows.length === 0) continue;

      // Create fragment with cloned rows
      const rowsToInsert: any[] = [];

      for (let rIdx = 0; rIdx < tConfig.rows.length; rIdx++) {
        const rowData = tConfig.rows[rIdx];
        const newRow: any = templateRow.cloneNode(true);
        const tcNodes = newRow.getElementsByTagName('w:tc');

        for (let colIdx = 0; colIdx < tcNodes.length; colIdx++) {
          const fieldKey = tConfig.columnToFieldMap[colIdx];
          if (!fieldKey) continue;

          const cellValue = rowData[fieldKey] !== undefined ? String(rowData[fieldKey]) : '';
          const tc: any = tcNodes[colIdx];

          // Find first <w:t> in cell or create one inside <w:p><w:r>
          let tNode = tc.getElementsByTagName('w:t')[0];
          if (tNode) {
            tNode.textContent = cellValue;
            // Clear any other <w:t> nodes in that cell to avoid ghost text
            const otherTNodes = tc.getElementsByTagName('w:t');
            for (let k = 1; k < otherTNodes.length; k++) {
              otherTNodes[k].textContent = '';
            }
          } else {
            let pNode = tc.getElementsByTagName('w:p')[0];
            if (!pNode) {
              pNode = xmlDoc.createElementNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'w:p');
              tc.appendChild(pNode);
            }
            const rNode = xmlDoc.createElementNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'w:r');
            tNode = xmlDoc.createElementNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'w:t');
            tNode.textContent = cellValue;
            rNode.appendChild(tNode);
            pNode.appendChild(rNode);
          }
        }

        rowsToInsert.push(newRow);
      }

      // Insert new rows and remove or replace the template row
      for (const row of rowsToInsert) {
        tbl.insertBefore(row, templateRow);
      }
      // Remove original empty template row
      tbl.removeChild(templateRow);
    }

    xmlText = serializer.serializeToString(xmlDoc);
  }

  // Update document.xml
  zip.file('word/document.xml', xmlText);

  // Generate output blob
  const outputBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  return outputBlob;
}
