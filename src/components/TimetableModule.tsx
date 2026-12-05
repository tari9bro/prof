import React, { useState } from 'react';
import {
  Calendar,
  Sparkles,
  Plus,
  Clock,
  AlertTriangle,
  CheckCircle,
  Trash2,
  Edit2,
  Coffee,
  MapPin,
  Users,
} from 'lucide-react';
import {
  Timetable,
  TimetableSession,
  calculateTimetableStats,
  calculateDuration,
} from '../utils/timetablePlanner';

interface TimetableModuleProps {
  timetable: Timetable;
  onUpdateTimetable: (updated: Timetable) => void;
  onOpenAiImport: () => void;
}

const DAYS_OF_WEEK = [
  'الأحد (Dimanche)',
  'الإثنين (Lundi)',
  'الثلاثاء (Mardi)',
  'الأربعاء (Mercredi)',
  'الخميس (Jeudi)',
  'السبت (Samedi)',
];

export const TimetableModule: React.FC<TimetableModuleProps> = ({
  timetable,
  onUpdateTimetable,
  onOpenAiImport,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editingSession, setEditingSession] = useState<TimetableSession | null>(null);
  const [isAddingSession, setIsAddingSession] = useState<boolean>(false);

  const stats = calculateTimetableStats(timetable.sessions);

  const handleSaveSession = (sessionData: TimetableSession) => {
    let updatedSessions: TimetableSession[];
    if (editingSession) {
      updatedSessions = timetable.sessions.map((s) => (s.id === sessionData.id ? sessionData : s));
    } else {
      updatedSessions = [...timetable.sessions, { ...sessionData, id: `sess_${Date.now()}` }];
    }

    const newStats = calculateTimetableStats(updatedSessions);
    onUpdateTimetable({
      ...timetable,
      sessions: updatedSessions,
      weeklyTotalHours: newStats.totalTeachingHours,
    });

    setEditingSession(null);
    setIsAddingSession(false);
  };

  const handleDeleteSession = (sessionId: string) => {
    if (!confirm('هل تريد حذف هذه الحصة من جدول التوقيت؟')) return;

    const updatedSessions = timetable.sessions.filter((s) => s.id !== sessionId);
    const newStats = calculateTimetableStats(updatedSessions);
    onUpdateTimetable({
      ...timetable,
      sessions: updatedSessions,
      weeklyTotalHours: newStats.totalTeachingHours,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-emerald-600" />
              <span>استعمال الزمن الأسبوعي الرسمي (Emploi du temps)</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {timetable.institution} · {timetable.specialty} · {timetable.group} ({timetable.academicYear})
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenAiImport}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs md:text-sm font-semibold rounded-lg shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>قراءة واستيراد التوقيت بالذكاء الاصطناعي (AI)</span>
            </button>
            <button
              onClick={() => setIsAddingSession(true)}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs md:text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة حصة يدوياً</span>
            </button>
          </div>
        </div>

        {/* Calculated Stats Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/60">
            <span className="text-xs text-emerald-700 block">إجمالي ساعات التدريس الأسبوعية</span>
            <span className="text-lg font-bold text-emerald-800 font-mono mt-0.5 block">
              {stats.totalTeachingHours} سا / أسبوع
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">عدد الحصص التعليمية</span>
            <span className="text-lg font-bold text-slate-900 font-mono mt-0.5 block">
              {stats.totalSessions} حصص
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">أيام التدريس النشطة</span>
            <span className="text-lg font-bold text-slate-900 font-mono mt-0.5 block">
              {stats.activeDaysCount} أيام
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60">
            <span className="text-xs text-slate-500 block">فترات الاستراحة</span>
            <span className="text-lg font-bold text-slate-700 font-mono mt-0.5 block">
              {stats.totalBreakHours} سا
            </span>
          </div>
        </div>

        {/* Conflict Warning */}
        {stats.conflicts.length > 0 && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 space-y-1">
            <div className="flex items-center gap-2 font-bold text-red-700">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>تم الكشف عن تداخل أو تعارض زمني بين الحصص!</span>
            </div>
            {stats.conflicts.map((conf, idx) => (
              <p key={idx} className="mr-6 text-red-800">
                • {conf.reason}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* View Switcher & Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg text-xs font-medium">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            جدول التوزيع الأسبوعي المجدول (Matrice)
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            قائمة الحصص التفصيلية (Liste)
          </button>
        </div>

        <div className="text-xs text-slate-500">
          <span>توزيع الساعات حسب المقاييس: </span>
          {Object.entries(stats.hoursBySubject).map(([subj, hrs], i) => (
            <span key={subj} className="font-medium text-slate-800 mr-2">
              {subj} ({hrs} سا)
              {i < Object.keys(stats.hoursBySubject).length - 1 && ' · '}
            </span>
          ))}
        </div>
      </div>

      {/* Grid Matrix View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS_OF_WEEK.map((dayName) => {
            const daySessions = timetable.sessions
              .filter((s) => s.day.includes(dayName.split(' ')[0]))
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <div
                key={dayName}
                className={`bg-white rounded-xl border ${
                  daySessions.length > 0 ? 'border-slate-200' : 'border-dashed border-slate-200 opacity-60'
                } shadow-xs overflow-hidden flex flex-col`}
              >
                <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-bold text-xs md:text-sm text-slate-900">{dayName}</h3>
                  <span className="text-xs font-mono text-slate-500">
                    {daySessions.filter((s) => !s.isBreak).reduce((acc, s) => acc + (s.durationHours || 0), 0)} سا
                  </span>
                </div>

                <div className="p-3 space-y-2.5 flex-1">
                  {daySessions.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">لا توجد حصص مبرمجة في هذا اليوم</div>
                  ) : (
                    daySessions.map((session) => (
                      <div
                        key={session.id}
                        className={`p-3 rounded-lg border text-xs transition-all ${
                          session.isBreak
                            ? 'bg-amber-50/50 border-amber-200 text-amber-900'
                            : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {session.startTime} - {session.endTime}
                            </span>
                          </span>
                          <span className="font-mono font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {session.durationHours} سا
                          </span>
                        </div>

                        <div className="font-semibold text-slate-900 mt-1 line-clamp-1">{session.subject}</div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                          <div className="flex items-center gap-2">
                            {session.room && (
                              <span className="flex items-center gap-0.5">
                                <MapPin className="w-3 h-3" />
                                <span>{session.room}</span>
                              </span>
                            )}
                            <span className="flex items-center gap-0.5">
                              <Users className="w-3 h-3" />
                              <span>{session.group}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setEditingSession({ ...session })}
                              className="p-1 text-slate-500 hover:text-slate-800 rounded"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleDeleteSession(session.id)}
                              className="p-1 text-red-500 hover:text-red-700 rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed List View */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">اليوم</th>
                  <th className="py-3 px-4">الفترة الزمنية</th>
                  <th className="py-3 px-4 text-center">المدة</th>
                  <th className="py-3 px-4">المقياس / المادة</th>
                  <th className="py-3 px-4">الفوج</th>
                  <th className="py-3 px-4">القاعة / الورشة</th>
                  <th className="py-3 px-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {timetable.sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.day}</td>
                    <td className="py-3 px-4 font-mono">
                      {s.startTime} - {s.endTime}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-center text-emerald-800">
                      {s.durationHours} سا
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {s.subject}
                      {s.isBreak && <span className="mr-2 text-amber-700 text-[10px]">(استراحة)</span>}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.group}</td>
                    <td className="py-3 px-4 text-slate-600">{s.room || '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setEditingSession({ ...s })}
                          className="p-1 text-slate-500 hover:text-slate-800 rounded"
                          title="تعديل الحصة"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSession(s.id)}
                          className="p-1 text-red-500 hover:text-red-700 rounded"
                          title="حذف الحصة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Session Modal */}
      {(isAddingSession || editingSession) && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingSession ? 'تعديل الحصة الزمنية' : 'إضافة حصة زمنية جديدة'}
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const start = formData.get('startTime') as string;
                const end = formData.get('endTime') as string;
                const dur = calculateDuration(start, end);

                const sessionData: TimetableSession = {
                  id: editingSession ? editingSession.id : `sess_${Date.now()}`,
                  day: (formData.get('day') as string).trim(),
                  startTime: start,
                  endTime: end,
                  durationHours: dur,
                  subject: (formData.get('subject') as string).trim(),
                  group: (formData.get('group') as string).trim() || timetable.group,
                  room: (formData.get('room') as string).trim(),
                  isBreak: formData.get('isBreak') === 'on',
                };

                handleSaveSession(sessionData);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-semibold mb-1">اليوم:</label>
                <select
                  name="day"
                  defaultValue={editingSession?.day || DAYS_OF_WEEK[0]}
                  required
                  className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">وقت البدء:</label>
                  <input
                    name="startTime"
                    type="time"
                    defaultValue={editingSession?.startTime || '08:00'}
                    required
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">وقت الانتهاء:</label>
                  <input
                    name="endTime"
                    type="time"
                    defaultValue={editingSession?.endTime || '10:00'}
                    required
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">المقياس / المادة:</label>
                <input
                  name="subject"
                  defaultValue={editingSession?.subject || ''}
                  required
                  placeholder="مثال: M01 - Frontend Architecture"
                  className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">الفوج / القسم:</label>
                  <input
                    name="group"
                    defaultValue={editingSession?.group || timetable.group}
                    required
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">القاعة أو الورشة:</label>
                  <input
                    name="room"
                    defaultValue={editingSession?.room || ''}
                    placeholder="مثال: قاعة 02"
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isBreak"
                  name="isBreak"
                  defaultChecked={editingSession?.isBreak}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="isBreak" className="text-slate-700">
                  فترة استراحة (لا تُحتسب ضمن ساعات التدريس)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingSession(false);
                    setEditingSession(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-xs"
                >
                  حفظ الحصة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
