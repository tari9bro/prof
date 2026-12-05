import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
  Check,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react';
import { Curriculum, ModuleItem, Unit, Lesson, calculateCurriculumProgress } from '../utils/curriculumMath';

interface CurriculumModuleProps {
  curriculum: Curriculum;
  onUpdateCurriculum: (updated: Curriculum) => void;
  onOpenAiImport: () => void;
}

export const CurriculumModule: React.FC<CurriculumModuleProps> = ({
  curriculum,
  onUpdateCurriculum,
  onOpenAiImport,
}) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    [curriculum.modules[0]?.id || '']: true,
  });
  const [editingLesson, setEditingLesson] = useState<{ moduleId: string; unitId: string; lesson: Lesson } | null>(null);
  const [isAddingLesson, setIsAddingLesson] = useState<{ moduleId: string; unitId: string } | null>(null);

  const stats = calculateCurriculumProgress(curriculum.modules, curriculum.officialTotalHours);

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const handleToggleLessonCompleted = (moduleId: string, unitId: string, lessonId: string) => {
    const updatedModules = curriculum.modules.map((m) => {
      if (m.id !== moduleId) return m;
      return {
        ...m,
        units: m.units.map((u) => {
          if (u.id !== unitId) return u;
          return {
            ...u,
            lessons: u.lessons.map((l) => {
              if (l.id !== lessonId) return l;
              const willBeCompleted = !l.isCompleted;
              return {
                ...l,
                isCompleted: willBeCompleted,
                completedHours: willBeCompleted ? l.allocatedHours : 0,
                completionDate: willBeCompleted ? new Date().toISOString().split('T')[0] : undefined,
              };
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

  const handleSaveLesson = (lessonData: Lesson) => {
    if (!editingLesson && !isAddingLesson) return;

    const targetModId = editingLesson ? editingLesson.moduleId : isAddingLesson!.moduleId;
    const targetUnitId = editingLesson ? editingLesson.unitId : isAddingLesson!.unitId;

    const updatedModules = curriculum.modules.map((m) => {
      if (m.id !== targetModId) return m;
      return {
        ...m,
        units: m.units.map((u) => {
          if (u.id !== targetUnitId) return u;
          let newLessons: Lesson[];
          if (editingLesson) {
            newLessons = u.lessons.map((l) => (l.id === lessonData.id ? lessonData : l));
          } else {
            newLessons = [...u.lessons, { ...lessonData, id: `l_${Date.now()}` }];
          }
          return { ...u, lessons: newLessons };
        }),
      };
    });

    onUpdateCurriculum({
      ...curriculum,
      modules: updatedModules,
      updatedAt: new Date().toISOString().split('T')[0],
    });

    setEditingLesson(null);
    setIsAddingLesson(null);
  };

  const handleDeleteLesson = (moduleId: string, unitId: string, lessonId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الدرس من البرنامج؟')) return;

    const updatedModules = curriculum.modules.map((m) => {
      if (m.id !== moduleId) return m;
      return {
        ...m,
        units: m.units.map((u) => {
          if (u.id !== unitId) return u;
          return {
            ...u,
            lessons: u.lessons.filter((l) => l.id !== lessonId),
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
              <BookOpen className="w-6 h-6 text-emerald-600" />
              <span>البرنامج البيداغوجي والحجم الساعي المعتمد</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {curriculum.specialty} · {curriculum.trainingLevel} · {curriculum.group} ({curriculum.academicYear})
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenAiImport}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs md:text-sm font-semibold rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>قراءة واستيراد البرنامج بواسطة الذكاء الاصطناعي (AI)</span>
            </button>
          </div>
        </div>

        {/* Calculated Stats Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">إجمالي الساعات المبرمجة</span>
            <span className="text-lg font-bold text-slate-900 font-mono mt-0.5 block">
              {stats.totalAllocatedHours} سا
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">الساعات النظرية (Théorique)</span>
            <span className="text-lg font-bold text-slate-900 font-mono mt-0.5 block">
              {stats.totalTheoreticalHours} سا
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">الساعات التطبيقية (Pratique)</span>
            <span className="text-lg font-bold text-slate-900 font-mono mt-0.5 block">
              {stats.totalPracticalHours} سا
            </span>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/60">
            <span className="text-xs text-emerald-700 block">الساعات المنجزة فعلياً</span>
            <span className="text-lg font-bold text-emerald-800 font-mono mt-0.5 block">
              {stats.totalCompletedHours} سا
            </span>
          </div>

          <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/60">
            <span className="text-xs text-amber-700 block">الساعات المتبقية</span>
            <span className="text-lg font-bold text-amber-800 font-mono mt-0.5 block">
              {stats.totalRemainingHours} سا
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-900 text-white">
            <span className="text-xs text-slate-400 block">نسبة تقدم البرنامج</span>
            <span className="text-lg font-bold text-white font-mono mt-0.5 block">
              {stats.completionPercentage}%
            </span>
          </div>
        </div>

        {/* Hour Discrepancy Alert */}
        {stats.hasHourDiscrepancy && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>تنبيه تدقيق الساعات:</strong> مجموع ساعات الدروس المستخرجة ({stats.totalAllocatedHours} سا) يختلف عن الحجم الساعي الرسمي المسجل في الوثيقة ({curriculum.officialTotalHours} سا). يرجى مراجعة تفاصيل الدروس أدناه.
            </span>
          </div>
        )}
      </div>

      {/* Modules and Lessons Hierarchy */}
      <div className="space-y-4">
        {curriculum.modules.map((module) => {
          const isExpanded = !!expandedModules[module.id];
          let modAllocated = 0;
          let modCompleted = 0;
          module.units.forEach((u) => {
            u.lessons.forEach((l) => {
              modAllocated += l.allocatedHours || 0;
              modCompleted += l.completedHours || 0;
            });
          });
          const modPercent = modAllocated > 0 ? Math.round((modCompleted / modAllocated) * 100) : 0;

          return (
            <div key={module.id} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Module Header */}
              <div
                onClick={() => toggleModule(module.id)}
                className="p-4 bg-slate-50/80 hover:bg-slate-100/70 border-b border-slate-200 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="p-1.5 rounded-md bg-white border border-slate-300 text-slate-600">
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                        {module.code}
                      </span>
                      <h3 className="font-bold text-slate-900 text-sm md:text-base">{module.title}</h3>
                    </div>
                    <span className="text-xs text-slate-500 mt-0.5 block">
                      الحجم الساعي الرسمي: {module.officialAllocatedHours} سا · المنجز: {modCompleted} سا ({modPercent}%)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="hidden sm:block w-32 bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, modPercent)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Module Body: Units and Lessons */}
              {isExpanded && (
                <div className="p-4 space-y-4">
                  {module.units.map((unit) => (
                    <div key={unit.id} className="border border-slate-200 rounded-lg p-3 bg-white">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                        <div>
                          <h4 className="text-xs md:text-sm font-semibold text-slate-800">{unit.title}</h4>
                          <span className="text-xs text-slate-500">حجم الوحدة: {unit.allocatedHours} سا</span>
                        </div>
                        <button
                          onClick={() =>
                            setIsAddingLesson({
                              moduleId: module.id,
                              unitId: unit.id,
                            })
                          }
                          className="px-2.5 py-1 text-xs text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md font-medium flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة درس</span>
                        </button>
                      </div>

                      {/* Lessons Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-2 px-3 w-12 text-center">الرقم</th>
                              <th className="py-2 px-3">عنوان ومحتوى الدرس</th>
                              <th className="py-2 px-3 w-20 text-center">المبرمج</th>
                              <th className="py-2 px-3 w-20 text-center">المنجز</th>
                              <th className="py-2 px-3 w-28 text-center">تاريخ الإنجاز</th>
                              <th className="py-2 px-3">الملاحظات</th>
                              <th className="py-2 px-3 w-28 text-center">الحالة</th>
                              <th className="py-2 px-3 w-20 text-center">إجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {unit.lessons.map((lesson) => {
                              return (
                                <tr key={lesson.id} className="hover:bg-slate-50/50">
                                  <td className="py-2.5 px-3 text-center font-mono font-medium text-slate-700">
                                    {lesson.order}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-slate-900">
                                    {lesson.title}
                                    <div className="text-[11px] text-slate-500">
                                      نظري: {lesson.theoreticalHours || 0} سا · تطبيقي: {lesson.practicalHours || 0} سا
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono">{lesson.allocatedHours} سا</td>
                                  <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-800">
                                    {lesson.completedHours} سا
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                                    {lesson.completionDate || '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-500 italic max-w-xs truncate">
                                    {lesson.observations || '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <button
                                      onClick={() => handleToggleLessonCompleted(module.id, unit.id, lesson.id)}
                                      className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                        lesson.isCompleted
                                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                      }`}
                                    >
                                      {lesson.isCompleted ? (
                                        <>
                                          <Check className="w-3 h-3" />
                                          <span>منجز</span>
                                        </>
                                      ) : (
                                        <span>غير منجز</span>
                                      )}
                                    </button>
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        onClick={() =>
                                          setEditingLesson({
                                            moduleId: module.id,
                                            unitId: unit.id,
                                            lesson: { ...lesson },
                                          })
                                        }
                                        className="p-1 text-slate-500 hover:text-slate-800 rounded"
                                        title="تعديل الدرس"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteLesson(module.id, unit.id, lesson.id)}
                                        className="p-1 text-red-500 hover:text-red-700 rounded"
                                        title="حذف الدرس"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit/Add Lesson Modal */}
      {(editingLesson || isAddingLesson) && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingLesson ? 'تعديل بيانات الدرس' : 'إضافة درس جديد'}
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const allocated = parseFloat(formData.get('allocatedHours') as string) || 0;
                const completed = parseFloat(formData.get('completedHours') as string) || 0;
                const theo = parseFloat(formData.get('theoreticalHours') as string) || 0;
                const prac = parseFloat(formData.get('practicalHours') as string) || 0;

                const lessonData: Lesson = {
                  id: editingLesson ? editingLesson.lesson.id : `l_${Date.now()}`,
                  order: parseInt(formData.get('order') as string, 10) || 1,
                  title: (formData.get('title') as string).trim(),
                  allocatedHours: allocated,
                  theoreticalHours: theo,
                  practicalHours: prac,
                  completedHours: completed,
                  isCompleted: completed >= allocated && allocated > 0,
                  completionDate: (formData.get('completionDate') as string) || undefined,
                  observations: (formData.get('observations') as string) || '',
                };

                handleSaveLesson(lessonData);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-semibold mb-1">عنوان الدرس ومحتواه:</label>
                <input
                  name="title"
                  defaultValue={editingLesson?.lesson.title || ''}
                  required
                  className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                  placeholder="مثال: هندسة واجهات المستخدم..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">الرقم الترتيبي:</label>
                  <input
                    name="order"
                    type="number"
                    defaultValue={editingLesson?.lesson.order || 1}
                    required
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">الحجم الساعي المبرمج (سا):</label>
                  <input
                    name="allocatedHours"
                    type="number"
                    step="0.5"
                    defaultValue={editingLesson?.lesson.allocatedHours || 4}
                    required
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">ساعات نظري (سا):</label>
                  <input
                    name="theoreticalHours"
                    type="number"
                    step="0.5"
                    defaultValue={editingLesson?.lesson.theoreticalHours || 2}
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">ساعات تطبيقي (سا):</label>
                  <input
                    name="practicalHours"
                    type="number"
                    step="0.5"
                    defaultValue={editingLesson?.lesson.practicalHours || 2}
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">الساعات المنجزة (سا):</label>
                  <input
                    name="completedHours"
                    type="number"
                    step="0.5"
                    defaultValue={editingLesson?.lesson.completedHours || 0}
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">تاريخ الإنجاز:</label>
                  <input
                    name="completionDate"
                    type="date"
                    defaultValue={editingLesson?.lesson.completionDate || ''}
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">الملاحظات وتأشيرة الأستاذ:</label>
                <textarea
                  name="observations"
                  defaultValue={editingLesson?.lesson.observations || ''}
                  rows={2}
                  className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                  placeholder="ملاحظات حول استيعاب المتربصين أو الإنجاز..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingLesson(null);
                    setIsAddingLesson(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-xs"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
