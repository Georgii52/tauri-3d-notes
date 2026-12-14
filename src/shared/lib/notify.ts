import { toast } from "sonner";

import { toBackendError } from "@/shared/api/backend";

export function showError(error: unknown, context?: string): void {
  const { message } = toBackendError(error);
  toast.error(context ?? message, {
    description: context ? message : undefined,
    duration: 7000,
  });
}
