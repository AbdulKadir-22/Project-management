import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  BoardData,
  CreateTaskPayload,
  LoginPayload,
  TaskStatus,
} from '../types/api';

export const queryKeys = {
  project: ['project'] as const,
  board: ['board'] as const,
  authMe: ['auth', 'me'] as const,
};

export function useProject() {
  return useQuery({
    queryKey: queryKeys.project,
    queryFn: api.getProject,
    retry: 1,
    staleTime: 30_000,
  });
}

export function useBoard() {
  return useQuery({
    queryKey: queryKeys.board,
    queryFn: api.getBoard,
    retry: 1,
    staleTime: 10_000,
  });
}

export function useAuthMe() {
  return useQuery({
    queryKey: queryKeys.authMe,
    queryFn: api.getMe,
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoginPayload) => api.login(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.authMe, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.authMe, null);
    },
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => api.createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.board });
      queryClient.invalidateQueries({ queryKey: queryKeys.project });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteTask(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.board });
      const previous = queryClient.getQueryData<BoardData>(queryKeys.board);
      if (previous) {
        const next: BoardData = {
          todo: previous.todo.filter((t) => t.id !== id),
          in_progress: previous.in_progress.filter((t) => t.id !== id),
          in_review: previous.in_review.filter((t) => t.id !== id),
          done: previous.done.filter((t) => t.id !== id),
        };
        queryClient.setQueryData(queryKeys.board, next);
      }
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.board, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.board });
      queryClient.invalidateQueries({ queryKey: queryKeys.project });
    },
  });
}

export interface MoveTaskVariables {
  id: string;
  status: TaskStatus;
  position: number;
  optimisticBoard: BoardData;
}

export function useMoveTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, position }: MoveTaskVariables) =>
      api.moveTask(id, { status, position }),
    onMutate: async ({ optimisticBoard }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.board });
      const previous = queryClient.getQueryData<BoardData>(queryKeys.board);
      queryClient.setQueryData(queryKeys.board, optimisticBoard);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.board, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.board });
    },
  });
}

