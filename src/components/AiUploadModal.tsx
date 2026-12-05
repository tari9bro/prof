import React, { useState } from 'react';
import {
  Sparkles,
  Upload,
  X,
  CheckCircle,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  File,
  Loader2,
  Check,
} from 'lucide-react';
import { Curriculum } from '../utils/curriculumMath';
import { Timetable } from '../utils/timetablePlanner';
import * as XLSX from 'xlsx';

interface AiUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentType: 'curriculum' | 'timetable';
  onCurriculumExtracted: (curriculum: Curriculum) => void;
  onTimetableExtracted: (timetable: Timetable) => void;
}

export const AiUploadModal: React.FC<AiUploadModalProps> = ({
  isOpen,
  onClose,
  documentType,
  onCurriculumExtracted,
  onTimetableExtracted,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractedResult, setExtractedResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setErrorMsg(null);
      setExtractedResult(null);
    }
  };

  const handleProcessFile = async () => {
    if (!selectedFile) {
      setErrorMsg('يرجى اختيار ملف أولاً');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);

    try {
      let rawText = '';
      let base64Data = '';
      let mimeType = selectedFile.type || 'application/octet-stream';

      // Check if Excel
      if (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls') || selectedFile.name.endsWith('.csv')) {
        const buffer = await selectedFile.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetNames = workbook.SheetNames;
        rawText = sheetNames
          .map((name) => {
            const sheet = workbook.Sheets[name];
            return `--- Sheet: ${name} ---\n` + XLSX.utils.sheet_to_csv(sheet);
          })
          .join('\n\n');
      } else {
        // Read as base64 for PDF, images, or DOCX
        const buffer = await selectedFile.arrayBuffer();
        let binary = '';
        const bytes = new Uint8Array(buffer);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        base64Data = btoa(binary);

        if (selectedFile.name.endsWith('.pdf')) {
          mimeType = 'application/pdf';
        } else if (selectedFile.name.endsWith('.docx')) {
          mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        }
      }

      // Call our secure server-side Gemini endpoint
      const response = await fetch('/api/gemini/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentType,
          mimeType,
          base64Data: base64Data || undefined,
          rawText: rawText || undefined,
          fileName: selectedFile.name,
        }),
      });

      const json = await response.json();

      if (!response.ok || json.error) {
        throw new Error(json.error || 'فشل في استخراج البيانات بواسطة نموذج الذكاء الاصطناعي');
      }

      setExtractedResult(json.data);
    } catch (err: any) {
      console.error('AI Document Analysis failed:', err);
      setErrorMsg(err.message || 'حدث خطأ أثناء معالجة المستند');
    } finally {
      setIsProcessing(false);
    }
  };

  // Quick Load Demo Sample if user doesn't have a document on hand
  const handleLoadDemoExtraction = () => {
    if (documentType === 'curriculum') {
      const demoData = {
        institution: 'المعهد الوطني المتخصص في التكوين المهني والتمهين',
        specialty: 'تطوير تطبيقات الويب والهاتف',
        trainingLevel: 'تقني سامي (BTS)',
        group: 'فوج DWM-01',
        academicYear: '2026 / 2027',
        officialTotalHours: 120,
        modules: [
          {
            id: `m_ai_${Date.now()}_1`,
            code: 'M01',
            title: 'هندسة واجهات الويب التفاعلية الحديثة',
            officialAllocatedHours: 60,
            units: [
              {
                id: `u_ai_1`,
                title: 'الوحدة 1: الأساسيات المعمارية',
                allocatedHours: 20,
                lessons: [
                  {
                    id: `l_ai_1`,
                    order: 1,
                    title: 'هيكلة المكونات وتدفق البيانات الأحادي',
                    allocatedHours: 10,
                    completedHours: 10,
                    isCompleted: true,
                  },
                  {
                    id: `l_ai_2`,
                    order: 2,
                    title: 'النماذج الديناميكية والتحقق المتقدم',
                    allocatedHours: 10,
                    completedHours: 5,
                    isCompleted: false,
                  },
                ],
              },
            ],
          },
        ],
      };
      setExtractedResult(demoData);
    } else {
      const demoTimetable = {
        institution: 'المعهد الوطني المتخصص في التكوين المهني',
        specialty: 'تطوير تطبيقات الويب والهاتف',
        group: 'فوج DWM-01',
        teacher: 'أستاذ(ة) التكوين المهني',
        academicYear: '2026 / 2027',
        weeklyTotalHours: 16,
        sessions: [
          {
            id: `s_ai_1`,
            day: 'الأحد (Dimanche)',
            startTime: '08:00',
            endTime: '10:00',
            durationHours: 2,
            subject: 'M01 - هندسة واجهات الويب',
            group: 'DWM-01',
            room: 'مخبر الإعلام الآلي 1',
          },
          {
            id: `s_ai_2`,
            day: 'الثلاثاء (Mardi)',
            startTime: '08:00',
            endTime: '11:00',
            durationHours: 3,
            subject: 'M01 - أعمال تطبيقية',
            group: 'DWM-01',
            room: 'ورشة التطوير',
          },
        ],
      };
      setExtractedResult(demoTimetable);
    }
  };

  const handleConfirmAndSave = () => {
    if (!extractedResult) return;

    if (documentType === 'curriculum') {
      const curriculumObj: Curriculum = {
        id: `curr_${Date.now()}`,
        institution: extractedResult.institution || 'مؤسسة التكوين المهني',
        specialty: extractedResult.specialty || 'تخصص التكوين المهني',
        trainingLevel: extractedResult.trainingLevel || 'تقني سامي',
        group: extractedResult.group || 'الفوج 01',
        academicYear: extractedResult.academicYear || '2026 / 2027',
        teacher: extractedResult.teacher || 'أستاذ التكوين المهني',
        officialTotalHours: extractedResult.officialTotalHours || 120,
        updatedAt: new Date().toISOString().split('T')[0],
        modules: extractedResult.modules || [],
      };
      onCurriculumExtracted(curriculumObj);
    } else {
      const timetableObj: Timetable = {
        id: `tt_${Date.now()}`,
        institution: extractedResult.institution || 'مؤسسة التكوين المهني',
        specialty: extractedResult.specialty || 'تخصص التكوين المهني',
        group: extractedResult.group || 'الفوج 01',
        teacher: extractedResult.teacher || 'أستاذ التكوين المهني',
        academicYear: extractedResult.academicYear || '2026 / 2027',
        weeklyTotalHours: extractedResult.weeklyTotalHours || 16,
        sessions: extractedResult.sessions || [],
      };
      onTimetableExtracted(timetableObj);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-bold text-slate-900">
                {documentType === 'curriculum'
                  ? 'قراءة واستخراج البرنامج البيداغوجي بواسطة الذكاء الاصطناعي'
                  : 'قراءة واستخراج استعمال الزمن بواسطة الذكاء الاصطناعي'}
              </h2>
              <p className="text-xs text-slate-500">
                يدعم صيغ DOCX و PDF و XLSX و صور الجداول الرسمية.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 overflow-y-auto pr-1 flex-1 text-xs">
          {/* File Picker */}
          {!extractedResult && (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-emerald-500 transition-colors bg-slate-50/50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="font-semibold text-slate-800">اسحب وأفلت الملف هنا أو انقر للاختيار</p>
              <p className="text-slate-500 text-[11px] mt-1">DOCX, PDF, XLSX, XLS, CSV أو صور ممسوحة ضوئياً</p>

              <input
                type="file"
                id="aiFileInput"
                accept=".docx,.pdf,.xlsx,.xls,.csv,image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="mt-4 flex items-center justify-center gap-3">
                <label
                  htmlFor="aiFileInput"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer transition-colors shadow-xs"
                >
                  {selectedFile ? selectedFile.name : 'اختيار ملف من جهازك'}
                </label>

                <button
                  type="button"
                  onClick={handleLoadDemoExtraction}
                  className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg transition-colors"
                >
                  تجربة استخراج فوري بنموذج رسمي
                </button>
              </div>

              {selectedFile && (
                <div className="mt-4 p-2 bg-white rounded-lg border border-slate-200 inline-flex items-center gap-2 text-slate-700">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">{selectedFile.name}</span>
                  <span className="text-[10px] text-slate-400">
                    ({Math.round(selectedFile.size / 1024)} KB)
                  </span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Extracted Preview Review */}
          {extractedResult && (
            <div className="space-y-3 border border-emerald-200 bg-emerald-50/30 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>تم استخراج وتفكيك هيكل الوثيقة بنجاح! راجع البيانات أدناه:</span>
                </span>
                <button
                  onClick={() => setExtractedResult(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  إعادة المعالجة
                </button>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="font-bold text-slate-700">المؤسسة: </span>
                    <span>{extractedResult.institution || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">التخصص: </span>
                    <span>{extractedResult.specialty || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">الفوج: </span>
                    <span>{extractedResult.group || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">السنة التكوينية: </span>
                    <span>{extractedResult.academicYear || '—'}</span>
                  </div>
                </div>

                {documentType === 'curriculum' && extractedResult.modules && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-800 block mb-1">
                      المقاييس والدروس المكتشفة ({extractedResult.modules.length} موديولات):
                    </span>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {extractedResult.modules.map((m: any, idx: number) => (
                        <div key={idx} className="p-2 bg-slate-50 rounded text-[11px]">
                          <strong>{m.code}</strong>: {m.title} ({m.officialAllocatedHours} سا)
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {documentType === 'timetable' && extractedResult.sessions && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-800 block mb-1">
                      الحصص الأسبوعية المكتشفة ({extractedResult.sessions.length} حصص):
                    </span>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {extractedResult.sessions.map((s: any, idx: number) => (
                        <div key={idx} className="p-1.5 bg-slate-50 rounded text-[11px] flex justify-between">
                          <span>
                            {s.day} ({s.startTime} - {s.endTime})
                          </span>
                          <span className="font-bold">{s.subject}</span>
                          <span>{s.durationHours} سا</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-xs"
          >
            إلغاء
          </button>

          {!extractedResult ? (
            <button
              onClick={handleProcessFile}
              disabled={isProcessing || !selectedFile}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold rounded-lg shadow-xs flex items-center gap-2 text-xs cursor-pointer"
            >
              {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isProcessing ? 'جاري التحليل واستخراج البيانات...' : 'بدء قراءة الوثيقة بواسطة AI'}</span>
            </button>
          ) : (
            <button
              onClick={handleConfirmAndSave}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-xs flex items-center gap-2 text-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>اعتماد البيانات وحفظها في المنظومة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
