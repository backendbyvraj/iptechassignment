import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Task, TaskStatus } from "../types/api";
import SortableTaskCard from "./SortableTaskCard";

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

const KanbanColumn = ({ id, title, tasks, onTaskClick }: KanbanColumnProps) => {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div className="flex flex-col flex-shrink-0 w-80 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl shadow-xl overflow-hidden min-h-[500px]">
      <h3 className="text-sm font-bold uppercase tracking-wider p-4 border-b border-slate-800/60 bg-slate-950/40 text-slate-300 flex justify-between items-center">
        <span>{title}</span>
        <span className="bg-slate-900 border border-slate-800 text-slate-400 text-xs px-2 py-0.5 rounded-lg">{tasks.length}</span>
      </h3>
      <div ref={setNodeRef} className="p-4 flex-grow overflow-y-auto space-y-4 max-h-[60vh] custom-scrollbar">
        <SortableContext id={id} items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-12 italic">No tasks in this column.</p>
        )}
      </div>
    </div>
  );
};

export default KanbanColumn;
