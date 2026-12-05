/**
 * Default administrative document templates and initial seed data for vocational training.
 * Generates genuine OpenXML DOCX template binaries and provides default visual/placeholder mappings.
 */
import JSZip from 'jszip';
import { Curriculum } from './curriculumMath';
import { Timetable } from './timetablePlanner';
import { TemplateFieldMapping } from './docxProcessor';

export interface DocumentTemplateMeta {
  id: string;
  nameAr: string;
  nameFr: string;
  type: 'fiche_suivi' | 'repartition_hebdo' | 'programme_pedagogique' | 'emploi_du_temps';
  format: 'docx' | 'pdf';
  fileName: string;
  descriptionAr: string;
  descriptionFr: string;
  isDefault: boolean;
  version: string;
  uploadedAt: string;
  mapping: TemplateFieldMapping;
}

/**
 * Creates an authentic DOCX binary file for "بطاقة متابعة تطبيق البرنامج"
 * with official vocational training header, parameters, and table.
 */
export async function createDefaultFicheSuiviDocx(): Promise<ArrayBuffer> {
  const zip = new JSZip();

  // [Content_Types].xml
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`
  );

  // _rels/.rels
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  // word/_rels/document.xml.rels
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  // word/styles.xml
  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Cairo" w:hAnsi="Cairo" w:cs="Cairo"/>
        <w:sz w:val="22"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>`
  );

  // word/document.xml with official table and {{placeholders}}
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <!-- Header -->
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t>الجمهورية الجزائرية الديمقراطية الشعبية</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>وزارة التكوين والتعليم المهنيين</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t>{{institution_name}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="30"/><w:u w:val="single"/></w:rPr><w:t>بطاقة متابعة تطبيق البرنامج البيداغوجي</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:i/><w:sz w:val="20"/></w:rPr><w:t>FICHE DE SUIVI DE L'APPLICATION DU PROGRAMME</w:t></w:r>
    </w:p>
    <w:p><w:r><w:t></w:t></w:r></w:p>

    <!-- Metadata Section -->
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الأستاذ (Formateur): </w:t></w:r>
      <w:r><w:t>{{teacher_name}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   السنة التكوينية (Année): </w:t></w:r>
      <w:r><w:t>{{academic_year}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الشعبة / التخصص (Spécialité): </w:t></w:r>
      <w:r><w:t>{{specialty}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   المستوى (Niveau): </w:t></w:r>
      <w:r><w:t>{{training_level}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الفوج (Groupe): </w:t></w:r>
      <w:r><w:t>{{group_name}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   المقياس / المادة (Module): </w:t></w:r>
      <w:r><w:t>{{subject_name}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الحجم الساعي الرسمي (Vol. Horaire Alloué): </w:t></w:r>
      <w:r><w:t>{{allocated_hours}} سا</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   المنجز (Réalisé): </w:t></w:r>
      <w:r><w:t>{{completed_hours}} سا</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   المتبقي (Reste): </w:t></w:r>
      <w:r><w:t>{{remaining_hours}} سا</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   النسبة (%): </w:t></w:r>
      <w:r><w:t>{{completion_percentage}}%</w:t></w:r>
    </w:p>
    <w:p><w:r><w:t></w:t></w:r></w:p>

    <!-- Table of Lessons -->
    <w:tbl>
      <w:tblPr>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
        </w:tblBorders>
      </w:tblPr>
      <!-- Header Row -->
      <w:tr>
        <w:tc><w:tcPr><w:tcW w:w="800" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>الرقم (N°)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>عنوان الدرس / المحتوى (Intitulé de la leçon)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>المبرمج (Prévu)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>المنجز (Réalisé)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1000" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>المتبقي (Reste)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>تاريخ الإنجاز (Date)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>الملاحظات (Observations)</w:t></w:r></w:p></w:tc>
      </w:tr>
      <!-- Data Template Row (Row index 1 - Replicated for each lesson) -->
      <w:tr>
        <w:tc><w:tcPr><w:tcW w:w="800" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{lesson_order}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>{{lesson_title}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{lesson_allocated}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{lesson_completed}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1000" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{lesson_remaining}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{lesson_date}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>{{lesson_obs}}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>

    <w:p><w:r><w:t></w:t></w:r></w:p>
    <!-- Signatures -->
    <w:tbl>
      <w:tblPr>
        <w:tblBorders>
          <w:top w:val="none"/>
          <w:left w:val="none"/>
          <w:bottom w:val="none"/>
          <w:right w:val="none"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:tcPr><w:tcW w:w="5500" w:type="dxa"/></w:tcPr><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>تأشيرة الأستاذ (Visa du formateur):</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="5500" w:type="dxa"/></w:tcPr><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>تأشيرة مصلحة التكوين (Visa de la direction):</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>`;

  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({ type: 'arraybuffer' });
}

/**
 * Creates an authentic DOCX binary file for "جدول التوزيع الزمني الأسبوعي"
 */
export async function createDefaultRepartitionHebdoDocx(): Promise<ArrayBuffer> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t>الجمهورية الجزائرية الديمقراطية الشعبية</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t>وزارة التكوين والتعليم المهنيين</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="28"/><w:u w:val="single"/></w:rPr><w:t>جدول التوزيع الزمني الأسبوعي للدروس</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:i/><w:sz w:val="20"/></w:rPr><w:t>TABLEAU DE RÉPARTITION HEBDOMADAIRE DES ENSEIGNEMENTS</w:t></w:r>
    </w:p>
    <w:p><w:r><w:t></w:t></w:r></w:p>

    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الأسبوع رقم (Semaine N°): </w:t></w:r>
      <w:r><w:t>{{week_number}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   الفترة من (Période du): </w:t></w:r>
      <w:r><w:t>{{week_start}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t> إلى (Au): </w:t></w:r>
      <w:r><w:t>{{week_end}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>الأستاذ (Formateur): </w:t></w:r>
      <w:r><w:t>{{teacher_name}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   الشعبة والتخصص (Spécialité): </w:t></w:r>
      <w:r><w:t>{{specialty}}</w:t></w:r>
      <w:r><w:rPr><w:b/></w:rPr><w:t>   |   الفوج (Groupe): </w:t></w:r>
      <w:r><w:t>{{group_name}}</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:rPr><w:b/></w:rPr><w:t>المجموع الأسبوعي للساعات (Total Heures): </w:t></w:r>
      <w:r><w:t>{{weekly_total_hours}} سا</w:t></w:r>
    </w:p>
    <w:p><w:r><w:t></w:t></w:r></w:p>

    <!-- Sessions Table -->
    <w:tbl>
      <w:tblPr>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>اليوم (Jour)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>التوقيت (Horaire)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1000" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>المدة (Durée)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>المقياس (Module)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="4200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>موضوع الدرس المبرمج (Contenu Pédagogique)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>القاعة (Salle)</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>الملاحظات (Obs)</w:t></w:r></w:p></w:tc>
      </w:tr>
      <!-- Row template (Row index 1) -->
      <w:tr>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{session_day}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{session_time}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1000" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{session_duration}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1800" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>{{session_module}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="4200" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>{{session_lesson}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>{{session_room}}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>{{session_obs}}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>`;

  zip.file('word/document.xml', documentXml);
  return zip.generateAsync({ type: 'arraybuffer' });
}

/**
 * Initial Default Templates metadata list
 */
export const INITIAL_DEFAULT_TEMPLATES: DocumentTemplateMeta[] = [
  {
    id: 'tpl_fiche_suivi_v1',
    nameAr: 'نموذج بطاقة متابعة تطبيق البرنامج البيداغوجي',
    nameFr: "Fiche de suivi de l'application du programme",
    type: 'fiche_suivi',
    format: 'docx',
    fileName: 'Fiche_Suivi_Application_Programme.docx',
    descriptionAr: 'النموذج الرسمي المعتمد لتتبع إنجاز الحصص والدروس ونسب التقدم وساعات المقياس.',
    descriptionFr: "Modèle administratif officiel de suivi d'avancement des cours et modules.",
    isDefault: true,
    version: '1.0 (رسمي)',
    uploadedAt: '2026-11-01',
    mapping: {
      templateId: 'tpl_fiche_suivi_v1',
      templateType: 'fiche_suivi',
      placeholdersMap: {
        teacher_name: 'teacher',
        institution_name: 'institution',
        academic_year: 'academicYear',
        specialty: 'specialty',
        training_level: 'trainingLevel',
        group_name: 'group',
        subject_name: 'subject',
        allocated_hours: 'allocatedHours',
        completed_hours: 'completedHours',
        remaining_hours: 'remainingHours',
        completion_percentage: 'completionPercentage',
      },
      tableMappings: [
        {
          tableIndex: 0,
          headerRowIndex: 0,
          dataRowIndex: 1,
          columnToFieldMap: {
            0: 'lesson_order',
            1: 'lesson_title',
            2: 'lesson_allocated',
            3: 'lesson_completed',
            4: 'lesson_remaining',
            5: 'lesson_date',
            6: 'lesson_obs',
          },
        },
      ],
    },
  },
  {
    id: 'tpl_repartition_hebdo_v1',
    nameAr: 'نموذج جدول التوزيع الزمني الأسبوعي',
    nameFr: 'Tableau de répartition hebdomadaire',
    type: 'repartition_hebdo',
    format: 'docx',
    fileName: 'Tableau_Repartition_Hebdomadaire.docx',
    descriptionAr: 'النموذج الأسبوعي المعتمد لتوزيع حصص الأستاذ والدروس والمقاييس على مدار الأسبوع.',
    descriptionFr: 'Répartition hebdomadaire des modules et cours dispensés aux stagiaires.',
    isDefault: true,
    version: '1.0 (رسمي)',
    uploadedAt: '2026-11-01',
    mapping: {
      templateId: 'tpl_repartition_hebdo_v1',
      templateType: 'repartition_hebdo',
      placeholdersMap: {
        teacher_name: 'teacher',
        week_number: 'weekNumber',
        week_start: 'weekStart',
        week_end: 'weekEnd',
        specialty: 'specialty',
        group_name: 'group',
        weekly_total_hours: 'weeklyTotalHours',
      },
      tableMappings: [
        {
          tableIndex: 0,
          headerRowIndex: 0,
          dataRowIndex: 1,
          columnToFieldMap: {
            0: 'session_day',
            1: 'session_time',
            2: 'session_duration',
            3: 'session_module',
            4: 'session_lesson',
            5: 'session_room',
            6: 'session_obs',
          },
        },
      ],
    },
  },
];

/**
 * Initial Seed Curriculum for Vocational Training
 */
export const INITIAL_CURRICULUM: Curriculum = {
  id: 'curr_dev_web_2026',
  institution: 'المعهد الوطني المتخصص في التكوين المهني (INSFP)',
  specialty: 'تطوير تطبيقات الويب والهاتف (Développement Web & Mobile)',
  trainingLevel: 'تقني سامي (BTS) - المستوى الخامس',
  group: 'فوج رقم 01 (Groupe DWM-01)',
  academicYear: '2026 / 2027',
  teacher: 'أستاذ(ة) التكوين المهني',
  officialTotalHours: 120,
  updatedAt: '2026-11-05',
  modules: [
    {
      id: 'mod_1',
      code: 'M01',
      title: 'تطوير واجهات المستخدم المتقدمة (Frontend Architecture)',
      officialAllocatedHours: 60,
      theoreticalHours: 24,
      practicalHours: 36,
      units: [
        {
          id: 'u1',
          title: 'الوحدة 1: تصميم الهيكلة والمكونات التفاعلية',
          allocatedHours: 24,
          lessons: [
            {
              id: 'l1',
              order: 1,
              title: 'مدخل إلى هيكلة المكونات ونمط الحالة (State Management Architecture)',
              allocatedHours: 6,
              theoreticalHours: 3,
              practicalHours: 3,
              completedHours: 6,
              isCompleted: true,
              completionDate: '2026-10-12',
              observations: 'تم إنجاز الحصة بالكامل وتطبيق التمارين العملية',
            },
            {
              id: 'l2',
              order: 2,
              title: 'الربط التفاعلي للبيانات وإدارة الأحداث (Reactive Event Handling)',
              allocatedHours: 6,
              theoreticalHours: 2,
              practicalHours: 4,
              completedHours: 6,
              isCompleted: true,
              completionDate: '2026-10-19',
              observations: 'مستوى استيعاب ممتاز مع مشاريع مصغرة',
            },
            {
              id: 'l3',
              order: 3,
              title: 'بناء النماذج المتقدمة والتحقق من المدخلات (Advanced Form Validation)',
              allocatedHours: 6,
              theoreticalHours: 2,
              practicalHours: 4,
              completedHours: 6,
              isCompleted: true,
              completionDate: '2026-10-26',
              observations: 'إنجاز التمارين بنجاح',
            },
            {
              id: 'l4',
              order: 4,
              title: 'تحسين الأداء والتخزين المحلي (Caching & Local Storage)',
              allocatedHours: 6,
              theoreticalHours: 2,
              practicalHours: 4,
              completedHours: 2,
              isCompleted: false,
              completionDate: '2026-11-02',
              observations: 'قيد الإنجاز (تبقت 4 ساعات عملية)',
            },
          ],
        },
        {
          id: 'u2',
          title: 'الوحدة 2: الاتصال بالواجهات الخلفية وخدمات السحابة',
          allocatedHours: 36,
          lessons: [
            {
              id: 'l5',
              order: 5,
              title: 'استدعاء خدمات RESTful API ومعالجة الاستجابات غير المتزامنة',
              allocatedHours: 8,
              theoreticalHours: 4,
              practicalHours: 4,
              completedHours: 0,
              isCompleted: false,
            },
            {
              id: 'l6',
              order: 6,
              title: 'التوثيق وتأمين الجلسات (JWT Authentication & Security)',
              allocatedHours: 8,
              theoreticalHours: 4,
              practicalHours: 4,
              completedHours: 0,
              isCompleted: false,
            },
            {
              id: 'l7',
              order: 7,
              title: 'معالجة وتوليد المستندات والتقارير بصيغة DOCX و PDF برمجياً',
              allocatedHours: 10,
              theoreticalHours: 3,
              practicalHours: 7,
              completedHours: 0,
              isCompleted: false,
            },
            {
              id: 'l8',
              order: 8,
              title: 'المشروع التطبيقي الشامل وتقييم الكفاءات (Projet de Synthèse)',
              allocatedHours: 10,
              theoreticalHours: 1,
              practicalHours: 9,
              completedHours: 0,
              isCompleted: false,
            },
          ],
        },
      ],
    },
    {
      id: 'mod_2',
      code: 'M02',
      title: 'قواعد البيانات وأنظمة المعلومات (Bases de Données & Modélisation)',
      officialAllocatedHours: 60,
      theoreticalHours: 30,
      practicalHours: 30,
      units: [
        {
          id: 'u3',
          title: 'الوحدة 1: النمذجة المنطقية والعلائقية',
          allocatedHours: 30,
          lessons: [
            {
              id: 'l9',
              order: 1,
              title: 'النموذج الكينوني والعلاقات (Modèle Conceptuel de Données MCD)',
              allocatedHours: 10,
              theoreticalHours: 6,
              practicalHours: 4,
              completedHours: 10,
              isCompleted: true,
              completionDate: '2026-10-15',
              observations: 'تم التحكم في المفاهيم الأساسية',
            },
            {
              id: 'l10',
              order: 2,
              title: 'الانتقال إلى النموذج العلائقي وقواعد التنسيق (Formes Normales)',
              allocatedHours: 10,
              theoreticalHours: 5,
              practicalHours: 5,
              completedHours: 4,
              isCompleted: false,
              observations: 'قيد الإنجاز',
            },
            {
              id: 'l11',
              order: 3,
              title: 'لغة الاستعلامات البنيوية DDL و DML في PostgreSQL',
              allocatedHours: 10,
              theoreticalHours: 4,
              practicalHours: 6,
              completedHours: 0,
              isCompleted: false,
            },
          ],
        },
        {
          id: 'u4',
          title: 'الوحدة 2: الإجراءات المخزنة وحماية البيانات',
          allocatedHours: 30,
          lessons: [
            {
              id: 'l12',
              order: 4,
              title: 'المعاملات والتكامل المرجعي والنسخ الاحتياطي',
              allocatedHours: 15,
              theoreticalHours: 7,
              practicalHours: 8,
              completedHours: 0,
              isCompleted: false,
            },
            {
              id: 'l13',
              order: 5,
              title: 'مشروع الربط بين الواجهة وقاعدة البيانات السحابية',
              allocatedHours: 15,
              theoreticalHours: 3,
              practicalHours: 12,
              completedHours: 0,
              isCompleted: false,
            },
          ],
        },
      ],
    },
  ],
};

/**
 * Initial Seed Weekly Timetable for Vocational Training
 */
export const INITIAL_TIMETABLE: Timetable = {
  id: 'tt_dwm01_2026',
  institution: 'المعهد الوطني المتخصص في التكوين المهني (INSFP)',
  specialty: 'تطوير تطبيقات الويب والهاتف',
  group: 'فوج رقم 01 (Groupe DWM-01)',
  teacher: 'أستاذ(ة) التكوين المهني',
  academicYear: '2026 / 2027',
  weeklyTotalHours: 16,
  sessions: [
    {
      id: 'sess_1',
      day: 'الأحد (Dimanche)',
      startTime: '08:00',
      endTime: '10:00',
      durationHours: 2,
      subject: 'M01 - Frontend Architecture',
      group: 'DWM-01',
      room: 'قاعة الإعلام الآلي 02 (Salle Info 2)',
    },
    {
      id: 'sess_2',
      day: 'الأحد (Dimanche)',
      startTime: '10:15',
      endTime: '12:15',
      durationHours: 2,
      subject: 'M01 - Frontend Architecture (TP)',
      group: 'DWM-01',
      room: 'ورشة التطوير (Atelier Dev)',
    },
    {
      id: 'sess_3',
      day: 'الإثنين (Lundi)',
      startTime: '08:30',
      endTime: '11:30',
      durationHours: 3,
      subject: 'M02 - Bases de Données (Cours & TD)',
      group: 'DWM-01',
      room: 'مدرج 01 (Amphi 1)',
    },
    {
      id: 'sess_4',
      day: 'الثلاثاء (Mardi)',
      startTime: '08:00',
      endTime: '10:00',
      durationHours: 2,
      subject: 'M01 - Frontend Architecture',
      group: 'DWM-01',
      room: 'قاعة الإعلام الآلي 02',
    },
    {
      id: 'sess_5',
      day: 'الثلاثاء (Mardi)',
      startTime: '10:15',
      endTime: '12:15',
      durationHours: 2,
      subject: 'M01 - Frontend Architecture (TP)',
      group: 'DWM-01',
      room: 'ورشة التطوير',
    },
    {
      id: 'sess_6',
      day: 'الأربعاء (Mercredi)',
      startTime: '08:30',
      endTime: '11:30',
      durationHours: 3,
      subject: 'M02 - Bases de Données (TP)',
      group: 'DWM-01',
      room: 'مخبر قواعد البيانات (Lab BDD)',
    },
    {
      id: 'sess_7',
      day: 'الخميس (Jeudi)',
      startTime: '08:00',
      endTime: '10:00',
      durationHours: 2,
      subject: 'M01 & M02 - مراجعة وتقييم دوري',
      group: 'DWM-01',
      room: 'قاعة المحاضرات',
    },
  ],
};
