import { useMutation } from "@tanstack/react-query";
import apiClient from "../utils/apiClient";
import { AuthResponse, User, RefreshResponse, ApiResponse } from "../types/api";

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

interface LoginPayload extends Pick<User, "email"> {
  password: string;
}

interface RefreshPayload {
  refreshToken: string;
}

export const useRegister = () => {
  return useMutation<User, Error, RegisterPayload>({
    mutationFn: async (data) => {
      const response = await apiClient.post<ApiResponse<User>>("/auth/register", data);
      return response.data.data!;
    },
  });
};

export const useLogin = () => {
  return useMutation<AuthResponse, Error, LoginPayload>({
    mutationFn: async (data) => {
      const response = await apiClient.post<ApiResponse<AuthResponse>>("/auth/login", data);
      return response.data.data!;
    },
  });
};

export const useRefreshToken = () => {
  return useMutation<RefreshResponse, Error, RefreshPayload>({
    mutationFn: async (data) => {
      const response = await apiClient.post<ApiResponse<RefreshResponse>>("/auth/refresh", data);
      return response.data.data!;
    },
  });
};

export const useLogout = () => {
  return useMutation<void, Error, RefreshPayload>({
    mutationFn: async (data) => {
      await apiClient.post<ApiResponse<void>>("/auth/logout", data);
    },
  });
};
