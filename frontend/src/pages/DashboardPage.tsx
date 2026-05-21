import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useProjects, useCreateProject } from "../hooks/useProject";
import { useUserExports } from "../hooks/useExport";
import ProjectCard from "../components/ProjectCard";
import Button from "../components/Button";
import Input from "../components/Input";
import Modal from "../components/Modal";
import Textarea from "../components/Textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import dayjs from "dayjs";

const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  description: z.string().optional(),
});

type CreateProjectFormInputs = z.infer<typeof createProjectSchema>;

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: projectsData, isLoading: isLoadingProjects } = useProjects({
    page: currentPage,
    limit: 10,
  });

  const { data: exportsData, isLoading: isLoadingExports } = useUserExports();

  const { mutate: createProject, isPending: isCreatingProject } = useCreateProject();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateProjectFormInputs>({
    resolver: zodResolver(createProjectSchema),
  });

  const onSubmit = (data: CreateProjectFormInputs) => {
    createProject(data, {
      onSuccess: () => {
        toast.success("Project created successfully!");
        setIsModalOpen(false);
        reset();
      },
    });
  };

  const handleLogout = () => {
    logout();
  };

  const totalPages = projectsData?.pagination?.totalPages || 1;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 relative overflow-hidden">
      {/* Premium Floating Glow Blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-pulse pointer-events-none"></div>

      {/* Premium Navigation Header */}
      <header className="bg-slate-900/60 border border-slate-800/80 backdrop-blur-md sticky top-0 z-50 rounded-2xl px-8 py-4 flex justify-between items-center mb-10 shadow-xl shadow-black/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-indigo-500/30">
            {user?.name ? user.name[0].toUpperCase() : "U"}
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Workspace</p>
            <h1 className="text-base font-bold text-white mt-1">Welcome, {user?.name}!</h1>
          </div>
        </div>
        <Button 
          onClick={handleLogout} 
          variant="outline"
          className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-rose-950/30 hover:text-rose-400 hover:border-rose-900/50 transition-all duration-200 flex items-center gap-1.5 px-4"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
          </svg>
          Logout
        </Button>
      </header>

      {/* Projects Title & Action Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            Your Projects <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping"></span>
          </h2>
          <p className="text-slate-400 text-xs mt-0.5 font-medium">Manage and collaborate on your active projects</p>
        </div>
        <Button 
          onClick={() => setIsModalOpen(true)}
          className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl shadow-lg shadow-indigo-500/20 px-5 py-2.5 font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
          </svg>
          New Project
        </Button>
      </div>

      {isLoadingProjects ? (
        <div className="text-slate-400 text-sm font-medium animate-pulse py-12 flex justify-center items-center gap-2">
          <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></span>
          Loading projects...
        </div>
      ) : projectsData?.data && projectsData.data.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projectsData.data.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>

          {/* Premium Pagination controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center mt-10 space-x-2">
              <Button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                variant="outline"
                className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                Previous
              </Button>
              {[...Array(totalPages)].map((_, index) => (
                <Button
                  key={index + 1}
                  onClick={() => setCurrentPage(index + 1)}
                  className={`h-9 w-9 rounded-xl text-xs font-bold transition-all duration-200 ${
                    currentPage === index + 1
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25 border-none"
                      : "border border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  {index + 1}
                </Button>
              ))}
              <Button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                variant="outline"
                className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 backdrop-blur-md rounded-2xl p-12 text-center shadow-xl">
          <span className="text-4xl block mb-4">📂</span>
          <h3 className="text-lg font-bold text-white">No Projects Found</h3>
          <p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto">Get started by creating your very first project to begin tracking your tasks!</p>
          <Button onClick={() => setIsModalOpen(true)} className="mt-6 rounded-xl font-semibold bg-indigo-950/50 hover:bg-indigo-900/40 border border-indigo-900/50 text-indigo-400 hover:text-indigo-300 px-5 py-2.5 transition-all">
            Create Project
          </Button>
        </div>
      )}

      {/* Export History section */}
      <div className="mt-14 mb-6">
        <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          Export History
        </h2>
        <p className="text-slate-400 text-xs mt-0.5 font-medium">Track and download exported CSV files of projects</p>
      </div>

      {isLoadingExports ? (
        <div className="text-slate-400 text-sm font-medium animate-pulse py-6 flex justify-center items-center gap-2">
          <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></span>
          Loading exports...
        </div>
      ) : exportsData?.data && exportsData.data.length > 0 ? (
        <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl shadow-xl p-6 overflow-hidden">
          <ul className="divide-y divide-slate-800/60">
            {exportsData.data.map((exportRecord) => (
              <li key={exportRecord.id} className="py-4 flex items-center justify-between transition-all duration-200 hover:bg-slate-800/20 -mx-6 px-6">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold ${
                    exportRecord.status === "completed" 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                      : exportRecord.status === "failed" 
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                      : "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                  }`}>
                    {exportRecord.status === "completed" ? "✓" : exportRecord.status === "failed" ? "✗" : "⟳"}
                  </div>
                  <div>
                    <p className="text-slate-200 font-semibold text-sm">Export ID: {exportRecord.id}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold uppercase text-[9px] tracking-wide ${
                        exportRecord.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : exportRecord.status === "failed"
                          ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                      }`}>
                        {exportRecord.status}
                      </span>
                      {exportRecord.completedAt && (
                        <span className="text-slate-400">
                          • {dayjs(exportRecord.completedAt).format("MMM DD, YYYY HH:mm")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {
                  exportRecord.status === "completed" && exportRecord.filePath ? (
                    <a
                      href={exportRecord.filePath}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-indigo-950/40 border border-indigo-900/50 text-indigo-400 hover:bg-indigo-900/40 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                      </svg>
                      Download CSV
                    </a>
                  ) : exportRecord.status === "failed" ? (
                    <span className="text-rose-400 text-xs font-bold bg-rose-500/10 border border-rose-500/20 px-3.5 py-1.5 rounded-xl">Failed</span>
                  ) : (
                    <span className="text-slate-400 text-xs font-medium bg-slate-800/40 border border-slate-800 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping"></span>
                      {exportRecord.status}...
                    </span>
                  )
                }
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm font-medium">
          No export history found.
        </div>
      )}

      {/* New Project Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Project"
        footer={
          <div className="flex gap-2 justify-end w-full">
            <Button onClick={() => setIsModalOpen(false)} variant="outline" className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-400 hover:bg-slate-800 hover:text-white px-5">
              Cancel
            </Button>
            <Button onClick={handleSubmit(onSubmit)} className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-indigo-500/20 px-5" isLoading={isCreatingProject}>
              Create Project
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <Input
            label="Project Name"
            id="projectName"
            placeholder="e.g. Acme Marketing Website"
            type="text"
            {...register("name")}
            error={errors.name?.message}
          />
          <Textarea
            label="Description"
            id="projectDescription"
            placeholder="Describe your project, goals, or notes here..."
            {...register("description")}
            error={errors.description?.message}
          />
        </form>
      </Modal>
    </div>
  );
};

export default DashboardPage;
