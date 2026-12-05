import React from 'react';
import {
  FileText,
  Calendar,
  BookOpen,
  CheckCircle2,
  Printer,
  Sparkles,
  Settings,
  FolderOpen,
} from 'lucide-react';

export type ActiveTab = 'templates' | 'curriculum' | 'timetable' | 'planning' | 'generator';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenQuickGenerate: () => void;
  hasApiKey: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenQuickGenerate,
  hasApiKey,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-8">
          {/* Zone 1: Single text element wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900 tracking-tight whitespace-nowrap block">
                منظومة النماذج والتخطيط البيداغوجي
              </span>
              <span className="text-xs text-slate-500 whitespace-nowrap block">
                Gestion des Documents & Planification · Formation Pro
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2 text-sm font-medium">
            <button
              onClick={() => setActiveTab('templates')}
              className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'templates'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>إدارة النماذج والوثائق</span>
            </button>

            <button
              onClick={() => setActiveTab('curriculum')}
              className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'curriculum'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>البرنامج البيداغوجي</span>
            </button>

            <button
              onClick={() => setActiveTab('timetable')}
              className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'timetable'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>استعمال الزمن</span>
            </button>

            <button
              onClick={() => setActiveTab('planning')}
              className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'planning'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>التخطيط ومتابعة الإنجاز</span>
            </button>

            <button
              onClick={() => setActiveTab('generator')}
              className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                activeTab === 'generator'
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>مركز إنشاء الوثائق</span>
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenQuickGenerate}
              className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors shadow-xs flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>توليد وتصدير الوثائق</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex lg:hidden overflow-x-auto py-2 gap-1 border-t border-slate-100 no-scrollbar">
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'templates' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-700 bg-slate-100'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>النماذج</span>
          </button>
          <button
            onClick={() => setActiveTab('curriculum')}
            className={`px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'curriculum' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-700 bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>البرنامج</span>
          </button>
          <button
            onClick={() => setActiveTab('timetable')}
            className={`px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'timetable' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-700 bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>التوقيت</span>
          </button>
          <button
            onClick={() => setActiveTab('planning')}
            className={`px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'planning' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-700 bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>التخطيط</span>
          </button>
          <button
            onClick={() => setActiveTab('generator')}
            className={`px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'generator' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-700 bg-slate-100'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>إنشاء الوثائق</span>
          </button>
        </div>
      </div>
    </header>
  );
};
