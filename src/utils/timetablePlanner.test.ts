import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTimetableStats,
  calculateDuration,
  isTimeOverlap,
  generateWeeklyLessonDistribution,
  TimetableSession,
} from './timetablePlanner';
import { ModuleItem } from './curriculumMath';

test('calculateDuration accurately calculates decimal hours', () => {
  assert.equal(calculateDuration('08:00', '10:00'), 2);
  assert.equal(calculateDuration('08:30', '10:00'), 1.5);
  assert.equal(calculateDuration('08h00', '11h30'), 3.5);
});

test('isTimeOverlap detects overlapping and non-overlapping intervals', () => {
  assert.equal(isTimeOverlap('08:00', '10:00', '09:00', '11:00'), true);
  assert.equal(isTimeOverlap('08:00', '10:00', '10:00', '12:00'), false);
  assert.equal(isTimeOverlap('10:00', '12:00', '08:00', '09:30'), false);
});

test('calculateTimetableStats computes weekly teaching hours and detects collision', () => {
  const sessions: TimetableSession[] = [
    {
      id: 's1',
      day: 'الأحد',
      startTime: '08:00',
      endTime: '10:00',
      durationHours: 2,
      subject: 'M01',
      group: 'G1',
    },
    {
      id: 's2',
      day: 'الأحد',
      startTime: '09:30', // Overlaps with s1!
      endTime: '11:30',
      durationHours: 2,
      subject: 'M02',
      group: 'G1',
    },
    {
      id: 's3',
      day: 'الثلاثاء',
      startTime: '10:00',
      endTime: '10:15',
      durationHours: 0.25,
      subject: 'استراحة',
      group: 'G1',
      isBreak: true,
    },
  ];

  const stats = calculateTimetableStats(sessions);
  assert.equal(stats.totalTeachingHours, 4);
  assert.equal(stats.totalBreakHours, 0.3); // rounded to 0.3
  assert.equal(stats.totalSessions, 2);
  assert.equal(stats.conflicts.length, 1);
});

test('generateWeeklyLessonDistribution plans lessons sequentially into available sessions', () => {
  const modules: ModuleItem[] = [
    {
      id: 'm1',
      code: 'M01',
      title: 'Bases de Données',
      officialAllocatedHours: 8,
      units: [
        {
          id: 'u1',
          title: 'U1',
          allocatedHours: 8,
          lessons: [
            { id: 'l1', order: 1, title: 'Modèle E/R', allocatedHours: 4, completedHours: 0, isCompleted: false },
            { id: 'l2', order: 2, title: 'Modèle Relationnel', allocatedHours: 4, completedHours: 0, isCompleted: false },
          ],
        },
      ],
    },
  ];

  const timetableSessions: TimetableSession[] = [
    { id: 's1', day: 'الأحد', startTime: '08:00', endTime: '10:00', durationHours: 2, subject: 'M01', group: 'G1' },
    { id: 's2', day: 'الثلاثاء', startTime: '08:00', endTime: '10:00', durationHours: 2, subject: 'M01', group: 'G1' },
  ];

  const plan = generateWeeklyLessonDistribution(modules, timetableSessions, 'M01', 1, 2);

  assert.ok(plan.length >= 4);
  // First session gets 2h of Lesson 1
  assert.equal(plan[0].lessonTitle, 'Modèle E/R');
  assert.equal(plan[0].hoursAllocatedThisSession, 2);
  // Second session finishes remaining 2h of Lesson 1
  assert.equal(plan[1].lessonTitle, 'Modèle E/R');
  assert.equal(plan[1].hoursAllocatedThisSession, 2);
  // Third session starts Lesson 2
  assert.equal(plan[2].lessonTitle, 'Modèle Relationnel');
  assert.equal(plan[2].hoursAllocatedThisSession, 2);
});
