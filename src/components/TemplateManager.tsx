import React, { useState } from 'react';
import {
  FileText,
  Upload,
  CheckCircle,
  AlertCircle,
  Eye,
  Download,
  Layers,
  Settings2,
  Table,
  Plus,
  Trash2,
  Save,
  RotateCcw,
} from 'lucide-react';
import { DocumentTemplateMeta } from '../utils/defaultTemplates';
import { analyzeDocxFile, DocxAnalysisResult } from '../utils/docxProcessor';
import { analyzePdfFile, PdfAnalysisResult } from '../utils/pdfProcessor';

interface TemplateManagerProps {
  templates: DocumentTemplateMeta[];
  onUpdateTemplate: (updated: DocumentTemplateMeta) => void;
  onAddNewTemplate: (newTemplate: DocumentTemplateMeta, fileBuffer: ArrayBuffer) => void;
  templateFiles: Record<string, ArrayBuffer>;
}

// Available application fields that can be mapped
export const AVAILABLE_DATA_FIELDS = [
  { key: 'teacher', labelAr: 'اسم الأستاذ / المكون', labelFr: 'Nom du formateur', placeholder: '{{teacher_name}}' },
  { key: 'institution', labelAr: 'المؤسسة التكوينية', labelFr: "Nom de l'établissement", placeholder: '{{institution_name}}' },
  { key: 'academicYear', labelAr: 'السنة التكوينية', labelFr: 'Année de formation', placeholder: '{{academic_year}}' },
  { key: 'specialty', labelAr: 'التخصص / الشعبة', labelFr: 'Spécialité / Branche', placeholder: '{{specialty}}' },
  { key: 'trainingLevel', labelAr: 'المستوى التأهيلي', labelFr: 'Niveau de qualification', placeholder: '{{training_level}}' },
  { key: 'group', labelAr: 'اسم الفوج / القسم', labelFr: 'Groupe / Section', placeholder: '{{group_name}}' },
  { key: 'subject', labelAr: 'المقياس / المادة', labelFr: 'Module / Matière', placeholder: '{{subject_name}}' },
  { key: 'allocatedHours', labelAr: 'الحجم الساعي المبرمج للمقياس', labelFr: 'Volume alloué au module', placeholder: '{{allocated_hours}}' },
  { key: 'completedHours', labelAr: 'الحجم الساعي المنجز للمقياس', labelFr: 'Volume réalisé', placeholder: '{{completed_hours}}' },
  { key: 'remainingHours', labelAr: 'الحجم الساعي المتبقي', labelFr: 'Volume restant', placeholder: '{{remaining_hours}}' },
  { key: 'completionPercentage', labelAr: 'نسبة الإنجاز المئوية (%)', labelFr: "Taux d'avancement (%)", placeholder: '{{completion_percentage}}' },
  { key: 'weekNumber', labelAr: 'رقم الأسبوع', labelFr: 'Semaine N°', placeholder: '{{week_number}}' },
  { key: 'weekStart', labelAr: 'بداية الأسبوع', labelFr: 'Date début semaine', placeholder: '{{week_start}}' },
  { key: 'weekEnd', labelAr: 'نهاية الأسبوع', labelFr: 'Date fin semaine', placeholder: '{{week_end}}' },
  { key: 'weeklyTotalHours', labelAr: 'المجموع الأسبوعي للساعات', labelFr: 'Total heures semaine', placeholder: '{{weekly_total_hours}}' },
];

