/** Merchant application + admin verification API client. No demo fallbacks. */
import { api } from './http';

export type MerchantApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MerchantApplicationInput = {
  businessName: string;
  address: string;
  area: string;
  phone: string;
  deliveryTimeMin: string;
  pricePerKg: number;
  deliveryFee: number;
  supportedSizes: number[];
  deliveryRadiusKm: number;
  stateCode?: string;
  lgaSlug?: string;
  latitude?: number;
  longitude?: number;
  nmdpraLicense?: string;
};

export type MyApplication = {
  id: string;
  status: MerchantApplicationStatus;
  businessName: string;
  rejectionReason?: string | null;
  reviewedAt?: string | null;
  vendorId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminApplication = {
  id: string;
  status: MerchantApplicationStatus;
  businessName: string;
  applicantId: string;
  applicant: { id: string; fullName: string; email: string; phoneNumber: string };
  createdAt: string;
  reviewedAt?: string | null;
};

export type AdminApplicationDetail = AdminApplication & {
  address: string;
  area: string;
  phone: string;
  stateCode?: string | null;
  lgaSlug?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  pricePerKg: number;
  deliveryFee: number;
  deliveryTimeMin: string;
  supportedSizes: number[];
  deliveryRadiusKm: number;
  nmdpraLicense?: string | null;
  reviewerId?: string | null;
  rejectionReason?: string | null;
};

export function submitMerchantApplication(input: MerchantApplicationInput) {
  return api<{ id: string; status: MerchantApplicationStatus; submittedAt: string }>('/api/merchant-applications', {
    method: 'POST',
    body: input,
  });
}

export function getMyMerchantApplications() {
  return api<MyApplication[]>('/api/merchant-applications/me');
}

export function getAdminApplications(status?: MerchantApplicationStatus) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return api<AdminApplication[]>(`/api/admin/merchant-applications${qs}`);
}

export function getAdminApplication(id: string) {
  return api<AdminApplicationDetail>(`/api/admin/merchant-applications/${encodeURIComponent(id)}`);
}

export function approveMerchantApplication(id: string, note?: string) {
  return api<{ status: MerchantApplicationStatus; vendorId: string; isVerified: boolean }>(
    `/api/admin/merchant-applications/${encodeURIComponent(id)}/approve`,
    { method: 'POST', body: note ? { note } : {} },
  );
}

export function rejectMerchantApplication(id: string, reason: string) {
  return api<{ status: MerchantApplicationStatus; rejectionReason: string }>(
    `/api/admin/merchant-applications/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: { reason } },
  );
}
