import { useMutation } from '@tanstack/react-query'
import { changePassword, requestPasswordReset, resetPassword } from '../api/authApi'

export function useForgotPassword() {
  return useMutation({ mutationFn: requestPasswordReset })
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword })
}

/** The caller must sign out on success: the backend revokes the current token too. */
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
