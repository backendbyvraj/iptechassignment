import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../utils/apiClient";
import { Project, ProjectDetail, PaginatedResponse, User, ApiResponse } from "../types/api";

interface CreateProjectPayload {
  name: string;
  description?: string;
}

interface AddMemberPayload {
  email: string;
}

interface ProjectQueryFilters {
  page?: number;
  limit?: number;
}

export const useProjects = (filters?: ProjectQueryFilters) => {
  return useQuery<PaginatedResponse<Project>, Error>({
    queryKey: ["projects", filters],
    queryFn: async () => {
      const response = await apiClient.get<PaginatedResponse<Project>>("/projects", {
        params: filters,
      });
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useProject = (projectId: string) => {
  return useQuery<ProjectDetail, Error>({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<ProjectDetail>>(`/projects/${projectId}`);
      return response.data.data!;
    },
    enabled: !!projectId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation<Project, Error, CreateProjectPayload>({
    mutationFn: async (data) => {
      const response = await apiClient.post<ApiResponse<Project>>("/projects", data);
      return response.data.data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};

export const useAddProjectMember = () => {
  const queryClient = useQueryClient();
  return useMutation<{
    userId: string;
    role: "owner" | "member";
    user: User;
  }, Error, { projectId: string; email: string }>({
    mutationFn: async ({ projectId, email }) => {
      const response = await apiClient.post<ApiResponse<{ userId: string; role: "owner" | "member"; user: User }>>(`/projects/${projectId}/members`, { email });
      return response.data.data!;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ["projects"] }); // Invalidate user's project list as well
    },
  });
};

export const useRemoveProjectMember = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { projectId: string; userId: string }>({
    mutationFn: async ({ projectId, userId }) => {
      await apiClient.delete(`/projects/${projectId}/members/${userId}`);
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ["projects"] }); // Invalidate user's project list as well
    },
  });
};