export const AVAILABLE_TABLE_COLUMN_FIELDS = [
  { key: 'lesson_order', labelAr: 'رقم الدرس الترتيبي', labelFr: 'N° ordre leçon' },
  { key: 'lesson_title', labelAr: 'عنوان الدرس / المحتوى البيداغوجي', labelFr: 'Intitulé de la leçon' },
  { key: 'lesson_allocated', labelAr: 'الحجم الساعي المبرمج للدرس', labelFr: 'Heures prévues' },
  { key: 'lesson_completed', labelAr: 'الحجم الساعي المنجز للدرس', labelFr: 'Heures réalisées' },
  { key: 'lesson_remaining', labelAr: 'الساعات المتبقية للدرس', labelFr: 'Heures restantes' },
  { key: 'lesson_date', labelAr: 'تاريخ الإنجاز الفعلي', labelFr: 'Date de réalisation' },
  { key: 'lesson_obs', labelAr: 'الملاحظات وتأشيرة الأستاذ', labelFr: 'Observations' },
  { key: 'session_day', labelAr: 'اليوم (الأحد، الإثنين...)', labelFr: 'Jour de la séance' },
  { key: 'session_time', labelAr: 'فترة التوقيت (من - إلى)', labelFr: 'Horaire séance' },
  { key: 'session_duration', labelAr: 'مدة الحصة بالساعات', labelFr: 'Durée en heures' },
  { key: 'session_module', labelAr: 'رمز واسم المقياس للحصة', labelFr: 'Module de la séance' },
  { key: 'session_lesson', labelAr: 'موضوع الدرس المبرمج في الحصة', labelFr: 'Contenu prévu en séance' },
  { key: 'session_room', labelAr: 'القاعة أو الورشة', labelFr: 'Salle / Atelier' },
  { key: 'session_obs', labelAr: 'ملاحظات الحصة', labelFr: 'Observations séance' },
];

