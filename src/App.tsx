import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Navbar, NavSection } from "./components/Navbar.js";
import { SidebarDrawer } from "./components/SidebarDrawer.js";
import { Dashboard } from "./components/Dashboard.js";
import { ResourceBrowser } from "./components/ResourceBrowser.js";
import { UploadForm } from "./components/UploadForm.js";
import { AiStudyHelper } from "./components/AiStudyHelper.js";
import { BackendDocs } from "./components/BackendDocs.js";
import { AdminDashboard } from "./components/AdminDashboard.js";
import { StartupLoginView } from "./components/StartupLoginView.js";
import { UploadModal } from "./components/UploadModal.js";
import { PreviewModal } from "./components/PreviewModal.js";
import { SavedResourcesView } from "./components/SavedResourcesView.js";
import { StudyPlannerBar } from "./components/StudyPlannerBar.js";
import { ConfettiBurst } from "./components/ConfettiBurst.js";
import { PanicMeterModal } from "./components/PanicMeterModal.js";
import { FocusTimerWidget } from "./components/FocusTimerWidget.js";
import { StudentQuotesTicker } from "./components/StudentQuotesTicker.js";
import { CommandPalette } from "./components/CommandPalette.js";
import { CgpaCalculatorModal } from "./components/CgpaCalculatorModal.js";
import { ToastProvider, useToast } from "./components/ToastContext.js";
import {
  ResourceDoc,
  UserDoc,
  ServerStatus,
  BookmarkFolder,
  ExamCountdownItem,
  ThemeMode,
} from "./types.js";
import {
  getResources,
  getUsers,
  getServerStatus,
  upvoteResource,
} from "./services/api.js";
import {
  GraduationCap,
  Linkedin,
  Mail,
  ExternalLink,
  Search,
  Bookmark,
  LayoutDashboard,
  Sparkles,
  Upload,
  Command,
} from "lucide-react";

const DEFAULT_FOLDERS: BookmarkFolder[] = [
  { id: "folder-revise", name: "Must Revise", resourceIds: [], createdAt: new Date().toISOString() },
  { id: "folder-tomorrow", name: "Tomorrow's Exam", resourceIds: [], createdAt: new Date().toISOString() },
];

