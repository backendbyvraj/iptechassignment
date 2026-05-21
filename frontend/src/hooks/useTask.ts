import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../utils/apiClient";
import { PaginatedResponse, Task, TaskStatus, Priority, ApiResponse } from "../types/api";

interface TaskQueryFilters {
  projectId?: string;
  status?: TaskStatus;
  priority?: Priority;
  page?: number;
  limit?: number;
}

interface CreateTaskPayload {
  projectId: string;
  title: string;
  description?: string;
  priority?: Priority;
  assignedTo?: string | null;
  dueDate?: string | null;
}

interface UpdateTaskPayload {
  id: string;
  projectId?: string;
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignedTo?: string | null;
  dueDate?: string | null;
}

export const useTasks = (filters: TaskQueryFilters) => {
  return useQuery<PaginatedResponse<Task>, Error>({
    queryKey: ["tasks", filters],
    queryFn: async () => {
      const response = await apiClient.get<PaginatedResponse<Task>>("/tasks", {
        params: filters,
      });
      return response.data;
    },
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  return useMutation<Task, Error, CreateTaskPayload>({
    mutationFn: async (newTask) => {
      const response = await apiClient.post<ApiResponse<Task>>("/tasks", newTask);
      return response.data.data!;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId: data.projectId }] });
      queryClient.invalidateQueries({ queryKey: ["project", data.projectId] });
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  return useMutation<
    Task,
    Error,
    UpdateTaskPayload,
    { previousTasks?: PaginatedResponse<Task>; previousProject?: any }
  >({
    mutationFn: async ({ id, ...updateData }) => {
      const response = await apiClient.patch<ApiResponse<Task>>(`/tasks/${id}`, updateData);
      return response.data.data!;
    },
    onMutate: async (updatedTask) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", { projectId: updatedTask.projectId }] });
      await queryClient.cancelQueries({ queryKey: ["project", updatedTask.projectId] });

      const previousTasks = queryClient.getQueryData<PaginatedResponse<Task>>([
        "tasks",
        { projectId: updatedTask.projectId },
      ]);
      const previousProject = queryClient.getQueryData<any>([
        "project",
        updatedTask.projectId,
      ]);

      queryClient.setQueryData<PaginatedResponse<Task>>(
        ["tasks", { projectId: updatedTask.projectId }],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((task) =>
              task.id === updatedTask.id ? { ...task, ...updatedTask } : task
            ),
          };
        }
      );

      queryClient.setQueryData<any>(["project", updatedTask.projectId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          tasks: old.tasks.map((task: Task) =>
            task.id === updatedTask.id ? { ...task, ...updatedTask } : task
          ),
        };
      });

      return { previousTasks, previousProject };
    },
    onError: (err, updatedTask, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(
          ["tasks", { projectId: updatedTask.projectId }],
          context.previousTasks
        );
      }
      if (context?.previousProject) {
        queryClient.setQueryData(
          ["project", updatedTask.projectId],
          context.previousProject
        );
      }
    },
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId: variables.projectId }] });
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] });
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { taskId: string; projectId: string }>({
    mutationFn: async ({ taskId }) => {
      await apiClient.delete(`/tasks/${taskId}`);
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", { projectId: variables.projectId }] });
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] });
    },
  });
};
