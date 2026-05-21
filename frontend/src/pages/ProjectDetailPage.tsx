import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  useProject,
  useAddProjectMember,
  useRemoveProjectMember,
} from "../hooks/useProject";
import { useCreateTask, useUpdateTask, useDeleteTask } from "../hooks/useTask";
import { useCreateExport } from "../hooks/useExport";
import { DndContext, DragEndEvent, closestCorners, useSensor, useSensors, MouseSensor } from "@dnd-kit/core";
import { ProjectMemberRole, Task, TaskStatus, Priority, User } from "../types/api";

import KanbanColumn from "../components/KanbanColumn";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import Textarea from "../components/Textarea";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import dayjs from "dayjs";

const addMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
});

const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  assignedTo: z.string().uuid("Invalid assignee ID").nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  assignedTo: z.string().uuid("Invalid assignee ID").nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

type AddMemberFormInputs = z.infer<typeof addMemberSchema>;
type CreateTaskFormInputs = z.input<typeof createTaskSchema>;
type UpdateTaskFormInputs = z.input<typeof updateTaskSchema>;

const ProjectDetailPage = () => {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: project, isLoading: isLoadingProject, error: projectError } = useProject(projectId || "");

  const { mutate: addMember, isPending: isAddingMember } = useAddProjectMember();
  const { mutate: removeMember, isPending: isRemovingMember } = useRemoveProjectMember();
  const { mutate: createTask, isPending: isCreatingTask } = useCreateTask();
  const { mutate: updateTask, isPending: isUpdatingTask } = useUpdateTask();
  const { mutate: deleteTask, isPending: isDeletingTask } = useDeleteTask();
  const { mutate: createExport, isPending: isCreatingExport } = useCreateExport(projectId || "");

  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isEditTaskModalOpen, setIsEditTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterPriority, setFilterPriority] = useState<Priority | "all">("all");
  const [exportRecordId, setExportRecordId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(MouseSensor));

  const isOwner = project?.members.find(m => m.userId === project.ownerId)?.role === "owner";

  const { register: registerMember, handleSubmit: handleSubmitAddMember, reset: resetAddMember, formState: { errors: addMemberErrors } } = useForm<AddMemberFormInputs>({
    resolver: zodResolver(addMemberSchema),
  });

  const { register: registerCreateTask, handleSubmit: handleSubmitCreateTask, reset: resetCreateTask, control: controlCreateTask, formState: { errors: createTaskErrors } } = useForm<CreateTaskFormInputs>({
    resolver: zodResolver(createTaskSchema),
  });

  const { register: registerUpdateTask, handleSubmit: handleSubmitUpdateTask, reset: resetUpdateTask, control: controlUpdateTask, formState: { errors: updateTaskErrors } } = useForm<UpdateTaskFormInputs>({
    resolver: zodResolver(updateTaskSchema),
  });

  const handleAddMember = (data: AddMemberFormInputs) => {
    if (!projectId) return;
    addMember({ projectId, email: data.email }, {
      onSuccess: () => {
        toast.success("Member added successfully!");
        setIsAddMemberModalOpen(false);
        resetAddMember();
      },
    });
  };

  const handleRemoveMember = (memberUserId: string) => {
    if (!projectId) return;
    removeMember({ projectId, userId: memberUserId }, {
      onSuccess: () => {
        toast.success("Member removed successfully!");
      },
    });
  };

  const handleCreateTask = (data: CreateTaskFormInputs) => {
    if (!projectId) return;
    createTask({ projectId, ...data }, {
      onSuccess: () => {
        toast.success("Task created successfully!");
        setIsCreateTaskModalOpen(false);
        resetCreateTask();
      },
    });
  };

  const handleEditTask = (task: Task) => {
    setSelectedTask(task);
    resetUpdateTask({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignedTo: task.assignedTo,
      dueDate: task.dueDate ? dayjs(task.dueDate).format("YYYY-MM-DDTHH:mm") : null,
    });
    setIsEditTaskModalOpen(true);
  };

  const handleUpdateTask = (data: UpdateTaskFormInputs) => {
    if (!selectedTask) return;
    updateTask({
      id: selectedTask.id,
      projectId: projectId,
      ...data,
      dueDate: data.dueDate === "" ? null : data.dueDate, // Handle empty string from input as null
    }, {
      onSuccess: () => {
        toast.success("Task updated successfully!");
        setIsEditTaskModalOpen(false);
        setSelectedTask(null);
      },
    });
  };

  const handleDeleteTask = (taskId: string) => {
    if (!projectId) return;
    deleteTask({ taskId, projectId }, {
      onSuccess: () => {
        toast.success("Task deleted successfully!");
      },
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const taskId = active.id as string;
      const newStatus = over?.id as TaskStatus;

      if (!projectId || !project?.tasks) return;

      const taskToUpdate = project.tasks.find((t) => t.id === taskId);
      if (!taskToUpdate) return;

      if (taskToUpdate.status !== newStatus) {
        updateTask({
          id: taskId,
          status: newStatus,
          projectId: projectId, // Include projectId for invalidation
        }, {
          onSuccess: () => {
            toast.success(`Task status updated to ${newStatus.replace("_", " ")}!`);
          },
          // Optimistic update handled by onMutate in useUpdateTask hook
        });
      }
    }
  };

  const handleExportProject = () => {
    if (!projectId) return;
    createExport(undefined, {
      onSuccess: (data) => {
        setExportRecordId(data.exportId);
        toast.info("Export job initiated. You can check its status in the dashboard.");
      },
    });
  };

  const getFilteredTasks = useMemo(() => {
    if (!project?.tasks) return { todo: [], in_progress: [], done: [] };

    const filtered = filterPriority === "all"
      ? project.tasks
      : project.tasks.filter((task) => task.priority === filterPriority);

    return {
      todo: filtered.filter((task) => task.status === "todo"),
      in_progress: filtered.filter((task) => task.status === "in_progress"),
      done: filtered.filter((task) => task.status === "done"),
    };
  }, [project?.tasks, filterPriority]);

  if (isLoadingProject) return <div>Loading project details...</div>;
  if (projectError) return <div>Error loading project: {projectError.message}</div>;
  if (!project) return <div>Project not found.</div>;

  const memberOptions = project.members.map(member => ({
    value: member.user.id,
    label: member.user.name,
  }));

  const priorityOptions = [
    { value: "all", label: "All Priorities" },
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 relative overflow-hidden">
      {/* Premium Floating Glow Blobs */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-10 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-pulse pointer-events-none"></div>

      {/* Back to Dashboard Link */}
      <div className="mb-6">
        <button 
          onClick={() => navigate("/dashboard")} 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-indigo-400 transition-colors bg-slate-900/40 border border-slate-800/80 px-3 py-1.5 rounded-xl backdrop-blur-sm"
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Glassmorphic Project Info Card */}
      <header className="bg-slate-900/60 border border-slate-800/80 backdrop-blur-md p-6 rounded-2xl mb-8 shadow-xl shadow-black/30">
        <div className="flex justify-between items-start md:items-center gap-4 flex-wrap mb-4">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">{project.name}</h1>
            {project.description ? (
              <p className="text-slate-400 text-sm mt-1.5 max-w-3xl leading-relaxed">{project.description}</p>
            ) : (
              <p className="text-slate-500 text-sm mt-1.5 italic">No description provided.</p>
            )}
          </div>
          <div className="flex gap-2.5">
            <Button 
              onClick={handleExportProject} 
              isLoading={isCreatingExport}
              className="bg-indigo-950/40 border border-indigo-900/50 hover:bg-indigo-900/40 text-indigo-400 rounded-xl px-4 py-2.5 font-semibold text-xs transition-all flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
              </svg>
              {isCreatingExport ? "Exporting..." : "Export CSV"}
            </Button>
            {isOwner && (
              <Button 
                onClick={() => setIsAddMemberModalOpen(true)}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl shadow-md shadow-indigo-500/20 px-4 py-2.5 font-semibold text-xs transition-all flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path>
                </svg>
                Add Member
              </Button>
            )}
          </div>
        </div>

        {/* Project Meta Information */}
        <div className="flex items-center gap-4 text-xs text-slate-400 border-t border-slate-800/60 pt-4 mt-4">
          <span className="flex items-center gap-1">
            Owner: <strong className="text-white ml-0.5">{project.members.find(m => m.role === "owner")?.user.name}</strong>
          </span>
          <span>•</span>
          <span>{project.members.length} Members</span>
          <span>•</span>
          <span>{project.tasks.length} Tasks</span>
        </div>

        {/* Member list section */}
        <div className="mt-4 pt-4 border-t border-slate-800/40">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">Team Members</h3>
          <div className="flex flex-wrap gap-2">
            {project.members.map((member) => (
              <span
                key={member.userId}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-slate-950/60 border border-slate-800/80 text-slate-300 hover:bg-slate-850 hover:text-white transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-indigo-400 to-purple-400"></span>
                {member.user.name} 
                <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase ml-0.5 bg-slate-900 border border-slate-800/60 px-1.5 py-0.5 rounded-md">
                  {member.role}
                </span>
                {isOwner && member.role !== "owner" && (
                  <button
                    onClick={() => handleRemoveMember(member.userId)}
                    className="ml-1 text-slate-500 hover:text-rose-400 text-sm transition-colors font-bold leading-none p-0.5"
                    title="Remove member"
                  >
                    &times;
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Board Controls Panel */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Kanban Board</h2>
          <p className="text-slate-400 text-xs mt-0.5">Drag tasks across columns to track status</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-48">
            <Select
              options={priorityOptions}
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value as Priority | "all")}
              className="py-2.5 bg-slate-900/60 border-slate-800"
            />
          </div>
          <Button 
            onClick={() => setIsCreateTaskModalOpen(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl shadow-lg shadow-indigo-500/20 px-5 py-2.5 font-semibold text-xs transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Add Task
          </Button>
        </div>
      </div>

      <DndContext onDragEnd={handleDragEnd} collisionDetection={closestCorners} sensors={sensors}>
        <div className="flex space-x-6 overflow-x-auto pb-4">
          <KanbanColumn id="todo" title="To Do" tasks={getFilteredTasks.todo} onTaskClick={handleEditTask} />
          <KanbanColumn
            id="in_progress"
            title="In Progress"
            tasks={getFilteredTasks.in_progress}
            onTaskClick={handleEditTask}
          />
          <KanbanColumn id="done" title="Done" tasks={getFilteredTasks.done} onTaskClick={handleEditTask} />
        </div>
      </DndContext>

      {/* Add Member Modal */}
      <Modal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        title="Add Project Member"
        footer={
          <div className="flex gap-2 justify-end w-full">
            <Button onClick={() => setIsAddMemberModalOpen(false)} variant="outline" className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-400 hover:bg-slate-800 hover:text-white px-5">
              Cancel
            </Button>
            <Button onClick={handleSubmitAddMember(handleAddMember)} className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-indigo-500/20 px-5" isLoading={isAddingMember}>
              Add Member
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitAddMember(handleAddMember)} className="space-y-4 py-2">
          <Input
            label="Member Email Address"
            id="memberEmail"
            placeholder="e.g. team@example.com"
            type="email"
            {...registerMember("email")}
            error={addMemberErrors.email?.message}
          />
        </form>
      </Modal>

      {/* Create Task Modal */}
      <Modal
        isOpen={isCreateTaskModalOpen}
        onClose={() => setIsCreateTaskModalOpen(false)}
        title="Create New Task"
        footer={
          <div className="flex gap-2 justify-end w-full">
            <Button onClick={() => setIsCreateTaskModalOpen(false)} variant="outline" className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-400 hover:bg-slate-800 hover:text-white px-5">
              Cancel
            </Button>
            <Button onClick={handleSubmitCreateTask(handleCreateTask)} className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-indigo-500/20 px-5" isLoading={isCreatingTask}>
              Create Task
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitCreateTask(handleCreateTask)} className="space-y-4 py-2">
          <Input
            label="Task Title"
            id="taskTitle"
            placeholder="What needs to be done?"
            type="text"
            {...registerCreateTask("title")}
            error={createTaskErrors.title?.message}
          />
          <Textarea
            label="Description"
            id="taskDescription"
            placeholder="Provide detail on what this task entails..."
            {...registerCreateTask("description")}
            error={createTaskErrors.description?.message}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={controlCreateTask}
              name="priority"
              render={({ field }) => (
                <Select label="Priority" options={priorityOptions.slice(1)} {...field} value={field.value || ""} />
              )}
            />
            <Controller
              control={controlCreateTask}
              name="assignedTo"
              render={({ field }) => (
                <Select label="Assignee" options={[{ value: "", label: "Unassigned" }, ...memberOptions]} {...field} value={field.value || ""} />
              )}
            />
          </div>
          <Controller
            control={controlCreateTask}
            name="dueDate"
            render={({ field }) => (
              <Input
                label="Due Date"
                type="datetime-local"
                {...field}
                value={field.value || ""}
                error={createTaskErrors.dueDate?.message}
              />
            )}
          />
        </form>
      </Modal>

      {/* Edit Task Modal */}
      <Modal
        isOpen={isEditTaskModalOpen}
        onClose={() => setIsEditTaskModalOpen(false)}
        title="Edit Task"
        footer={
          <div className="flex justify-between w-full">
            {isOwner && (
              <Button
                variant="danger"
                onClick={() => {
                  if (window.confirm("Are you sure you want to delete this task?")) {
                    if (selectedTask) handleDeleteTask(selectedTask.id);
                    setIsEditTaskModalOpen(false);
                  }
                }}
                isLoading={isDeletingTask}
                className="rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 px-5"
              >
                Delete Task
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button onClick={() => setIsEditTaskModalOpen(false)} variant="outline" className="rounded-xl border-slate-800 bg-slate-900/40 text-slate-400 hover:bg-slate-800 hover:text-white px-5">
                Cancel
              </Button>
              <Button
                onClick={handleSubmitUpdateTask(handleUpdateTask)}
                isLoading={isUpdatingTask}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-indigo-500/20 px-5"
              >
                Save Changes
              </Button>
            </div>
          </div>
        }
      >
        <form onSubmit={handleSubmitUpdateTask(handleUpdateTask)} className="space-y-4 py-2">
          <Input
            label="Task Title"
            id="editTaskTitle"
            type="text"
            {...registerUpdateTask("title")}
            error={updateTaskErrors.title?.message}
          />
          <Textarea
            label="Description"
            id="editTaskDescription"
            {...registerUpdateTask("description")}
            error={updateTaskErrors.description?.message}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Controller
              control={controlUpdateTask}
              name="status"
              render={({ field }) => (
                <Select
                  label="Status"
                  options={[
                    { value: "todo", label: "To Do" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "done", label: "Done" },
                  ]}
                  {...field}
                  value={field.value || ""}
                />
              )}
            />
            <Controller
              control={controlUpdateTask}
              name="priority"
              render={({ field }) => (
                <Select label="Priority" options={priorityOptions.slice(1)} {...field} value={field.value || ""} />
              )}
            />
            <Controller
              control={controlUpdateTask}
              name="assignedTo"
              render={({ field }) => (
                <Select label="Assignee" options={[{ value: "", label: "Unassigned" }, ...memberOptions]} {...field} value={field.value || ""} />
              )}
            />
          </div>
          <Controller
            control={controlUpdateTask}
            name="dueDate"
            render={({ field }) => (
              <Input
                label="Due Date"
                type="datetime-local"
                {...field}
                value={field.value || ""}
                error={updateTaskErrors.dueDate?.message}
              />
            )}
          />
        </form>
      </Modal>
    </div>
  );
};

export default ProjectDetailPage;
