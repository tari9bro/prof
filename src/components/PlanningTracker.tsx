import React, { useState } from 'react';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Printer,
  CalendarDays,
  Target,
} from 'lucide-react';
import { Curriculum, ModuleItem, calculateCurriculumProgress, estimateCompletionDate } from '../utils/curriculumMath';
import { Timetable, generateWeeklyLessonDistribution, ScheduledPlanEntry } from '../utils/timetablePlanner';

interface PlanningTrackerProps {
  curriculum: Curriculum;
  timetable: Timetable;
  onUpdateCurriculum: (updated: Curriculum) => void;
  onNavigateToGenerator: (docType: string, weekNum?: number) => void;
}

export const PlanningTracker: React.FC<PlanningTrackerProps> = ({
  curriculum,
  timetable,
  onUpdateCurriculum,
  onNavigateToGenerator,
}) => {
  const [selectedModuleCode, setSelectedModuleCode] = useState<string>('ALL');
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [totalWeeksPlanned] = useState<number>(12);

  // Generate deterministic weekly lesson distribution
  const allScheduledEntries = generateWeeklyLessonDistribution(
    curriculum.modules,
    timetable.sessions,
    selectedModuleCode === 'ALL' ? undefined : selectedModuleCode,
    1,
    totalWeeksPlanned
  );

  const currentWeekEntries = allScheduledEntries.filter((e) => e.weekNumber === currentWeek);

  const overallStats = calculateCurriculumProgress(curriculum.modules, curriculum.officialTotalHours);
  const forecast = estimateCompletionDate(
    overallStats.totalRemainingHours,
    timetable.weeklyTotalHours || 16,
    '2026-11-01'
  );

  // Mark lesson as completed or updated from the weekly schedule
  const handleMarkEntryCompleted = (entry: ScheduledPlanEntry) => {
    const updatedModules = curriculum.modules.map((m) => {
      return {
        ...m,
        units: m.units.map((u) => {
          return {
            ...u,
            lessons: u.lessons.map((l) => {
              if (l.id === entry.lessonId) {
                const newCompleted = Math.min(l.allocatedHours, (l.completedHours || 0) + entry.hoursAllocatedThisSession);
                const isFullyDone = newCompleted >= l.allocatedHours;
                return {
                  ...l,
                  completedHours: newCompleted,
                  isCompleted: isFullyDone,
                  completionDate: new Date().toISOString().split('T')[0],
                  observations: `تم تدريس ${entry.hoursAllocatedThisSession} سا في الأسبوع ${entry.weekNumber} يوم ${entry.day}`,
                };
              }
              return l;
            }),
          };
        }),
      };
    });

    onUpdateCurriculum({
      ...curriculum,
      modules: updatedModules,
      updatedAt: new Date().toISOString().split('T')[0],
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <span>محرك التخطيط التلقائي ومتابعة إنجاز المنهاج</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              يربط النظام آلياً بين الدروس وساعاتها المبرمجة من البرنامج البيداغوجي، وبين الحصص المتاحة في جدول التوقيت، ويوزع الدروس تسلسلياً بحسب الساعات المتاحة أسبوعياً.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateToGenerator('repartition_hebdo', currentWeek)}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs md:text-sm font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>توليد جدول التوزيع للأسبوع {currentWeek}</span>
            </button>
          </div>
        </div>

        {/* Forecast KPI cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">الساعات المتبقية للإنجاز</span>
            <span className="text-xl font-bold text-slate-900 font-mono mt-1 block">
              {overallStats.totalRemainingHours} سا
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">من أصل {overallStats.totalAllocatedHours} سا مبرمجة</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">طاقة التدريس الأسبوعية المتاحة</span>
            <span className="text-xl font-bold text-slate-900 font-mono mt-1 block">
              {timetable.weeklyTotalHours} سا / أسبوع
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">موزعة على حصص استعمال الزمن</span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
            <span className="text-xs text-emerald-700 block">الأسابيع المطلوبة لإتمام البرنامج</span>
            <span className="text-xl font-bold text-emerald-800 font-mono mt-1 block">
              {forecast.weeksRequired} أسابيع تكوينية
            </span>
            <span className="text-[11px] text-emerald-700 mt-1 block">بمعدل التدريس الحالي</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 text-white">
            <span className="text-xs text-slate-400 block flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              <span>تاريخ الانتهاء التقديري للمنهاج</span>
            </span>
            <span className="text-lg font-bold text-white font-mono mt-1 block">
              {forecast.targetDate}
            </span>
            <span className="text-[11px] text-slate-400 mt-1 block">حساب رياضي استقرائي دقيق</span>
          </div>
        </div>
      </div>

      {/* Week Selector Ribbon */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentWeek((w) => Math.max(1, w - 1))}
            disabled={currentWeek === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            <span className="font-bold text-slate-900 text-sm">الأسبوع التكويني رقم:</span>
            <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-bold text-sm">
              {currentWeek}
            </span>
          </div>

          <button
            onClick={() => setCurrentWeek((w) => Math.min(totalWeeksPlanned, w + 1))}
            disabled={currentWeek === totalWeeksPlanned}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Filter by Module */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">تصفية حسب المقياس:</span>
          <select
            value={selectedModuleCode}
            onChange={(e) => setSelectedModuleCode(e.target.value)}
            className="bg-white border border-slate-300 rounded-md py-1.5 px-3 text-xs focus:ring-1 focus:ring-emerald-500"
          >
            <option value="ALL">جميع المقاييس والموديولات المبرمجة</option>
            {curriculum.modules.map((m) => (
              <option key={m.code} value={m.code}>
                {m.code} - {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scheduled Sessions for Selected Week */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-600" />
            <span>حصص الأسبوع {currentWeek} المقترحة ومحتواها البيداغوجي الموزع</span>
          </h2>
          <span className="text-xs text-slate-500">
            مجموع حصص الأسبوع: {currentWeekEntries.length} حصص
          </span>
        </div>

        {currentWeekEntries.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            تم استيفاء جميع دروس المقاييس المحددة، لا توجد حصص متبقية للجدولة في هذا الأسبوع.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {currentWeekEntries.map((entry, idx) => (
              <div
                key={`${entry.weekNumber}_${entry.sessionIndex}_${idx}`}
                className="p-4 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0">
                    {entry.sessionIndex}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-xs md:text-sm">{entry.day}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-xs font-mono text-slate-600">
                        {entry.startTime} - {entry.endTime} ({entry.durationHours} سا)
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-xs font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                        {entry.moduleCode}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-slate-800">{entry.lessonTitle}</div>

                    <div className="text-xs text-slate-500">
                      الساعات المخصصة في هذه الحصة: <strong className="text-emerald-800">{entry.hoursAllocatedThisSession} سا</strong> (إجمالي حجم الدرس: {entry.lessonAllocatedHours} سا)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {entry.isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 font-semibold text-xs">
                      <Check className="w-4 h-4" />
                      <span>تم الإنجاز واعتماد الساعات</span>
                    </span>
                  ) : (
                    <button
                      onClick={() => handleMarkEntryCompleted(entry)}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>تأكيد إنجاز الحصة وتسجيل التقدم</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
