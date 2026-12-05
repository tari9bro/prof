import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultFicheSuiviDocx } from './defaultTemplates';
import { analyzeDocxFile, fillDocxTemplate } from './docxProcessor';

test('createDefaultFicheSuiviDocx creates valid docx with placeholders and table structure', async () => {
  const docxBuffer = await createDefaultFicheSuiviDocx();
  assert.ok(docxBuffer.byteLength > 500, 'DOCX buffer should have valid size');

  const analysis = await analyzeDocxFile(docxBuffer);
  assert.ok(analysis.placeholders.includes('teacher_name'));
  assert.ok(analysis.placeholders.includes('institution_name'));
  assert.ok(analysis.placeholders.includes('specialty'));
  assert.ok(analysis.placeholders.includes('allocated_hours'));
  assert.ok(analysis.tables.length >= 1, 'Should find at least 1 table');
  assert.equal(analysis.tables[0].columnCount, 7, 'Table should have 7 columns');
});

test('fillDocxTemplate replaces placeholders and clones repeating rows', async () => {
  const docxBuffer = await createDefaultFicheSuiviDocx();

  const fieldValues = {
    teacher_name: 'أحمد بن عبد الله',
    institution_name: 'المعهد الوطني المتخصص في التكوين المهني',
    academic_year: '2026-2027',
    specialty: 'تطوير الويب',
    training_level: 'تقني سامي',
    group_name: 'فوج 1',
    subject_name: 'هندسة الواجهات',
    allocated_hours: '60',
    completed_hours: '20',
    remaining_hours: '40',
    completion_percentage: '33.3',
  };

  const rows = [
    {
      lesson_order: '1',
      lesson_title: 'مدخل إلى لغة TypeScript',
      lesson_allocated: '6',
      lesson_completed: '6',
      lesson_remaining: '0',
      lesson_date: '2026-10-10',
      lesson_obs: 'مكتمل',
    },
    {
      lesson_order: '2',
      lesson_title: 'مكونات React المتقدمة',
      lesson_allocated: '8',
      lesson_completed: '8',
      lesson_remaining: '0',
      lesson_date: '2026-10-17',
      lesson_obs: 'مكتمل بنجاح',
    },
  ];

  const filledBlob = await fillDocxTemplate(docxBuffer, fieldValues, [
    {
      tableIndex: 0,
      dataRowIndex: 1,
      rows: rows,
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
  ]);

  assert.ok(filledBlob.size > 500, 'Filled blob should have valid size');

  const filledBuffer = await filledBlob.arrayBuffer();
  const filledAnalysis = await analyzeDocxFile(filledBuffer);

  // Placeholders should now be replaced!
  assert.ok(!filledAnalysis.placeholders.includes('teacher_name'));
  // The table should have 1 header row + 2 data rows = 3 rows total
  assert.equal(filledAnalysis.tables[0].rowCount, 3);
  // Check that the cloned rows contain our lesson titles
  const textInTable = filledAnalysis.tables[0].sampleRows.flat().join(' ');
  assert.ok(textInTable.includes('مدخل إلى لغة TypeScript'));
  assert.ok(textInTable.includes('مكونات React المتقدمة'));
});
