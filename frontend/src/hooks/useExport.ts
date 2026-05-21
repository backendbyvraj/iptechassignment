import { useMutation, useQuery } from "@tanstack/react-query";
import apiClient from "../utils/apiClient";
import { ExportRecord, PaginatedResponse, ApiResponse } from "../types/api";

interface CreateExportResponse {
  exportId: string;
}

export const useCreateExport = (projectId: string) => {
  return useMutation<CreateExportResponse, Error, void>({
    mutationFn: async () => {
      const response = await apiClient.post<ApiResponse<CreateExportResponse>>(`/projects/${projectId}/export`);
      return response.data.data!;
    },
  });
};

export const useExportStatus = (exportId: string, enabled: boolean) => {
  return useQuery<ExportRecord, Error>({
    queryKey: ["export", exportId],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<ExportRecord>>(`/exports/${exportId}`);
      return response.data.data!;
    },
    enabled: enabled && !!exportId,
    refetchInterval: (query) => {
      const data = query.state.data as ExportRecord | undefined;
      if (data?.status === "pending" || data?.status === "processing") {
        return 3000; // Poll every 3 seconds
      }
      return false;
    },
    staleTime: Infinity,
  });
};

export const useUserExports = () => {
  return useQuery<PaginatedResponse<ExportRecord>, Error>({
    queryKey: ["userExports"],
    queryFn: async () => {
      const response = await apiClient.get<PaginatedResponse<ExportRecord>>("/exports");
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