export const TemplateManager: React.FC<TemplateManagerProps> = ({
  templates,
  onUpdateTemplate,
  onAddNewTemplate,
  templateFiles,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [mappingMode, setMappingMode] = useState<'methodA' | 'methodB'>('methodA');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewAnalysis, setPreviewAnalysis] = useState<DocxAnalysisResult | PdfAnalysisResult | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];

  // Handle uploading a new custom DOCX or PDF template
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const isDocx = file.name.endsWith('.docx');
      const isPdf = file.name.endsWith('.pdf');

      if (!isDocx && !isPdf) {
        throw new Error('يرجى رفع ملف بصيغة Word (.docx) أو PDF (.pdf) فقط');
      }

      let detectedPlaceholders: string[] = [];
      let detectedTables: any[] = [];

      if (isDocx) {
        const docxResult = await analyzeDocxFile(arrayBuffer);
        detectedPlaceholders = docxResult.placeholders;
        detectedTables = docxResult.tables;
        setPreviewAnalysis(docxResult);
      } else {
        const pdfResult = await analyzePdfFile(arrayBuffer);
        detectedPlaceholders = pdfResult.formFieldNames;
        setPreviewAnalysis(pdfResult);
      }

      // Build default placeholder mapping from detected placeholders
      const placeholdersMap: Record<string, string> = {};
      for (const ph of detectedPlaceholders) {
        const matched = AVAILABLE_DATA_FIELDS.find(
          (f) => f.key.toLowerCase() === ph.toLowerCase() || f.placeholder.includes(ph)
        );
        if (matched) {
          placeholdersMap[ph] = matched.key;
        } else {
          placeholdersMap[ph] = ph; // fallback
        }
      }

      // Default table mapping
      const tableMappings = detectedTables.map((tbl, idx) => ({
        tableIndex: idx,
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
      }));

      const newTemplateMeta: DocumentTemplateMeta = {
        id: `tpl_custom_${Date.now()}`,
        nameAr: `نموذج مخصص: ${file.name.replace(/\.[^/.]+$/, '')}`,
        nameFr: `Modèle personnalisé: ${file.name}`,
        type: currentTemplate?.type || 'fiche_suivi',
        format: isDocx ? 'docx' : 'pdf',
        fileName: file.name,
        descriptionAr: `تم رفعه بواسطة المستخدم بتاريخ ${new Date().toLocaleDateString('ar-DZ')}.`,
        descriptionFr: `Importé par l'utilisateur.`,
        isDefault: false,
        version: 'نسخة مخصصة جديدة',
        uploadedAt: new Date().toISOString().split('T')[0],
        mapping: {
          templateId: `tpl_custom_${Date.now()}`,
          templateType: currentTemplate?.type || 'fiche_suivi',
          placeholdersMap,
          tableMappings,
        },
      };

      onAddNewTemplate(newTemplateMeta, arrayBuffer);
      setSelectedTemplateId(newTemplateMeta.id);
      setSaveSuccessMsg('تم رفع وتحليل النموذج بنجاح وتعيينه كنموذج نشط.');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Template upload failed:', err);
      setUploadError(err.message || 'فشل في قراءة ملف النموذج');
    } finally {
      setIsUploading(false);
      // Reset input value
      e.target.value = '';
    }
  };

  const handleDownloadOriginal = () => {
    const buffer = templateFiles[currentTemplate.id];
    if (!buffer) return;

    const blob = new Blob([buffer], {
      type: currentTemplate.format === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentTemplate.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdatePlaceholderMap = (placeholderKey: string, fieldKey: string) => {
    const updated = {
      ...currentTemplate,
      mapping: {
        ...currentTemplate.mapping,
        placeholdersMap: {
          ...currentTemplate.mapping.placeholdersMap,
          [placeholderKey]: fieldKey,
        },
      },
    };
    onUpdateTemplate(updated);
  };

  const handleUpdateTableColumnMap = (colIdx: number, fieldKey: string) => {
    const tableMappings = [...(currentTemplate.mapping.tableMappings || [])];
    if (tableMappings.length === 0) {
      tableMappings.push({
        tableIndex: 0,
        headerRowIndex: 0,
        dataRowIndex: 1,
        columnToFieldMap: {},
      });
    }

    tableMappings[0] = {
      ...tableMappings[0],
      columnToFieldMap: {
        ...tableMappings[0].columnToFieldMap,
        [colIdx]: fieldKey,
      },
    };

    const updated = {
      ...currentTemplate,
      mapping: {
        ...currentTemplate.mapping,
        tableMappings,
      },
    };
    onUpdateTemplate(updated);
  };

  const handleSaveConfiguration = () => {
    setSaveSuccessMsg('تم حفظ وتثبيت إعدادات الربط بنجاح! سيتم استخدامها تلقائياً عند توليد الوثائق.');
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Guidance */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-6 h-6 text-emerald-600" />
              <span>إدارة النماذج والوثائق الإدارية الأصلية</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              تتيح لك هذه الواجهة استخدام نماذجك الإدارية الأصلية (Word DOCX أو PDF) المعتمدة في مؤسستك، وربط حقولها وجداولها ببيانات التكوين ليتم تعبئتها أسبوعياً تلقائياً دون إعادة تهيئة.
            </p>
          </div>

          {/* Upload Button */}
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-xs cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{isUploading ? 'جاري التحليل...' : 'رفع نموذج أصلي جديد'}</span>
              <input
                type="file"
                accept=".docx,.pdf"
                className="hidden"
                disabled={isUploading}
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        {uploadError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {saveSuccessMsg && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}
      </div>

      {/* Template Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {templates.map((tpl) => {
          const isSelected = tpl.id === selectedTemplateId;
          return (
            <div
              key={tpl.id}
              onClick={() => setSelectedTemplateId(tpl.id)}
              className={`p-4 rounded-xl border text-right cursor-pointer transition-all ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                  {tpl.format}
                </span>
                {tpl.isDefault ? (
                  <span className="text-xs text-emerald-700 font-medium">نموذج رسمي معتمد</span>
                ) : (
                  <span className="text-xs text-amber-700 font-medium">نسخة مخصصة</span>
                )}
              </div>

              <h3 className="font-bold text-slate-900 text-sm line-clamp-2">{tpl.nameAr}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-1">{tpl.nameFr}</p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>{tpl.fileName}</span>
                <span>{tpl.version}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Configuration Workspace */}
      {currentTemplate && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Workspace Header */}
          <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-slate-900">{currentTemplate.nameAr}</h2>
                <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md font-mono">
                  {currentTemplate.fileName}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{currentTemplate.descriptionAr}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadOriginal}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                title="تنزيل النموذج الأصلي بدون أي تعديل"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل النموذج الأصلي</span>
              </button>

              <button
                onClick={handleSaveConfiguration}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>حفظ التكوين والربط</span>
              </button>
            </div>
          </div>

          {/* Mapping Method Switcher */}
          <div className="px-6 pt-4 border-b border-slate-200 bg-slate-50/50">
            <div className="flex items-center gap-2 text-sm">
              <button
                onClick={() => setMappingMode('methodA')}
                className={`pb-3 px-4 font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                  mappingMode === 'methodA'
                    ? 'border-emerald-600 text-emerald-800'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Settings2 className="w-4 h-4" />
                <span>الطريقة أ: ربط الوسوم التلقائي (Placeholders Replacement)</span>
              </button>

              <button
                onClick={() => setMappingMode('methodB')}
                className={`pb-3 px-4 font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                  mappingMode === 'methodB'
                    ? 'border-emerald-600 text-emerald-800'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Table className="w-4 h-4" />
                <span>الطريقة ب: الربط المرئي للجداول وتكرار السطور (Visual Table Mapping)</span>
              </button>
            </div>
          </div>

          {/* Workspace Body */}
          <div className="p-6">
            {mappingMode === 'methodA' ? (
              <div className="space-y-4">
                <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-lg p-4 text-xs text-emerald-900 leading-relaxed">
                  <strong>كيف تعمل الطريقة أ:</strong> يتم الكشف تلقائياً عن الوسوم المحصورة بين قوسين{' '}
                  <code className="bg-white px-1.5 py-0.5 rounded border border-emerald-300 font-mono text-emerald-800">
                    {'{{وسم}}'}
                  </code>{' '}
                  داخل مستند Word الأصلي واستبدالها بالقيمة الفعلية المخزنة في التطبيق مع الحفاظ التام على نوع وحجم الخط ولون التنسيق ومكان الفقرة.
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">وسم النموذج الأصلي في المستند</th>
                        <th className="py-3 px-4">الحقل المقابل في بيانات التطبيق</th>
                        <th className="py-3 px-4">مثال على القيمة المستبدلة</th>
                        <th className="py-3 px-4 text-center">حالة الربط</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(currentTemplate.mapping.placeholdersMap).map(([phKey, mappedFieldKey]) => {
                        const targetField = AVAILABLE_DATA_FIELDS.find((f) => f.key === mappedFieldKey);
                        return (
                          <tr key={phKey} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono font-medium text-slate-900">
                              {`{{${phKey}}}`}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={mappedFieldKey}
                                onChange={(e) => handleUpdatePlaceholderMap(phKey, e.target.value)}
                                className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1.5 px-2 text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                              >
                                {AVAILABLE_DATA_FIELDS.map((field) => (
                                  <option key={field.key} value={field.key}>
                                    {field.labelAr} ({field.key})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              {mappedFieldKey === 'teacher' && 'أستاذ(ة) التكوين المهني'}
                              {mappedFieldKey === 'institution' && 'المعهد الوطني المتخصص في التكوين المهني'}
                              {mappedFieldKey === 'academicYear' && '2026 / 2027'}
                              {mappedFieldKey === 'specialty' && 'تطوير تطبيقات الويب والهاتف'}
                              {mappedFieldKey === 'trainingLevel' && 'تقني سامي (BTS)'}
                              {mappedFieldKey === 'group' && 'فوج 01'}
                              {mappedFieldKey === 'subject' && 'M01 - Frontend Architecture'}
                              {mappedFieldKey === 'allocatedHours' && '60'}
                              {mappedFieldKey === 'completedHours' && '20'}
                              {mappedFieldKey === 'remainingHours' && '40'}
                              {mappedFieldKey === 'completionPercentage' && '33.3%'}
                              {mappedFieldKey === 'weekNumber' && 'الأسبوع 05'}
                              {mappedFieldKey === 'weeklyTotalHours' && '16 سا'}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>مربوط</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-800 leading-relaxed">
                  <strong>كيف تعمل الطريقة ب (للنماذج بدون وسوم جاهزة):</strong> نحدد الجدول الرئيسي في المستند الأصلي، ونعين سطر الترويسة وسطر البيانات النموذجي. عند إنشاء الوثيقة، يقوم النظام باستنساخ نفس السطر الأصلي وتكراره تلقائياً لكل درس أو حصة مع الحفاظ على كل الحدود والعروض وخلفيات الخلايا.
                </div>

                {/* Table Column Mapping Editor */}
                <div className="border border-slate-200 rounded-lg p-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 pb-3 border-b border-slate-200">
                    <div>
                      <span>الجدول رقم: </span>
                      <span className="font-bold text-slate-900">الجدول 1 (جدول الدروس والحصص)</span>
                    </div>
                    <div>
                      <span>سطر الترويسة: </span>
                      <span className="font-bold text-slate-900">السطر الأول (0)</span>
                    </div>
                    <div>
                      <span>السطر النموذجي القابل للتكرار: </span>
                      <span className="font-bold text-emerald-800">السطر الثاني (1)</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">رقم العمود</th>
                          <th className="py-2.5 px-3">عنوان العمود في النموذج الأصلي</th>
                          <th className="py-2.5 px-3">البيانات المحقونة في كل سطر</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {currentTemplate.type === 'fiche_suivi' ? (
                          <>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 1</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">الرقم الترتيبي (N°)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[0] || 'lesson_order'}
                                  onChange={(e) => handleUpdateTableColumnMap(0, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 2</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">عنوان الدرس / المحتوى البيداغوجي</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[1] || 'lesson_title'}
                                  onChange={(e) => handleUpdateTableColumnMap(1, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 3</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">الحجم الساعي المبرمج (Prévu)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[2] || 'lesson_allocated'}
                                  onChange={(e) => handleUpdateTableColumnMap(2, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 4</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">الحجم الساعي المنجز (Réalisé)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[3] || 'lesson_completed'}
                                  onChange={(e) => handleUpdateTableColumnMap(3, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 5</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">الساعات المتبقية (Reste)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[4] || 'lesson_remaining'}
                                  onChange={(e) => handleUpdateTableColumnMap(4, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 6</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">تاريخ الإنجاز (Date)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[5] || 'lesson_date'}
                                  onChange={(e) => handleUpdateTableColumnMap(5, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 7</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">الملاحظات وتأشيرة الأستاذ</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[6] || 'lesson_obs'}
                                  onChange={(e) => handleUpdateTableColumnMap(6, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          </>
                        ) : (
                          <>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 1</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">اليوم (Jour)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[0] || 'session_day'}
                                  onChange={(e) => handleUpdateTableColumnMap(0, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 2</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">التوقيت (Horaire)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[1] || 'session_time'}
                                  onChange={(e) => handleUpdateTableColumnMap(1, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 3</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">المدة (Durée)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[2] || 'session_duration'}
                                  onChange={(e) => handleUpdateTableColumnMap(2, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 4</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">المقياس (Module)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[3] || 'session_module'}
                                  onChange={(e) => handleUpdateTableColumnMap(3, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 5</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">موضوع الدرس المبرمج (Contenu)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[4] || 'session_lesson'}
                                  onChange={(e) => handleUpdateTableColumnMap(4, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-3 font-mono">العمود 6</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">القاعة / الورشة (Salle)</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={currentTemplate.mapping.tableMappings?.[0]?.columnToFieldMap[5] || 'session_room'}
                                  onChange={(e) => handleUpdateTableColumnMap(5, e.target.value)}
                                  className="w-full max-w-xs bg-white border border-slate-300 rounded-md py-1 px-2 text-xs"
                                >
                                  {AVAILABLE_TABLE_COLUMN_FIELDS.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.labelAr}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
