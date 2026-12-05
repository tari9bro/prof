/**
 * Pedagogical curriculum data models and pure mathematical logic.
 * Decoupled from React UI for deterministic testing and validation.
 */

export interface Lesson {
  id: string;
  order: number;
  title: string;
  allocatedHours: number;
  theoreticalHours?: number;
  practicalHours?: number;
  completedHours: number;
  isCompleted: boolean;
  completionDate?: string;
  observations?: string;
}

export interface Unit {
  id: string;
  title: string;
  allocatedHours: number;
  lessons: Lesson[];
}

export interface ModuleItem {
  id: string;
  code: string; // e.g. "M01"
  title: string;
  officialAllocatedHours: number;
  theoreticalHours?: number;
  practicalHours?: number;
  units: Unit[];
}

export interface Curriculum {
  id: string;
  institution: string;
  specialty: string;
  trainingLevel: string; // e.g. "BTS Informatique de Gestion"
  group: string;
  academicYear: string;
  teacher: string;
  modules: ModuleItem[];
  officialTotalHours: number;
  updatedAt: string;
}

export interface CurriculumProgressSummary {
  totalAllocatedHours: number;
  totalTheoreticalHours: number;
  totalPracticalHours: number;
  totalCompletedHours: number;
  totalRemainingHours: number;
  completionPercentage: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  hasHourDiscrepancy: boolean;
  discrepancyDelta: number;
}

/**
 * Calculates curriculum hours, progress, and consistency
 */
export function calculateCurriculumProgress(modules: ModuleItem[], officialReportedTotal?: number): CurriculumProgressSummary {
  let totalAllocatedHours = 0;
  let totalTheoreticalHours = 0;
  let totalPracticalHours = 0;
  let totalCompletedHours = 0;
  let totalLessonsCount = 0;
  let completedLessonsCount = 0;

  for (const mod of modules) {
    let moduleSum = 0;
    for (const unit of mod.units) {
      for (const lesson of unit.lessons) {
        totalLessonsCount++;
        const hours = Number(lesson.allocatedHours) || 0;
        const compHours = Number(lesson.completedHours) || 0;
        const theoHours = Number(lesson.theoreticalHours) || 0;
        const pracHours = Number(lesson.practicalHours) || 0;

        moduleSum += hours;
        totalAllocatedHours += hours;
        totalCompletedHours += Math.min(compHours, hours);
        totalTheoreticalHours += theoHours;
        totalPracticalHours += pracHours;

        if (lesson.isCompleted || compHours >= hours) {
          completedLessonsCount++;
        }
      }
    }
  }

  const effectiveTotal = totalAllocatedHours > 0 ? totalAllocatedHours : (officialReportedTotal || 0);
  const totalRemainingHours = Math.max(0, effectiveTotal - totalCompletedHours);
  const completionPercentage = effectiveTotal > 0
    ? Math.round((totalCompletedHours / effectiveTotal) * 1000) / 10
    : 0;

  const reported = officialReportedTotal ?? totalAllocatedHours;
  const discrepancyDelta = Math.abs(totalAllocatedHours - reported);
  const hasHourDiscrepancy = discrepancyDelta > 0.01 && reported > 0;

  return {
    totalAllocatedHours,
    totalTheoreticalHours,
    totalPracticalHours,
    totalCompletedHours,
    totalRemainingHours,
    completionPercentage,
    completedLessonsCount,
    totalLessonsCount,
    hasHourDiscrepancy,
    discrepancyDelta,
  };
}

/**
 * Estimate the target completion date based on available weekly teaching capacity
 */
export function estimateCompletionDate(
  remainingHours: number,
  weeklyTeachingHours: number,
  startDateStr: string = new Date().toISOString()
): { targetDate: string; weeksRequired: number } {
  if (remainingHours <= 0 || weeklyTeachingHours <= 0) {
    return { targetDate: startDateStr.split('T')[0], weeksRequired: 0 };
  }

  const weeksRequired = Math.ceil(remainingHours / weeklyTeachingHours);
  const startDate = new Date(startDateStr);
  const targetDate = new Date(startDate.getTime() + weeksRequired * 7 * 24 * 60 * 60 * 1000);

  return {
    targetDate: targetDate.toISOString().split('T')[0],
    weeksRequired,
  };
}
