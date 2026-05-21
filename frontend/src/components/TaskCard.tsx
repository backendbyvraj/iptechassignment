import React from "react";
import { Task, Priority } from "../types/api";
import dayjs from "dayjs";

interface TaskCardProps {
  task: Task;
  onClick?: (task: Task) => void;
}

const priorityStyles: Record<Priority, string> = {
  low: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  medium: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  high: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
};

const TaskCard = ({ task, onClick }: TaskCardProps) => {
  const handleClick = () => {
    onClick?.(task);
  };

  return (
    <div
      className="bg-slate-900/90 hover:bg-slate-850/90 p-4.5 rounded-xl border border-slate-800/80 cursor-pointer hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-200 hover:-translate-y-0.5"
      onClick={handleClick}
    >
      <h4 className="text-sm font-bold text-white mb-1.5 tracking-tight group-hover:text-indigo-400 leading-snug">
        {task.title}
      </h4>
      {task.description && (
        <p className="text-slate-400 text-xs mb-3 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span
          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${priorityStyles[task.priority]}`}
        >
          {task.priority}
        </span>
        {task.assignee && (
          <span className="inline-flex items-center gap-1 bg-slate-950/60 border border-slate-800/60 px-2 py-0.5 rounded-lg text-slate-300 text-[10px] font-medium">
            <svg
              className="w-3 h-3 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              ></path>
            </svg>
            {task.assignee.name}
          </span>
        )}
      </div>
      {task.dueDate && (
        <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-2.5 pt-2.5 border-t border-slate-800/40">
          <svg className="w-3 h-3 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 00-2 2z"></path>
          </svg>
          <span>Due: {dayjs(task.dueDate).format("MMM DD, YYYY")}</span>
        </div>
      )}
    </div>
  );
};

export default TaskCard;
