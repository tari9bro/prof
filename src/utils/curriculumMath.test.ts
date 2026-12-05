import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCurriculumProgress, estimateCompletionDate, ModuleItem } from './curriculumMath';

test('calculateCurriculumProgress accurately computes totals, completed hours and percentages', () => {
  const sampleModules: ModuleItem[] = [
    {
      id: 'm1',
      code: 'M01',
      title: 'Technologie des Ordinateurs',
      officialAllocatedHours: 40,
      units: [
        {
          id: 'u1',
          title: 'Unité 1: Composants matériels',
          allocatedHours: 20,
          lessons: [
            {
              id: 'l1',
              order: 1,
              title: 'Architecture du microprocesseur',
              allocatedHours: 8,
              theoreticalHours: 4,
              practicalHours: 4,
              completedHours: 8,
              isCompleted: true,
            },
            {
              id: 'l2',
              order: 2,
              title: 'Mémoire centrale et bus',
              allocatedHours: 12,
              theoreticalHours: 6,
              practicalHours: 6,
              completedHours: 6,
              isCompleted: false,
            },
          ],
        },
        {
          id: 'u2',
          title: 'Unité 2: Périphériques et interfaces',
          allocatedHours: 20,
          lessons: [
            {
              id: 'l3',
              order: 3,
              title: 'Périphériques d’entrée/sortie',
              allocatedHours: 20,
              theoreticalHours: 10,
              practicalHours: 10,
              completedHours: 0,
              isCompleted: false,
            },
          ],
        },
      ],
    },
  ];

  const summary = calculateCurriculumProgress(sampleModules, 40);

  assert.equal(summary.totalAllocatedHours, 40);
  assert.equal(summary.totalTheoreticalHours, 20);
  assert.equal(summary.totalPracticalHours, 20);
  assert.equal(summary.totalCompletedHours, 14); // 8 + 6
  assert.equal(summary.totalRemainingHours, 26); // 40 - 14
  assert.equal(summary.completionPercentage, 35); // 14 / 40 = 35%
  assert.equal(summary.totalLessonsCount, 3);
  assert.equal(summary.completedLessonsCount, 1);
  assert.equal(summary.hasHourDiscrepancy, false);
});

test('calculateCurriculumProgress detects hour discrepancies with official total', () => {
  const sampleModules: ModuleItem[] = [
    {
      id: 'm1',
      code: 'M01',
      title: 'Module Test',
      officialAllocatedHours: 50,
      units: [
        {
          id: 'u1',
          title: 'Unité 1',
          allocatedHours: 30,
          lessons: [
            {
              id: 'l1',
              order: 1,
              title: 'Leçon 1',
              allocatedHours: 30,
              completedHours: 0,
              isCompleted: false,
            },
          ],
        },
      ],
    },
  ];

  // Official reported total is 50, but sum of lessons is 30
  const summary = calculateCurriculumProgress(sampleModules, 50);
  assert.equal(summary.hasHourDiscrepancy, true);
  assert.equal(summary.discrepancyDelta, 20);
});

test('estimateCompletionDate correctly projects calendar weeks required', () => {
  const result = estimateCompletionDate(30, 6, '2026-10-01T00:00:00.000Z');
  assert.equal(result.weeksRequired, 5); // 30 / 6 = 5 weeks
});
