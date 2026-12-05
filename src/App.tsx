/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header, ActiveTab } from './components/Header';
import { TemplateManager } from './components/TemplateManager';
import { CurriculumModule } from './components/CurriculumModule';
import { TimetableModule } from './components/TimetableModule';
import { PlanningTracker } from './components/PlanningTracker';
import { DocumentCenter } from './components/DocumentCenter';
import { AiUploadModal } from './components/AiUploadModal';
import {
  INITIAL_DEFAULT_TEMPLATES,
  INITIAL_CURRICULUM,
  INITIAL_TIMETABLE,
  DocumentTemplateMeta,
  createDefaultFicheSuiviDocx,
  createDefaultRepartitionHebdoDocx,
} from './utils/defaultTemplates';
import { Curriculum } from './utils/curriculumMath';
import { Timetable } from './utils/timetablePlanner';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('templates');
  const [templates, setTemplates] = useState<DocumentTemplateMeta[]>(INITIAL_DEFAULT_TEMPLATES);
  const [templateFiles, setTemplateFiles] = useState<Record<string, ArrayBuffer>>({});
  const [curriculum, setCurriculum] = useState<Curriculum>(INITIAL_CURRICULUM);
  const [timetable, setTimetable] = useState<Timetable>(INITIAL_TIMETABLE);

  // AI Modal state
  const [aiModal, setAiModal] = useState<{
    isOpen: boolean;
    documentType: 'curriculum' | 'timetable';
  }>({
    isOpen: false,
    documentType: 'curriculum',
  });

  // Generator pre-selected parameters
  const [generatorParams, setGeneratorParams] = useState<{
    docType: string;
    weekNum?: number;
  }>({
    docType: 'fiche_suivi',
    weekNum: 1,
  });

  const [hasApiKey, setHasApiKey] = useState<boolean>(true);

  // Initialize official binary DOCX files for default templates on startup
  useEffect(() => {
    async function initDefaultFiles() {
      try {
        const [ficheBuffer, repartitionBuffer] = await Promise.all([
          createDefaultFicheSuiviDocx(),
          createDefaultRepartitionHebdoDocx(),
        ]);

        setTemplateFiles((prev) => ({
          ...prev,
          tpl_fiche_suivi_v1: ficheBuffer,
          tpl_repartition_hebdo_v1: repartitionBuffer,
        }));
      } catch (err) {
        console.error('Failed to initialize default template binaries:', err);
      }
    }

    initDefaultFiles();

    // Check server health
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setHasApiKey(data.hasApiKey);
      })
      .catch((err) => {
        console.warn('Server health check skipped:', err);
      });
  }, []);

  const handleUpdateTemplate = (updated: DocumentTemplateMeta) => {
    setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleAddNewTemplate = (newTemplate: DocumentTemplateMeta, fileBuffer: ArrayBuffer) => {
    setTemplates((prev) => [newTemplate, ...prev]);
    setTemplateFiles((prev) => ({
      ...prev,
      [newTemplate.id]: fileBuffer,
    }));
  };

  const handleNavigateToGenerator = (docType: string, weekNum?: number) => {
    setGeneratorParams({ docType, weekNum });
    setActiveTab('generator');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" dir="rtl">
      {/* Top Bar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenQuickGenerate={() => setActiveTab('generator')}
        hasApiKey={hasApiKey}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {activeTab === 'templates' && (
          <TemplateManager
            templates={templates}
            onUpdateTemplate={handleUpdateTemplate}
            onAddNewTemplate={handleAddNewTemplate}
            templateFiles={templateFiles}
          />
        )}

        {activeTab === 'curriculum' && (
          <CurriculumModule
            curriculum={curriculum}
            onUpdateCurriculum={setCurriculum}
            onOpenAiImport={() => setAiModal({ isOpen: true, documentType: 'curriculum' })}
          />
        )}

        {activeTab === 'timetable' && (
          <TimetableModule
            timetable={timetable}
            onUpdateTimetable={setTimetable}
            onOpenAiImport={() => setAiModal({ isOpen: true, documentType: 'timetable' })}
          />
        )}

        {activeTab === 'planning' && (
          <PlanningTracker
            curriculum={curriculum}
            timetable={timetable}
            onUpdateCurriculum={setCurriculum}
            onNavigateToGenerator={handleNavigateToGenerator}
          />
        )}

        {activeTab === 'generator' && (
          <DocumentCenter
            curriculum={curriculum}
            timetable={timetable}
            templates={templates}
            templateFiles={templateFiles}
            initialDocType={generatorParams.docType}
            initialWeekNum={generatorParams.weekNum}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 no-print">
        <span>منظومة إدارة وتعبئة النماذج الإدارية والتخطيط البيداغوجي لقطاع التكوين والتعليم المهنيين © 2026</span>
      </footer>

      {/* Reusable AI Document Upload & Extraction Modal */}
      <AiUploadModal
        isOpen={aiModal.isOpen}
        onClose={() => setAiModal({ ...aiModal, isOpen: false })}
        documentType={aiModal.documentType}
        onCurriculumExtracted={(newCurriculum) => setCurriculum(newCurriculum)}
        onTimetableExtracted={(newTimetable) => setTimetable(newTimetable)}
      />
    </div>
  );
}