function AppContent() {
  const { showToast } = useToast();
  const [activeSection, setActiveSection] = useState<NavSection>("browse");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [resources, setResources] = useState<ResourceDoc[]>([]);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 3-Mode Theme State: Light / Dark / Late-Night Exam Mode
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("academia_theme_mode") as ThemeMode | null;
    if (saved === "light" || saved === "dark" || saved === "exam") return saved;
    return "dark";
  });

  useEffect(() => {
    localStorage.setItem("academia_theme_mode", themeMode);
  }, [themeMode]);

  const handleCycleTheme = () => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : prev === "dark" ? "exam" : "light";
      const label =
        next === "dark"
          ? "Dark Mode enabled"
          : next === "exam"
            ? "Late-Night Exam Mode (warm eye-care)"
            : "Light Mode enabled";
      showToast(label, "info");
      return next;
    });
  };

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Phase 3: Toggleable Fun Mode, Confetti & Panic Meter
  const [funMode, setFunMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("academia_fun_mode_v1");
    return saved === null ? true : saved === "true";
  });
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [isPanicOpen, setIsPanicOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isCgpaOpen, setIsCgpaOpen] = useState(false);

  // Revision Progress Tracker
  const [revisedIds, setRevisedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("academia_revised_ids_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("academia_revised_ids_v1", JSON.stringify(revisedIds));
  }, [revisedIds]);

  const handleToggleRevised = (id: string) => {
    setRevisedIds((prev) => {
      const exists = prev.includes(id);
      if (!exists && funMode) {
        setConfettiTrigger((c) => c + 1);
      }
      showToast(exists ? "Removed Revised mark" : "Marked as Revised!", exists ? "info" : "success");
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const handleToggleFunMode = () => {
    setFunMode((prev) => {
      const next = !prev;
      localStorage.setItem("academia_fun_mode_v1", String(next));
      showToast(next ? "Fun Mode enabled!" : "Focus Mode (playful widgets hidden)", "info");
      return next;
    });
  };

  // Global keyboard shortcuts: '/' focuses search, 'Esc' closes active modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((v) => !v);
        return;
      }
      if (e.key === "/" && !isInputFocused) {
        e.preventDefault();
        setActiveSection("browse");
        setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (e.key === "Escape") {
        setIsSidebarOpen(false);
        setIsModalOpen(false);
        setIsRoleModalOpen(false);
        setPreviewResource(null);
        setIsPanicOpen(false);
        setIsCommandOpen(false);
        setIsCgpaOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Phase 2: Bookmark Folders State
  const [bookmarkFolders, setBookmarkFolders] = useState<BookmarkFolder[]>(() => {
    try {
      const saved = localStorage.getItem("academia_bookmark_folders_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore parse errors
    }
    return DEFAULT_FOLDERS;
  });

  useEffect(() => {
    localStorage.setItem("academia_bookmark_folders_v2", JSON.stringify(bookmarkFolders));
  }, [bookmarkFolders]);

  // Phase 2: Recently Viewed & Exam Countdowns
  const [recentlyViewed, setRecentlyViewed] = useState<ResourceDoc[]>(() => {
    try {
      const saved = localStorage.getItem("academia_recently_viewed_v2");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [countdowns, setCountdowns] = useState<ExamCountdownItem[]>(() => {
    try {
      const saved = localStorage.getItem("academia_exam_countdowns_v2");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("academia_exam_countdowns_v2", JSON.stringify(countdowns));
  }, [countdowns]);

  // Phase 2: Quick-Preview Modal Resource
  const [previewResource, setPreviewResource] = useState<ResourceDoc | null>(null);

  // Role-Based Access Control State
  const [userRole, setUserRole] = useState<"student" | "admin" | null>(() => {
    const savedRole = sessionStorage.getItem("academia_user_role");
    const savedAdminKey = sessionStorage.getItem("academia_admin_key");
    if (savedRole === "admin" && savedAdminKey) {
      return "admin";
    }
    if (savedRole === "student") {
      return "student";
    }
    return null;
  });

  const [adminKey, setAdminKey] = useState<string>(() => {
    return sessionStorage.getItem("academia_admin_key") || "";
  });

  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [roleModalInitialView, setRoleModalInitialView] = useState<
    "select" | "admin-login"
  >("select");

  // Filters State
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [category, setCategory] = useState("");
  const [examType, setExamType] = useState("");
  const [year, setYear] = useState("");
  const [courseType, setCourseType] = useState("");
  const [sort, setSort] = useState("latest");

  // Context for AI Assistant
  const [aiContextResource, setAiContextResource] =
    useState<ResourceDoc | null>(null);

  const savedCount = useMemo(() => {
    const unique = new Set<string>();
    bookmarkFolders.forEach((f) => f.resourceIds.forEach((id) => unique.add(id)));
    return unique.size;
  }, [bookmarkFolders]);

  const handleToggleBookmark = (folderId: string, resourceId: string) => {
    setBookmarkFolders((prev) =>
      prev.map((folder) => {
        if (folder.id !== folderId) return folder;
        const exists = folder.resourceIds.includes(resourceId);
        if (!exists && funMode) {
          setConfettiTrigger((c) => c + 1);
        }
        showToast(
          exists ? `Removed from "${folder.name}"` : `Saved to "${folder.name}"`,
          exists ? "info" : "success"
        );
        return {
          ...folder,
          resourceIds: exists
            ? folder.resourceIds.filter((id) => id !== resourceId)
            : [resourceId, ...folder.resourceIds],
        };
      })
    );
  };

  const handleCreateFolder = (name: string) => {
    const newFolder: BookmarkFolder = {
      id: `folder-${Date.now()}`,
      name,
      resourceIds: [],
      createdAt: new Date().toISOString(),
    };
    setBookmarkFolders((prev) => [...prev, newFolder]);
    showToast(`Created study list "${name}"`, "success");
  };

  const handleDeleteFolder = (folderId: string) => {
    setBookmarkFolders((prev) => prev.filter((f) => f.id !== folderId));
    showToast("Study list deleted", "info");
  };

  const handleOpenPreview = (resource: ResourceDoc) => {
    setPreviewResource(resource);
    setRecentlyViewed((prev) => {
      const updated = [resource, ...prev.filter((r) => r._id !== resource._id)].slice(0, 6);
      localStorage.setItem("academia_recently_viewed_v2", JSON.stringify(updated));
      return updated;
    });
  };

  const handleAddCountdown = (item: Omit<ExamCountdownItem, "id">) => {
    setCountdowns((prev) => [...prev, { ...item, id: `cd-${Date.now()}` }]);
    showToast(`Added exam reminder for ${item.subject}`, "success");
  };

  const handleRemoveCountdown = (id: string) => {
    setCountdowns((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSelectStudent = (prefs?: { name?: string; branch?: string; semester?: string }) => {
    setUserRole("student");
    setAdminKey("");
    sessionStorage.setItem("academia_user_role", "student");
    sessionStorage.removeItem("academia_admin_key");
    if (prefs?.branch !== undefined) setBranch(prefs.branch);
    if (prefs?.semester !== undefined) setSemester(prefs.semester);
    setIsRoleModalOpen(false);
    setActiveSection("browse");
    showToast(prefs?.name ? `Welcome, ${prefs.name}!` : "Welcome to AcademiaPYQ!", "success");
  };

  const handleAdminAuthenticated = (verifiedKey: string) => {
    setUserRole("admin");
    setAdminKey(verifiedKey);
    sessionStorage.setItem("academia_user_role", "admin");
    sessionStorage.setItem("academia_admin_key", verifiedKey);
    setIsRoleModalOpen(false);
    setActiveSection("admin");
    showToast("Admin session unlocked", "success");
  };

  const handleOpenRoleSwitcher = () => {
    setRoleModalInitialView("select");
    setIsRoleModalOpen(true);
  };

  const handleOpenAdminLogin = () => {
    setRoleModalInitialView("admin-login");
    setIsRoleModalOpen(true);
  };

  const handleLogout = () => {
    setUserRole(null);
    setAdminKey("");
    sessionStorage.removeItem("academia_user_role");
    sessionStorage.removeItem("academia_admin_key");
    localStorage.removeItem("academia_admin_key");
    setActiveSection("browse");
    setIsSidebarOpen(false);
    showToast("Signed out", "info");
  };

  const fetchStatus = async () => {
    try {
      const data = await getServerStatus();
      setStatus(data);
    } catch (e) {
      console.warn("Status endpoint error:", e);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (e) {
      console.warn("Users endpoint error:", e);
    }
  };

  const fetchResourcesData = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await getResources({
        branch,
        semester,
        subjectCode,
        category,
        examType,
        sort,
        search,
        year,
        courseType,
      });
      setResources(data);
    } catch (err: any) {
      console.error("Error fetching resources:", err);
      setFetchError(
        err?.message || "Could not connect to the server. It may be waking up from a cold start."
      );
    } finally {
      setLoading(false);
    }
  }, [branch, semester, subjectCode, category, examType, sort, search, year, courseType]);

  useEffect(() => {
    fetchStatus();
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchResourcesData();
  }, [fetchResourcesData]);

  const handleUpvote = async (id: string) => {
    try {
      const updated = await upvoteResource(id);
      setResources((prev) =>
        prev.map((item) => (item._id === id ? updated : item)),
      );
      if (previewResource?._id === id) {
        setPreviewResource(updated);
      }
    } catch (err) {
      console.error("Error upvoting resource:", err);
      throw err;
    }
  };

  const handleResourceUpdated = (updated: ResourceDoc) => {
    setResources((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    if (previewResource?._id === updated._id) {
      setPreviewResource(updated);
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setBranch("");
    setSemester("");
    setSubjectCode("");
    setCategory("");
    setExamType("");
    setYear("");
    setCourseType("");
    setSort("latest");
    showToast("Filters cleared", "info");
  };

  const handleDashboardNavigate = (
    section: "browse" | "upload" | "ai-helper",
    filterParams?: { branch?: string; semester?: string; category?: string },
  ) => {
    if (filterParams?.branch !== undefined) {
      setBranch(filterParams.branch);
    }
    if (filterParams?.semester) {
      setSemester(filterParams.semester);
    }
    if (filterParams?.category) {
      setCategory(filterParams.category);
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAskAi = (resource: ResourceDoc) => {
    setAiContextResource(resource);
    setActiveSection("ai-helper");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (userRole === null || isRoleModalOpen) {
    return (
      <StartupLoginView
        totalResources={resources.length}
        canDismiss={userRole !== null}
        onClose={userRole !== null ? () => setIsRoleModalOpen(false) : undefined}
        initialTab={roleModalInitialView === "admin-login" ? "admin" : "student"}
        onEnterAsStudent={handleSelectStudent}
        onAdminAuthenticated={handleAdminAuthenticated}
        themeMode={themeMode}
        onCycleTheme={handleCycleTheme}
      />
    );
  }

  return (
    <div className={themeMode === "dark" ? "dark" : themeMode === "exam" ? "theme-exam" : ""}>
      <div className="min-h-screen bg-gradient-to-br from-[#f5f8ff] via-[#faf8ff] to-[#fffaf5] dark:from-[#09090b] dark:via-[#0b0b0f] dark:to-[#09090b] text-slate-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200 transition-colors">
        <SidebarDrawer
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          userRole={userRole}
          onLogout={handleLogout}
          onOpenAdminLogin={handleOpenAdminLogin}
          branch={branch}
          setBranch={setBranch}
          semester={semester}
          setSemester={setSemester}
          category={category}
          setCategory={setCategory}
          status={status}
          totalResourcesCount={resources.length}
          savedCount={savedCount}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          funMode={funMode}
          onToggleFunMode={handleToggleFunMode}
          onOpenPanicMeter={() => setIsPanicOpen(true)}
          onSpinPaper={() => {
            if (resources.length > 0) {
              const randomItem = resources[Math.floor(Math.random() * resources.length)];
              handleOpenPreview(randomItem);
            }
          }}
        />

        <Navbar
          onOpenSidebar={() => setIsSidebarOpen(true)}
          search={search}
          setSearch={setSearch}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          branch={branch}
          userRole={userRole}
          onOpenRoleSwitcher={handleOpenRoleSwitcher}
          onOpenUploadModal={() => setIsModalOpen(true)}
          savedCount={savedCount}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          searchInputRef={searchInputRef}
          funMode={funMode}
          onToggleFunMode={handleToggleFunMode}
          onOpenPanicMeter={() => setIsPanicOpen(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
          {/* Sleek Workspace Tab Strip & Command Palette Trigger */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/80 dark:bg-slate-900/90 backdrop-blur-md border border-white/90 dark:border-slate-800 shadow-xs overflow-x-auto max-w-full">
              {[
                { id: "browse" as NavSection, label: "Library", icon: Search },
                { id: "saved" as NavSection, label: "Saved", icon: Bookmark },
                { id: "dashboard" as NavSection, label: "Overview", icon: LayoutDashboard },
                { id: "ai-helper" as NavSection, label: "AI Helper", icon: Sparkles },
                { id: "upload" as NavSection, label: "Upload", icon: Upload },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveSection(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                      active
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsCgpaOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-zinc-900/90 backdrop-blur-md border border-white/90 dark:border-zinc-800 shadow-xs text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:border-emerald-500/40 transition"
                title="Estimate your Semester GPA"
              >
                <span>SGPA Calc</span>
              </button>
              <button
              onClick={() => setIsCommandOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/90 backdrop-blur-md border border-white/90 dark:border-slate-800 shadow-xs text-xs font-semibold text-slate-500 hover:text-indigo-700 transition"
              title="Open Quick Command Palette (Ctrl+K)"
            >
              <Command className="w-3.5 h-3.5 text-indigo-500" />
              <span>Quick Jump</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">
                Ctrl+K
              </kbd>
            </button>
            </div>
          </div>
          {activeSection === "dashboard" && (
            <Dashboard
              resources={resources}
              users={users}
              onNavigate={handleDashboardNavigate}
              onUpvote={handleUpvote}
              onAskAi={handleAskAi}
            />
          )}

          {activeSection === "browse" && (
            <>
              <StudyPlannerBar
                recentlyViewed={recentlyViewed}
                countdowns={countdowns}
                onAddCountdown={handleAddCountdown}
                onRemoveCountdown={handleRemoveCountdown}
                onPreview={handleOpenPreview}
              />
              <ResourceBrowser
                resources={resources}
                loading={loading}
                error={fetchError}
                onRetry={fetchResourcesData}
                search={search}
                setSearch={setSearch}
                branch={branch}
                setBranch={setBranch}
                semester={semester}
                setSemester={setSemester}
                subjectCode={subjectCode}
                setSubjectCode={setSubjectCode}
                category={category}
                setCategory={setCategory}
                examType={examType}
                setExamType={setExamType}
                year={year}
                setYear={setYear}
                courseType={courseType}
                setCourseType={setCourseType}
                sort={sort}
                setSort={setSort}
                onReset={handleResetFilters}
                onUpvote={handleUpvote}
                onAskAi={handleAskAi}
                onOpenUpload={() => setActiveSection("upload")}
                onPreview={handleOpenPreview}
                folders={bookmarkFolders}
                onToggleBookmark={handleToggleBookmark}
                funMode={funMode}
                revisedIds={revisedIds}
                onToggleRevised={handleToggleRevised}
              />
            </>
          )}

          {activeSection === "saved" && (
            <SavedResourcesView
              folders={bookmarkFolders}
              resources={resources}
              onCreateFolder={handleCreateFolder}
              onDeleteFolder={handleDeleteFolder}
              onToggleBookmark={handleToggleBookmark}
              onUpvote={handleUpvote}
              onAskAi={handleAskAi}
              onPreview={handleOpenPreview}
              onBrowseAll={() => setActiveSection("browse")}
              revisedIds={revisedIds}
              onToggleRevised={handleToggleRevised}
            />
          )}

          {activeSection === "upload" && (
            <div className="space-y-6">
              <UploadForm
                users={users}
                onSuccess={() => {
                  fetchResourcesData();
                  setActiveSection("browse");
                  showToast("Resource uploaded successfully!", "success");
                }}
                onCancel={() => setActiveSection("browse")}
              />
            </div>
          )}

          {activeSection === "ai-helper" && (
            <AiStudyHelper
              initialResource={aiContextResource}
              onClearContext={() => setAiContextResource(null)}
              onUpvote={handleUpvote}
            />
          )}

          {activeSection === "docs" && <BackendDocs status={status} />}

          {activeSection === "admin" && (
            <AdminDashboard
              adminKey={adminKey}
              onResourceDeleted={() => {
                fetchResourcesData();
                fetchStatus();
              }}
              onNavigateToUpload={() => setActiveSection("upload")}
              onPromptAdminKey={handleOpenAdminLogin}
              onReturnToStudent={() => {
                setUserRole("student");
                setActiveSection("browse");
              }}
            />
          )}
        </main>

        <PreviewModal
          resource={previewResource}
          onClose={() => setPreviewResource(null)}
          onUpvote={handleUpvote}
          onAskAi={handleAskAi}
          onResourceUpdated={handleResourceUpdated}
          folders={bookmarkFolders}
          onToggleBookmark={handleToggleBookmark}
        />

        {funMode && <ConfettiBurst trigger={confettiTrigger} />}
        {funMode && (
          <PanicMeterModal isOpen={isPanicOpen} onClose={() => setIsPanicOpen(false)} />
        )}
        {funMode && (
          <FocusTimerWidget onSessionComplete={() => setConfettiTrigger((c) => c + 1)} />
        )}

        <CommandPalette
          isOpen={isCommandOpen}
          onClose={() => setIsCommandOpen(false)}
          resources={resources}
          onPreview={handleOpenPreview}
          onNavigate={setActiveSection}
          onCycleTheme={handleCycleTheme}
          onOpenPanicMeter={() => setIsPanicOpen(true)}
          onSpinPaper={() => {
            if (resources.length > 0) {
              handleOpenPreview(resources[Math.floor(Math.random() * resources.length)]);
            }
          }}
        />

        <CgpaCalculatorModal isOpen={isCgpaOpen} onClose={() => setIsCgpaOpen(false)} />

        <UploadModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            fetchResourcesData();
            showToast("Resource uploaded successfully!", "success");
          }}
          users={users}
        />

        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-8 mt-12 text-slate-500 dark:text-slate-400 text-xs transition-colors">
          {funMode && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
              <StudentQuotesTicker />
            </div>
          )}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-sm shadow-indigo-200 dark:shadow-none">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-100 text-sm tracking-tight">
                  AcademiaPYQ
                </span>
                <p className="text-[11px] text-slate-400">
                  Academic Resource & Previous Year Question Repository for
                  College Students
                </p>
              </div>
            </div>

            <div
              id="creator-attribution"
              className="flex flex-col sm:flex-row items-center sm:items-center gap-3.5 text-slate-700 dark:text-slate-300 text-xs text-center sm:text-left"
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="text-slate-400 font-medium">Created by</span>
                <span className="font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700">
                  Anurag Dewangan
                </span>
                <span className="text-slate-300 mx-1 hidden sm:inline">•</span>
                <span className="text-slate-400 font-medium">Team:</span>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium border border-indigo-100 text-[11px]">
                    Sudeeshna
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium border border-indigo-100 text-[11px]">
                    Abhinav Kanwar
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium border border-indigo-100 text-[11px]">
                    Dimple Stylee
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium border border-indigo-100 text-[11px]">
                    Pavani Yadav
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  id="author-linkedin-link"
                  href="https://www.linkedin.com/in/anurag-dewangan-builds"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition border border-blue-200 text-xs shadow-2xs"
                  title="Connect with Anurag Dewangan on LinkedIn"
                >
                  <Linkedin className="w-3.5 h-3.5 fill-current" />
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>

                <a
                  id="author-email-link"
                  href="mailto:anuragdewangan06@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium transition border border-slate-200 text-xs"
                  title="Contact Anurag Dewangan via Email"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>Contact</span>
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
