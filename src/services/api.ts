import {
  ResourceDoc,
  UserDoc,
  ServerStatus,
  UploadResourcePayload,
  AiAskPayload,
  AiAskResponse,
  AdminStats,
  CommentDoc,
  ReportDoc,
  ReportReason,
} from '../types.js';

export const API_BASE_URL = ((import.meta as any).env?.VITE_API_BASE_URL as string) || '/api';

export interface FilterParams {
  branch?: string;
  semester?: string | number;
  subjectCode?: string;
  category?: string;
  examType?: string;
  sort?: string;
  search?: string;
  courseType?: string;
  year?: string | number;
}

export async function getResources(filters: FilterParams = {}): Promise<ResourceDoc[]> {
  const query = new URLSearchParams();
  if (filters.branch && filters.branch !== 'all') query.append('branch', filters.branch);
  if (filters.semester) query.append('semester', String(filters.semester));
  if (filters.subjectCode) query.append('subjectCode', filters.subjectCode.trim());
  if (filters.category && filters.category !== 'all') query.append('category', filters.category);
  if (filters.examType && filters.examType !== 'all') query.append('examType', filters.examType);
  if (filters.sort) query.append('sort', filters.sort);
  if (filters.search && filters.search.trim()) query.append('search', filters.search.trim());
  if (filters.courseType && filters.courseType !== 'all') query.append('courseType', filters.courseType);
  if (filters.year && filters.year !== 'all') query.append('year', String(filters.year));

  const qs = query.toString();
  const url = `${API_BASE_URL}/resources${qs ? `?${qs}` : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch resources (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data || [];
}

export function getResourceFileUrl(
  resource: ResourceDoc | null | undefined,
  action: 'view' | 'download' = 'view'
): string {
  if (!resource) return '#';
  if (resource._id) {
    return `${API_BASE_URL}/resources/${resource._id}/${action}`;
  }
  if (resource.fileUrl) {
    return resource.fileUrl;
  }
  return '#';
}

export async function createResource(
  payload: UploadResourcePayload | FormData,
  onProgress?: (progressPercent: number) => void
): Promise<ResourceDoc> {
  const url = `${API_BASE_URL}/resources`;
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

  if (isFormData && onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        try {
          const result = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && result.success) {
            onProgress(100);
            resolve(result.data);
          } else {
            reject(new Error(result.message || `Upload failed with status ${xhr.status}`));
          }
        } catch {
          reject(new Error(`Server returned unexpected response (${xhr.status})`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error occurred while uploading file. Please check your connection.'));
      };

      xhr.send(payload);
    });
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: isFormData ? {} : { 'Content-Type': 'application/json' },
    body: isFormData ? payload : JSON.stringify(payload),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to upload resource');
  }

  return result.data;
}

export async function upvoteResource(id: string): Promise<ResourceDoc> {
  const url = `${API_BASE_URL}/resources/${id}/upvote`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to upvote resource');
  }

  return result.data;
}

export async function incrementResourceDownload(id: string): Promise<ResourceDoc> {
  const url = `${API_BASE_URL}/resources/${id}/download`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to record download');
  }

  return result.data;
}

// Phase 2 Community APIs
export async function getResourceComments(resourceId: string): Promise<CommentDoc[]> {
  const response = await fetch(`${API_BASE_URL}/resources/${resourceId}/comments`);
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to load comments');
  }
  return result.data || [];
}

export async function addResourceComment(
  resourceId: string,
  payload: { authorName: string; text: string }
): Promise<CommentDoc> {
  const response = await fetch(`${API_BASE_URL}/resources/${resourceId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to post tip');
  }
  return result.data;
}

export async function markCommentHelpful(
  resourceId: string,
  commentId: string
): Promise<CommentDoc> {
  const response = await fetch(
    `${API_BASE_URL}/resources/${resourceId}/comments/${commentId}/helpful`,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' } }
  );
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to mark tip helpful');
  }
  return result.data;
}

export async function rateResource(resourceId: string, rating: number): Promise<ResourceDoc> {
  const response = await fetch(`${API_BASE_URL}/resources/${resourceId}/rate`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating }),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to submit rating');
  }
  return result.data;
}

