import React from "react";
import { Link } from "react-router-dom";
import { Project } from "../types/api";
import dayjs from "dayjs";

interface ProjectCardProps {
  project: Project;
}

const ProjectCard = ({ project }: ProjectCardProps) => {
  const isOwner = project.role === "owner";

  return (
    <Link
      to={`/projects/${project.id}`}
      className="block bg-slate-900/50 border border-slate-800/80 rounded-2xl shadow-xl hover:border-indigo-500/50 hover:shadow-indigo-500/5 transition-all duration-300 transform hover:-translate-y-1 relative overflow-hidden group"
    >
      {/* Decorative top colored bar */}
      <div className={`absolute top-0 left-0 right-0 h-1.5 transition-colors duration-300 ${
        isOwner ? "bg-gradient-to-r from-indigo-500 to-purple-500" : "bg-gradient-to-r from-teal-500 to-emerald-500"
      }`} />

      <div className="p-6 pt-7">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition-colors duration-200 line-clamp-1">
            {project.name}
          </h3>
          <span
            className={`text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-lg ${
              isOwner
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "bg-teal-500/10 text-teal-400 border border-teal-500/20"
            }`}
          >
            {isOwner ? "Owner" : "Member"}
          </span>
        </div>

        {project.description ? (
          <p className="text-slate-400 text-sm mb-5 line-clamp-2 leading-relaxed">
            {project.description}
          </p>
        ) : (
          <p className="text-slate-500 text-sm italic mb-5 leading-relaxed">
            No description provided.
          </p>
        )}

        <div className="flex items-center gap-4 text-xs text-slate-300 mb-5 pt-3 border-t border-slate-800/50">
          <div className="flex items-center gap-1.5 bg-slate-950/40 border border-slate-800/50 px-3 py-1.5 rounded-xl font-medium">
            <svg
              className="w-4 h-4 text-indigo-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M17 20h-2A3 3 0 0112 17V7a3 3 0 013-3h2v16zM5 12H3L1 9l2-3h2V12zM19 12h2l2-3-2-3h-2v6z"
              ></path>
            </svg>
            <span>{project.memberCount} Members</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950/40 border border-slate-800/50 px-3 py-1.5 rounded-xl font-medium">
            <svg
              className="w-4 h-4 text-purple-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
              ></path>
            </svg>
            <span>{project.taskCount} Tasks</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 00-2 2z"></path>
            </svg>
            Created: {dayjs(project.createdAt).format("MMM DD, YYYY")}
          </span>
          
          <span className="text-indigo-400 font-semibold inline-flex items-center gap-0.5 group-hover:translate-x-1 transition-transform duration-200">
            Open →
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;
