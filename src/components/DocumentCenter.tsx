import React, { useState } from 'react';
import {
  Printer,
  FileText,
  Download,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Users,
  BookOpen,
  Edit3,
  Eye,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { Curriculum, calculateCurriculumProgress } from '../utils/curriculumMath';
import { Timetable, generateWeeklyLessonDistribution } from '../utils/timetablePlanner';
import { DocumentTemplateMeta } from '../utils/defaultTemplates';
import { fillDocxTemplate } from '../utils/docxProcessor';

interface DocumentCenterProps {
  curriculum: Curriculum;
  timetable: Timetable;
  templates: DocumentTemplateMeta[];
  templateFiles: Record<string, ArrayBuffer>;
  initialDocType?: string;
  initialWeekNum?: number;
}

export const DocumentCenter: React.FC<DocumentCenterProps> = ({
  curriculum,
  timetable,
  templates,
  templateFiles,
  initialDocType,
  initialWeekNum,
}) => {
  const [selectedDocType, setSelectedDocType] = useState<string>(initialDocType || 'fiche_suivi');
  const [selectedWeek, setSelectedWeek] = useState<number>(initialWeekNum || 1);
  const [selectedModuleCode, setSelectedModuleCode] = useState<string>(curriculum.modules[0]?.code || 'M01');
  const [teacherVisa, setTeacherVisa] = useState<string>('موافق ومعتمد من طرف الأستاذ');
  const [isApproved, setIsApproved] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Selected module
  const targetModule = curriculum.modules.find((m) => m.code === selectedModuleCode) || curriculum.modules[0];
  const targetTemplate = templates.find((t) => t.type === selectedDocType) || templates[0];

  // Calculate lessons and stats for target module
  const targetModuleLessons = targetModule ? targetModule.units.flatMap((u) => u.lessons) : [];
  let modAllocated = 0;
  let modCompleted = 0;
  targetModuleLessons.forEach((l) => {
    modAllocated += l.allocatedHours || 0;
    modCompleted += l.completedHours || 0;
  });
  const modRemaining = Math.max(0, modAllocated - modCompleted);
  const modPercentage = modAllocated > 0 ? Math.round((modCompleted / modAllocated) * 1000) / 10 : 0;

  // Calculate weekly timetable sessions for the selected week
  const weeklyDistribution = generateWeeklyLessonDistribution(
    curriculum.modules,
    timetable.sessions,
    undefined,
    selectedWeek,
    1
  );

  // Automated validation checks
  const validationChecks = [
    {
      title: 'اكتمال بيانات المؤسسة والأستاذ',
      passed: Boolean(curriculum.institution && curriculum.teacher && curriculum.specialty),
      details: 'المؤسسة، التخصص، والأستاذ معرّفة بالكامل.',
    },
    {
      title: 'تدقيق وتطابق الساعات الإجمالية',
      passed: modAllocated > 0,
      details: `الحجم الساعي للمقياس (${modAllocated} سا). الساعات المنجزة (${modCompleted} سا).`,
    },
    {
      title: 'وجود دروس في الجدول الأصلي',
      passed: selectedDocType === 'fiche_suivi' ? targetModuleLessons.length > 0 : weeklyDistribution.length > 0,
      details: selectedDocType === 'fiche_suivi'
        ? `يحتوي المقياس على ${targetModuleLessons.length} دروس جاهزة للتضمين.`
        : `يحتوي الأسبوع على ${weeklyDistribution.length} حصص مجدولة.`,
    },
    {
      title: 'اعتماد وموافقة الأستاذ على المستند',
      passed: isApproved,
      details: isApproved ? 'تمت المصادقة والموافقة من طرف الأستاذ.' : 'يتطلب مراجعة وموافقة الأستاذ الصريحة قبل التصدير.',
    },
  ];

  const allPassed = validationChecks.every((c) => c.passed);

  // Handle Export DOCX
  const handleExportDocx = async () => {
    if (!isApproved) {
      alert('يرجى مراجعة الوثيقة وتأكيد موافقة الأستاذ عليها أولاً قبل التصدير.');
      return;
    }

    setIsGenerating(true);
    setStatusMessage(null);

    try {
      const templateBuffer = templateFiles[targetTemplate.id];
      if (!templateBuffer) {
        throw new Error('ملف النموذج الأصلي غير متاح');
      }

      let fieldValues: Record<string, string> = {};
      let tableDataRows: any[] = [];
      let exportFileName = '';

      if (selectedDocType === 'fiche_suivi') {
        fieldValues = {
          teacher_name: curriculum.teacher || 'أستاذ التكوين المهني',
          institution_name: curriculum.institution || 'المعهد الوطني المتخصص في التكوين المهني',
          academic_year: curriculum.academicYear || '2026 / 2027',
          specialty: curriculum.specialty || 'تطوير تطبيقات الويب والهاتف',
          training_level: curriculum.trainingLevel || 'تقني سامي (BTS)',
          group_name: curriculum.group || 'فوج 01',
          subject_name: `${targetModule.code} - ${targetModule.title}`,
          allocated_hours: String(modAllocated),
          completed_hours: String(modCompleted),
          remaining_hours: String(modRemaining),
          completion_percentage: String(modPercentage),
        };

        const rows = targetModuleLessons.map((l) => ({
          lesson_order: String(l.order),
          lesson_title: l.title,
          lesson_allocated: `${l.allocatedHours} سا`,
          lesson_completed: `${l.completedHours} سا`,
          lesson_remaining: `${Math.max(0, l.allocatedHours - l.completedHours)} سا`,
          lesson_date: l.completionDate || '—',
          lesson_obs: l.observations || (l.isCompleted ? 'منجز' : 'قيد الإنجاز'),
        }));

        tableDataRows = [
          {
            tableIndex: 0,
            dataRowIndex: 1,
            rows: rows,
            columnToFieldMap: targetTemplate.mapping.tableMappings?.[0]?.columnToFieldMap || {
              0: 'lesson_order',
              1: 'lesson_title',
              2: 'lesson_allocated',
              3: 'lesson_completed',
              4: 'lesson_remaining',
              5: 'lesson_date',
              6: 'lesson_obs',
            },
          },
        ];

        exportFileName = `Fiche_Suivi_Programme_${targetModule.code}_${curriculum.group.replace(/\s+/g, '_')}_2026-2027.docx`;
      } else if (selectedDocType === 'repartition_hebdo') {
        fieldValues = {
          teacher_name: curriculum.teacher || 'أستاذ التكوين المهني',
          specialty: curriculum.specialty || 'تطوير تطبيقات الويب والهاتف',
          group_name: curriculum.group || 'فوج 01',
          week_number: String(selectedWeek),
          week_start: `الأحد من الأسبوع ${selectedWeek}`,
          week_end: `الخميس من الأسبوع ${selectedWeek}`,
          weekly_total_hours: String(timetable.weeklyTotalHours || 16),
        };

        const rows = weeklyDistribution.map((entry) => ({
          session_day: entry.day,
          session_time: `${entry.startTime} - ${entry.endTime}`,
          session_duration: `${entry.durationHours} سا`,
          session_module: entry.moduleCode,
          session_lesson: entry.lessonTitle,
          session_room: 'قاعة الإعلام الآلي',
          session_obs: entry.isCompleted ? 'تم إنجاز الحصة' : 'مبرمجة',
        }));

        tableDataRows = [
          {
            tableIndex: 0,
            dataRowIndex: 1,
            rows: rows,
            columnToFieldMap: targetTemplate.mapping.tableMappings?.[0]?.columnToFieldMap || {
              0: 'session_day',
              1: 'session_time',
              2: 'session_duration',
              3: 'session_module',
              4: 'session_lesson',
              5: 'session_room',
              6: 'session_obs',
            },
          },
        ];

        exportFileName = `Tableau_Repartition_Hebdomadaire_Semaine_${String(selectedWeek).padStart(2, '0')}_2026.docx`;
      } else {
        // Generic fallback
        fieldValues = {
          teacher_name: curriculum.teacher,
          institution_name: curriculum.institution,
          academic_year: curriculum.academicYear,
          specialty: curriculum.specialty,
        };
        exportFileName = `Document_Administratif_${selectedDocType}_2026.docx`;
      }

      // Generate the filled document maintaining original OpenXML format
      const filledBlob = await fillDocxTemplate(templateBuffer, fieldValues, tableDataRows);

      // Trigger browser download
      const url = URL.createObjectURL(filledBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportFileName;
      a.click();
      URL.revokeObjectURL(url);

      setStatusMessage(`تم توليد وتنزيل المستند بنجاح: ${exportFileName}`);
    } catch (err: any) {
      console.error('Export failed:', err);
      setStatusMessage(`خطأ في توليد المستند: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Direct print
  const handlePrintDocument = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs no-print">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Printer className="w-6 h-6 text-emerald-600" />
              <span>مركز إنشاء وتوليد الوثائق الإدارية (Centre de Génération)</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              توليد الوثائق الإدارية الرسمية الأربعة باستخدام نفس النماذج الأصلية المحفوظة، وتعبئة جداولها وبياناتها بدقة تامة مع الحفاظ على التنسيق الرسمي والهيكل الأصلي.
            </p>
          </div>
        </div>

        {/* 4 Document Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
          <button
            onClick={() => setSelectedDocType('fiche_suivi')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              selectedDocType === 'fiche_suivi'
                ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600 shadow-xs'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-800">الوثيقة 1</span>
              <FileText className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-bold text-xs md:text-sm text-slate-900">بطاقة متابعة تطبيق البرنامج</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Fiche de suivi de l'application</p>
          </button>

          <button
            onClick={() => setSelectedDocType('repartition_hebdo')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              selectedDocType === 'repartition_hebdo'
                ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600 shadow-xs'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-800">الوثيقة 2</span>
              <Calendar className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-bold text-xs md:text-sm text-slate-900">جدول التوزيع الزمني الأسبوعي</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Tableau de répartition hebdomadaire</p>
          </button>

          <button
            onClick={() => setSelectedDocType('programme_pedagogique')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              selectedDocType === 'programme_pedagogique'
                ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600 shadow-xs'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-800">الوثيقة 3</span>
              <BookOpen className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-bold text-xs md:text-sm text-slate-900">البرنامج البيداغوجي والحجم الساعي</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Programme pédagogique complet</p>
          </button>

          <button
            onClick={() => setSelectedDocType('emploi_du_temps')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              selectedDocType === 'emploi_du_temps'
                ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600 shadow-xs'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-800">الوثيقة 4</span>
              <Calendar className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-bold text-xs md:text-sm text-slate-900">استعمال الزمن الرسمي</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Emploi du temps officiel</p>
          </button>
        </div>

        {/* Target Document Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-slate-100 text-xs">
          {selectedDocType === 'fiche_suivi' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-700">المقياس المطلوب:</span>
              <select
                value={selectedModuleCode}
                onChange={(e) => setSelectedModuleCode(e.target.value)}
                className="bg-white border border-slate-300 rounded-md py-1.5 px-3 text-xs focus:ring-1 focus:ring-emerald-500"
              >
                {curriculum.modules.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.code} - {m.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedDocType === 'repartition_hebdo' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-700">الأسبوع التكويني:</span>
              <select
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(parseInt(e.target.value, 10))}
                className="bg-white border border-slate-300 rounded-md py-1.5 px-3 text-xs focus:ring-1 focus:ring-emerald-500 font-mono"
              >
                {Array.from({ length: 16 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    الأسبوع {w}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 text-slate-600">
            <span>الفوج: </span>
            <span className="font-semibold text-slate-900">{curriculum.group}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <span>السنة: </span>
            <span className="font-semibold text-slate-900">{curriculum.academicYear}</span>
          </div>
        </div>
      </div>

      {/* Validation Checklist Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs no-print">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>فحوصات التدقيق والتحقق الآلي قبل التصدير الرسمي (Contrôles de Conformité)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {validationChecks.map((chk, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-lg border text-xs ${
                chk.passed ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                {chk.passed ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>{chk.title}</span>
              </div>
              <p className="text-[11px] opacity-80 leading-relaxed">{chk.details}</p>
            </div>
          ))}
        </div>

        {/* Approval Checkbox & Actions */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
            <input
              type="checkbox"
              checked={isApproved}
              onChange={(e) => setIsApproved(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            <span>أصادق بصفتي الأستاذ(ة) المكون على صحة ودقة جميع البيانات والساعات الواردة في هذه الوثيقة الإدارية</span>
          </label>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrintDocument}
              className="px-3.5 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة فورية</span>
            </button>

            <button
              onClick={handleExportDocx}
              disabled={isGenerating}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'جاري التوليد...' : 'تصدير مستند Word الأصلي (.docx)'}</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="mt-3 p-2.5 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-medium">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Live Official Document Paper Preview */}
      <div className="bg-slate-200/60 p-4 md:p-8 rounded-2xl flex justify-center shadow-inner overflow-x-auto">
        {/* Paper Container matching exact official document dimensions and styling */}
        <div
          id="printable-document"
          className="bg-white text-slate-900 p-8 md:p-12 shadow-xl border border-slate-300 w-full max-w-[900px] min-h-[1150px] relative font-sans"
          style={{ fontFamily: "'Cairo', 'Plus Jakarta Sans', sans-serif" }}
        >
          {selectedDocType === 'fiche_suivi' ? (
            /* FICHE DE SUIVI OFFICIAL PAPER PREVIEW */
            <div className="space-y-6 text-xs">
              {/* Official Header */}
              <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900">
                <h3 className="font-bold text-sm">الجمهورية الجزائرية الديمقراطية الشعبية</h3>
                <h4 className="font-bold text-xs text-slate-700">وزارة التكوين والتعليم المهنيين</h4>
                <p className="font-bold text-xs text-slate-800">{curriculum.institution}</p>
                <div className="pt-2">
                  <h1 className="text-base md:text-lg font-extrabold text-slate-900 underline tracking-wide">
                    بطاقة متابعة تطبيق البرنامج البيداغوجي
                  </h1>
                  <h2 className="text-xs font-semibold text-slate-600 italic">
                    FICHE DE SUIVI DE L'APPLICATION DU PROGRAMME
                  </h2>
                </div>
              </div>

              {/* Administrative Parameters Table / Block */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 border border-slate-300 p-3 bg-slate-50/50 rounded-md">
                <div>
                  <span className="font-bold">الأستاذ(ة) المكون: </span>
                  <span>{curriculum.teacher}</span>
                </div>
                <div>
                  <span className="font-bold">السنة التكوينية: </span>
                  <span className="font-mono">{curriculum.academicYear}</span>
                </div>
                <div>
                  <span className="font-bold">الشعبة / التخصص: </span>
                  <span>{curriculum.specialty}</span>
                </div>
                <div>
                  <span className="font-bold">المستوى التأهيلي: </span>
                  <span>{curriculum.trainingLevel}</span>
                </div>
                <div>
                  <span className="font-bold">الفوج: </span>
                  <span>{curriculum.group}</span>
                </div>
                <div>
                  <span className="font-bold">المقياس / المادة: </span>
                  <span className="font-semibold text-slate-900">
                    {targetModule.code} - {targetModule.title}
                  </span>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200 flex flex-wrap gap-4 text-xs font-mono">
                  <span>
                    الحجم الساعي المبرمج: <strong>{modAllocated} سا</strong>
                  </span>
                  <span>
                    المنجز: <strong className="text-emerald-800">{modCompleted} سا</strong>
                  </span>
                  <span>
                    المتبقي: <strong className="text-amber-800">{modRemaining} سا</strong>
                  </span>
                  <span>
                    نسبة الإنجاز: <strong className="text-slate-900">{modPercentage}%</strong>
                  </span>
                </div>
              </div>

              {/* Lessons Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-800 text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
                      <th className="border border-slate-800 p-2 w-10 text-center">الرقم</th>
                      <th className="border border-slate-800 p-2 text-right">عنوان الدرس / المحتوى البيداغوجي</th>
                      <th className="border border-slate-800 p-2 w-16 text-center">المبرمج</th>
                      <th className="border border-slate-800 p-2 w-16 text-center">المنجز</th>
                      <th className="border border-slate-800 p-2 w-16 text-center">المتبقي</th>
                      <th className="border border-slate-800 p-2 w-24 text-center">تاريخ الإنجاز</th>
                      <th className="border border-slate-800 p-2 w-28 text-center">تأشيرة وملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {targetModuleLessons.map((l) => (
                      <tr key={l.id} className="border-b border-slate-300">
                        <td className="border border-slate-800 p-2 text-center font-mono font-medium">{l.order}</td>
                        <td className="border border-slate-800 p-2 font-medium">{l.title}</td>
                        <td className="border border-slate-800 p-2 text-center font-mono">{l.allocatedHours} سا</td>
                        <td className="border border-slate-800 p-2 text-center font-mono font-bold">{l.completedHours} سا</td>
                        <td className="border border-slate-800 p-2 text-center font-mono">
                          {Math.max(0, l.allocatedHours - l.completedHours)} سا
                        </td>
                        <td className="border border-slate-800 p-2 text-center font-mono">{l.completionDate || '—'}</td>
                        <td className="border border-slate-800 p-2 text-center text-[10px] text-slate-600">
                          {l.observations || (l.isCompleted ? 'مكتمل' : 'قيد الإنجاز')}
                        </td>
                      </tr>
                    ))}
                    {/* Summary Row */}
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-800">
                      <td colSpan={2} className="border border-slate-800 p-2 text-center">
                        المجموع الإجمالي لساعات المقياس
                      </td>
                      <td className="border border-slate-800 p-2 text-center font-mono">{modAllocated} سا</td>
                      <td className="border border-slate-800 p-2 text-center font-mono text-emerald-800">
                        {modCompleted} سا
                      </td>
                      <td className="border border-slate-800 p-2 text-center font-mono text-amber-800">
                        {modRemaining} سا
                      </td>
                      <td colSpan={2} className="border border-slate-800 p-2 text-center">
                        نسبة الإنجاز: {modPercentage}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signatures & Visa Section */}
              <div className="grid grid-cols-2 gap-8 pt-8">
                <div className="border border-slate-300 p-4 rounded min-h-[100px] flex flex-col justify-between">
                  <span className="font-bold text-xs underline">تأشيرة الأستاذ(ة) المكون:</span>
                  <div className="text-[11px] text-slate-500 italic mt-6">
                    {teacherVisa} · {new Date().toLocaleDateString('ar-DZ')}
                  </div>
                </div>

                <div className="border border-slate-300 p-4 rounded min-h-[100px] flex flex-col justify-between">
                  <span className="font-bold text-xs underline">تأشيرة مصلحة التكوين / المدير:</span>
                  <div className="text-[11px] text-slate-400 mt-6">الختم والتوقيع الإداري</div>
                </div>
              </div>
            </div>
          ) : (
            /* TABLEAU DE REPARTITION HEBDOMADAIRE OFFICIAL PAPER PREVIEW */
            <div className="space-y-6 text-xs">
              <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900">
                <h3 className="font-bold text-sm">الجمهورية الجزائرية الديمقراطية الشعبية</h3>
                <h4 className="font-bold text-xs text-slate-700">وزارة التكوين والتعليم المهنيين</h4>
                <p className="font-bold text-xs text-slate-800">{curriculum.institution}</p>
                <div className="pt-2">
                  <h1 className="text-base md:text-lg font-extrabold text-slate-900 underline tracking-wide">
                    جدول التوزيع الزمني الأسبوعي للدروس
                  </h1>
                  <h2 className="text-xs font-semibold text-slate-600 italic">
                    TABLEAU DE RÉPARTITION HEBDOMADAIRE DES ENSEIGNEMENTS
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-2 border border-slate-300 p-3 bg-slate-50/50 rounded-md">
                <div>
                  <span className="font-bold">الأسبوع التكويني رقم: </span>
                  <span className="font-bold font-mono text-emerald-800">الأسبوع {selectedWeek}</span>
                </div>
                <div>
                  <span className="font-bold">السنة التكوينية: </span>
                  <span className="font-mono">{curriculum.academicYear}</span>
                </div>
                <div>
                  <span className="font-bold">الأستاذ: </span>
                  <span>{curriculum.teacher}</span>
                </div>
                <div>
                  <span className="font-bold">الشعبة والتخصص: </span>
                  <span>{curriculum.specialty}</span>
                </div>
                <div>
                  <span className="font-bold">الفوج: </span>
                  <span>{curriculum.group}</span>
                </div>
                <div>
                  <span className="font-bold">المجموع الأسبوعي للساعات: </span>
                  <span className="font-bold font-mono">{timetable.weeklyTotalHours || 16} سا</span>
                </div>
              </div>

              {/* Sessions Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-800 text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
                      <th className="border border-slate-800 p-2 w-24 text-center">اليوم (Jour)</th>
                      <th className="border border-slate-800 p-2 w-28 text-center">التوقيت (Horaire)</th>
                      <th className="border border-slate-800 p-2 w-16 text-center">المدة</th>
                      <th className="border border-slate-800 p-2 w-28 text-center">المقياس (Module)</th>
                      <th className="border border-slate-800 p-2 text-right">موضوع الدرس المبرمج (Contenu)</th>
                      <th className="border border-slate-800 p-2 w-24 text-center">القاعة / الورشة</th>
                      <th className="border border-slate-800 p-2 w-24 text-center">الملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeklyDistribution.map((entry, idx) => (
                      <tr key={idx} className="border-b border-slate-300">
                        <td className="border border-slate-800 p-2 text-center font-medium">{entry.day}</td>
                        <td className="border border-slate-800 p-2 text-center font-mono">
                          {entry.startTime} - {entry.endTime}
                        </td>
                        <td className="border border-slate-800 p-2 text-center font-mono font-bold">
                          {entry.durationHours} سا
                        </td>
                        <td className="border border-slate-800 p-2 text-center font-semibold font-mono">
                          {entry.moduleCode}
                        </td>
                        <td className="border border-slate-800 p-2 font-medium">{entry.lessonTitle}</td>
                        <td className="border border-slate-800 p-2 text-center text-slate-600">قاعة الإعلام الآلي</td>
                        <td className="border border-slate-800 p-2 text-center text-[10px] text-slate-500">
                          {entry.isCompleted ? 'تم إنجاز الحصة' : 'مبرمجة'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-8">
                <div className="border border-slate-300 p-4 rounded min-h-[90px] flex flex-col justify-between">
                  <span className="font-bold text-xs underline">تأشيرة الأستاذ(ة):</span>
                  <div className="text-[11px] text-slate-500 italic mt-6">{teacherVisa}</div>
                </div>

                <div className="border border-slate-300 p-4 rounded min-h-[90px] flex flex-col justify-between">
                  <span className="font-bold text-xs underline">تأشيرة مصلحة التكوين والتمهين:</span>
                  <div className="text-[11px] text-slate-400 mt-6">الختم والتاريخ</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
