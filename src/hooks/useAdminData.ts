import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authFetch } from '../utils/auth';

// API Fetchers
const fetchApplications = () => authFetch('/api/admin/applications').then(res => res.json());
const fetchGrades = () => authFetch('/api/admin/grades').then(res => res.json());
const fetchAssessments = () => authFetch('/api/admin/assessments').then(res => res.json());
const fetchInterviews = () => authFetch('/api/admin/interviews').then(res => res.json());
const fetchResults = () => authFetch('/api/admin/results').then(res => res.json());
const fetchCycles = () => authFetch('/api/admin/cycles').then(res => res.json());

const fetchPayments = () => authFetch('/api/admin/payments').then(res => res.json());

// Main Data Hooks
export const useCycles = () => useQuery({
  queryKey: ['cycles'],
  queryFn: fetchCycles,
  staleTime: 10000,
});

export const usePayments = () => useQuery({
  queryKey: ['payments'],
  queryFn: fetchPayments,
  staleTime: 5000,
});

export const useMapPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { paymentId: number, applicationId: number }) =>
      authFetch('/api/admin/payments/map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then(res => {
        if (!res.ok) throw new Error('Failed to map payment');
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Payment mapped successfully');
    },
    onError: () => toast.error('Failed to map payment'),
  });
};

export const useApplications = () => useQuery({
  queryKey: ['applications'],
  queryFn: fetchApplications,
  staleTime: 5000,
});

export const useGrades = () => useQuery({
  queryKey: ['grades'],
  queryFn: fetchGrades,
  staleTime: 10000,
});

export const useAssessments = () => useQuery({
  queryKey: ['assessments'],
  queryFn: fetchAssessments,
  staleTime: 10000,
});

export const useInterviews = () => useQuery({
  queryKey: ['interviews'],
  queryFn: fetchInterviews,
  staleTime: 5000,
});

export const useResults = () => useQuery({
  queryKey: ['results'],
  queryFn: fetchResults,
  staleTime: 5000,
});

// Mutations
export const useUpdateApplicationStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ applicationId, status, reason }: { applicationId: number, status: string, reason?: string }) => {
      const res = await authFetch('/api/admin/applications/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, status, reason })
      });
      if (!res.ok) throw new Error('Failed to update status');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success(`Application ${variables.status.replace('_', ' ')} successfully.`);
    },
    onError: () => {
      toast.error('Failed to update application status.');
    }
  });
};

export const useDeleteApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (applicationId: number) => {
      const res = await authFetch(`/api/admin/applications/${applicationId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete application');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Application deleted successfully.');
    },
    onError: () => {
      toast.error('Failed to delete application.');
    }
  });
};

export const useBulkSync = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any[] | { results: any[], sendEmails?: boolean }) => {
      const isArray = Array.isArray(payload);
      const results = isArray ? payload : payload.results;
      const sendEmails = isArray ? false : Boolean(payload.sendEmails);

      const res = await authFetch('/api/admin/results/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results, sendEmails, isSingleRow: false })
      });
      if (!res.ok) throw new Error('Sync failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['results'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Excel results synchronized successfully.');
    },
    onError: () => {
      toast.error('Synchronization failed.');
    }
  });
};

export const useSaveStudentResults = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any[] | { results: any[], sendEmails?: boolean }) => {
      const isArray = Array.isArray(payload);
      const results = isArray ? payload : payload.results;
      const sendEmails = isArray ? true : (payload.sendEmails !== undefined ? payload.sendEmails : true);

      const res = await authFetch('/api/admin/results/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results, sendEmails, isSingleRow: true })
      });
      if (!res.ok) throw new Error('Failed to save assessment results');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['results'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Assessment grades updated and outcome email dispatched.');
    },
    onError: () => {
      toast.error('Failed to update assessment grades.');
    }
  });
};

export const useCreateInterview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await authFetch('/api/admin/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Scheduling failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Interview(s) scheduled and parents notified.');
    }
  });
};

export const useRecordInterviewOutcome = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await authFetch('/api/admin/interviews/outcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Outcome recording failed');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['grades'] }); // For vacancy decrement
      toast.success(`Outcome recorded: ${variables.outcome}`);
    }
  });
};

export const useCreateGrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await authFetch('/api/admin/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to create/update grade');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      toast.success('Grade status updated.');
    }
  });
};

export const useDeleteGrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`/api/admin/grades/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete grade');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      toast.success('Grade removed from system.');
    }
  });
};