export async function reportResource(
  resourceId: string,
  payload: { reason: ReportReason; details?: string; resourceTitle?: string }
): Promise<ReportDoc> {
  const response = await fetch(`${API_BASE_URL}/resources/${resourceId}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to submit report');
  }
  return result.data;
}

export async function getUsers(): Promise<UserDoc[]> {
  const url = `${API_BASE_URL}/users`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch user profiles');
  }
  const result = await response.json();
  return result.data || [];
}

export async function getServerStatus(): Promise<ServerStatus> {
  const url = `${API_BASE_URL}/status`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch server status');
  }
  return await response.json();
}

export async function askGeminiStudyHelper(payload: AiAskPayload): Promise<AiAskResponse> {
  const url = `${API_BASE_URL}/ai/ask`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || 'Failed to get answer from AI Assistant');
  }

  return result;
}

export async function getAdminStats(adminKey: string): Promise<AdminStats> {
  const url = `${API_BASE_URL}/admin/stats`;
  const response = await fetch(url, {
    headers: { 'x-admin-key': adminKey },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Failed to fetch admin stats (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data;
}

export async function getAdminResources(
  params?: { category?: string; semester?: string | number; branch?: string; q?: string },
  adminKey: string = ''
): Promise<ResourceDoc[]> {
  const queryParams = new URLSearchParams();
  if (params?.category) queryParams.append('category', params.category);
  if (params?.semester) queryParams.append('semester', String(params.semester));
  if (params?.branch && params.branch !== 'all') queryParams.append('branch', params.branch);
  if (params?.q) queryParams.append('q', params.q);

  const qs = queryParams.toString();
  const url = `${API_BASE_URL}/admin/resources${qs ? `?${qs}` : ''}`;

  const response = await fetch(url, {
    headers: { 'x-admin-key': adminKey },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Failed to fetch admin resources (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data || [];
}

export async function deleteAdminResource(
  id: string,
  adminKey: string
): Promise<{ success: boolean; message: string; deletedId: string; deletedTitle?: string }> {
  const url = `${API_BASE_URL}/admin/resources/${id}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: { 'x-admin-key': adminKey },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || `Failed to delete resource ${id}`);
  }

  return result;
}

export async function resetAdminSeeds(
  adminKey: string
): Promise<{ success: boolean; message: string; count: number }> {
  const url = `${API_BASE_URL}/admin/reset-seeds`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'x-admin-key': adminKey },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to restore default seeds');
  }

  return result;
}

export async function verifyAdminKey(
  adminKey: string
): Promise<{ success: boolean; message: string; role?: string }> {
  const url = `${API_BASE_URL}/admin/verify`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'x-admin-key': adminKey },
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Invalid Admin Secret Key. Access denied.');
  }

  return result;
}

/**
 * Check for potential duplicate resources before uploading
 */
export async function checkDuplicateResource(params: {
  subjectCode?: string;
  year?: number;
  examType?: string;
  category?: string;
  semester?: number;
}): Promise<ResourceDoc[]> {
  const query = new URLSearchParams();
  if (params.subjectCode) query.append('subjectCode', params.subjectCode.trim());
  if (params.year) query.append('year', String(params.year));
  if (params.examType) query.append('examType', params.examType);
  if (params.category) query.append('category', params.category);
  if (params.semester) query.append('semester', String(params.semester));

  const response = await fetch(`${API_BASE_URL}/resources/check-duplicate?${query.toString()}`);
  if (!response.ok) return [];
  const result = await response.json().catch(() => ({}));
  return result.duplicates || [];
}

/**
 * Approve, reject, or edit a resource from the admin dashboard
 */
export async function updateAdminResource(
  id: string,
  updates: Partial<Pick<ResourceDoc, 'title' | 'subjectCode' | 'branch' | 'semester' | 'category' | 'examType' | 'year' | 'status'>>,
  adminKey: string
): Promise<ResourceDoc> {
  const response = await fetch(`${API_BASE_URL}/admin/resources/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': adminKey,
    },
    body: JSON.stringify(updates),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to update resource');
  }
  return result.data;
}

/**
 * Fetch reported resources for admin moderation
 */
export async function getAdminReports(adminKey: string): Promise<ReportDoc[]> {
  const response = await fetch(`${API_BASE_URL}/admin/reports`, {
    headers: { 'x-admin-key': adminKey },
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to load reports');
  }
  return result.data || [];
}

/**
 * Resolve or dismiss a report
 */
export async function updateAdminReport(
  id: string,
  status: 'open' | 'resolved' | 'dismissed',
  adminKey: string
): Promise<ReportDoc> {
  const response = await fetch(`${API_BASE_URL}/admin/reports/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': adminKey,
    },
    body: JSON.stringify({ status }),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to update report');
  }
  return result.data;
}
