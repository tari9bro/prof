/**
 * Timetable parsing, statistics, conflict detection, and automated lesson scheduling.
 */

import { Lesson, ModuleItem } from './curriculumMath';

export interface TimetableSession {
  id: string;
  day: string; // e.g. "الأحد" or "Dimanche"
  startTime: string; // "08:00"
  endTime: string; // "10:00"
  durationHours: number; // 2
  subject: string; // e.g. "M01 - Bases de données"
  group: string;
  room?: string;
  isBreak?: boolean;
}

export interface Timetable {
  id: string;
  institution: string;
  specialty: string;
  group: string;
  teacher: string;
  academicYear: string;
  sessions: TimetableSession[];
  weeklyTotalHours: number;
}

export interface TimetableStats {
  totalTeachingHours: number;
  totalBreakHours: number;
  totalSessions: number;
  hoursBySubject: Record<string, number>;
  activeDaysCount: number;
  conflicts: Array<{ session1: TimetableSession; session2: TimetableSession; reason: string }>;
}

/**
 * Calculates timetable hours, totals by subject, and checks for overlapping sessions
 */
export function calculateTimetableStats(sessions: TimetableSession[]): TimetableStats {
  let totalTeachingHours = 0;
  let totalBreakHours = 0;
  let totalSessions = 0;
  const hoursBySubject: Record<string, number> = {};
  const activeDays = new Set<string>();
  const conflicts: Array<{ session1: TimetableSession; session2: TimetableSession; reason: string }> = [];

  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    const duration = Number(s.durationHours) || calculateDuration(s.startTime, s.endTime);

    if (s.isBreak) {
      totalBreakHours += duration;
      continue;
    }

    totalSessions++;
    totalTeachingHours += duration;
    activeDays.add(s.day);

    const subj = s.subject || 'غير محدد';
    hoursBySubject[subj] = (hoursBySubject[subj] || 0) + duration;

    // Check for overlaps with other sessions on same day
    for (let j = i + 1; j < sessions.length; j++) {
      const other = sessions[j];
      if (s.day === other.day && !s.isBreak && !other.isBreak) {
        if (isTimeOverlap(s.startTime, s.endTime, other.startTime, other.endTime)) {
          conflicts.push({
            session1: s,
            session2: other,
            reason: `تداخل زمني يوم ${s.day} بين (${s.startTime}-${s.endTime}) و (${other.startTime}-${other.endTime})`,
          });
        }
      }
    }
  }

  return {
    totalTeachingHours: Math.round(totalTeachingHours * 10) / 10,
    totalBreakHours: Math.round(totalBreakHours * 10) / 10,
    totalSessions,
    hoursBySubject,
    activeDaysCount: activeDays.size,
    conflicts,
  };
}

/**
 * Helper to convert "HH:MM" to minutes from midnight
 */
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const cleaned = timeStr.replace('h', ':').replace('H', ':').trim();
  const parts = cleaned.split(':').map((p) => parseInt(p, 10) || 0);
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

/**
 * Calculates duration in decimal hours between two time strings
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const diff = Math.max(0, endMin - startMin);
  return Math.round((diff / 60) * 10) / 10;
}

/**
 * Checks if two time windows overlap
 */
export function isTimeOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  return Math.max(s1, s2) < Math.min(e1, e2);
}

export interface ScheduledPlanEntry {
  weekNumber: number;
  sessionIndex: number;
  day: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  moduleCode: string;
  moduleTitle: string;
  lessonId: string;
  lessonTitle: string;
  lessonAllocatedHours: number;
  hoursAllocatedThisSession: number;
  isCompleted: boolean;
  notes?: string;
}

/**
 * Deterministically distributes pending lessons of a module across available timetable sessions
 */
export function generateWeeklyLessonDistribution(
  modules: ModuleItem[],
  timetableSessions: TimetableSession[],
  targetModuleCode?: string,
  startWeekNumber: number = 1,
  totalWeeksToPlan: number = 4
): ScheduledPlanEntry[] {
  const plan: ScheduledPlanEntry[] = [];
  const activeTeachingSessions = timetableSessions.filter((s) => !s.isBreak);

  if (activeTeachingSessions.length === 0 || modules.length === 0) {
    return plan;
  }

  // Flatten lessons in order
  const allLessons: Array<{ module: ModuleItem; lesson: Lesson; remainingToSchedule: number }> = [];

  for (const mod of modules) {
    if (targetModuleCode && mod.code !== targetModuleCode && !mod.title.includes(targetModuleCode)) {
      continue;
    }
    for (const unit of mod.units) {
      for (const lesson of unit.lessons) {
        const remaining = Math.max(0, lesson.allocatedHours - (lesson.completedHours || 0));
        if (remaining > 0 || !lesson.isCompleted) {
          allLessons.push({
            module: mod,
            lesson: lesson,
            remainingToSchedule: remaining > 0 ? remaining : lesson.allocatedHours,
          });
        }
      }
    }
  }

  let currentLessonIndex = 0;

  for (let week = startWeekNumber; week < startWeekNumber + totalWeeksToPlan; week++) {
    for (let sIdx = 0; sIdx < activeTeachingSessions.length; sIdx++) {
      if (currentLessonIndex >= allLessons.length) break;

      const session = activeTeachingSessions[sIdx];
      let sessionDuration = session.durationHours || calculateDuration(session.startTime, session.endTime) || 2;

      while (sessionDuration > 0 && currentLessonIndex < allLessons.length) {
        const target = allLessons[currentLessonIndex];
        const allocated = Math.min(sessionDuration, target.remainingToSchedule);

        plan.push({
          weekNumber: week,
          sessionIndex: sIdx + 1,
          day: session.day,
          startTime: session.startTime,
          endTime: session.endTime,
          durationHours: session.durationHours,
          moduleCode: target.module.code,
          moduleTitle: target.module.title,
          lessonId: target.lesson.id,
          lessonTitle: target.lesson.title,
          lessonAllocatedHours: target.lesson.allocatedHours,
          hoursAllocatedThisSession: allocated,
          isCompleted: target.lesson.isCompleted,
        });

        target.remainingToSchedule -= allocated;
        sessionDuration -= allocated;

        if (target.remainingToSchedule <= 0) {
          currentLessonIndex++;
        }
      }
    }
  }

  return plan;
}