export const useCreateAssessment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await authFetch('/api/admin/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to create/update assessment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      toast.success('Assessment structure updated.');
    }
  });
};

export const useDeleteAssessment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`/api/admin/assessments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete assessment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      toast.success('Assessment removed.');
    }
  });
};
export const useCreateCycle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await authFetch('/api/admin/cycles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to update cycle');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycles'] });
      toast.success('Admission cycle updated.');
    }
  });
};

export const useDeleteCycle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`/api/admin/cycles/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete cycle');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycles'] });
      toast.success('Cycle removed.');
    }
  });
};

export const useResyncErp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (applicationId: number) => {
      const res = await authFetch(`/api/admin/applications/${applicationId}/resync`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error('Resync failed');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      if (data.erpSyncStatus === 'synced') {
        toast.success('ERP Synchronization successful.');
      } else if (data.erpSyncStatus === 'failed_partially') {
        toast.error('ERP Partial failure. Check proxy logs.');
      } else {
        toast.error('ERP Sync failed.');
      }
    },
    onError: () => {
      toast.error('Failed to communicate with resync endpoint.');
    }
  });
};

// ── Email Templates ──────────────────────────────────────────────────────────

export interface EmailTemplate {
  key: string;
  name: string;
  description: string;
  variables: string[];
  subject: string;
  bodyHtml: string;
  isCustomized: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface EmailTemplatesResponse {
  templates: EmailTemplate[];
  variableLabels: Record<string, string>;
}

export interface EmailTemplateDraft {
  key: string;
  subject: string;
  bodyHtml: string;
}

const emailTemplateRequest = async (url: string, method: string, body?: unknown) => {
  const res = await authFetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Request failed');
  return data;
};

export const useEmailTemplates = () => useQuery<EmailTemplatesResponse>({
  queryKey: ['emailTemplates'],
  queryFn: () => emailTemplateRequest('/api/admin/email-templates', 'GET'),
  staleTime: 30000,
});

export const useSaveEmailTemplate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, subject, bodyHtml }: EmailTemplateDraft) =>
      emailTemplateRequest(`/api/admin/email-templates/${encodeURIComponent(key)}`, 'PUT', { subject, bodyHtml }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailTemplates'] });
      toast.success('Email template saved');
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to save template'),
  });
};

export const useResetEmailTemplate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (key: string) =>
      emailTemplateRequest(`/api/admin/email-templates/${encodeURIComponent(key)}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailTemplates'] });
      toast.success('Template reset to default');
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to reset template'),
  });
};

export const usePreviewEmailTemplate = () => useMutation<{ subject: string; html: string }, Error, EmailTemplateDraft>({
  mutationFn: ({ key, subject, bodyHtml }) =>
    emailTemplateRequest(`/api/admin/email-templates/${encodeURIComponent(key)}/preview`, 'POST', { subject, bodyHtml }),
  onError: (err) => toast.error(err.message || 'Failed to render preview'),
});

export const useSendTestEmail = () => useMutation<{ sentTo: string }, Error, EmailTemplateDraft>({
  mutationFn: ({ key, subject, bodyHtml }) =>
    emailTemplateRequest(`/api/admin/email-templates/${encodeURIComponent(key)}/test`, 'POST', { subject, bodyHtml }),
  onSuccess: (data) => toast.success(`Test email sent to ${data.sentTo}`),
  onError: (err) => toast.error(err.message || 'Failed to send test email'),
});
