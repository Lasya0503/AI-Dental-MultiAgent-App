
const API_URL = process.env.NEXT_PUBLIC_API_URL;
export const API_BASE_URL = API_URL;

export function getDentalImageUrl(assessmentId: number) {
  return `${API_URL}/api/dental/images/${assessmentId}`;
}

export function getOralScreeningImageUrl(assessmentId: number) {
  return `${API_URL}/api/oral-screening/images/${assessmentId}`;
}

export type ApiResponse<T> = {
  status: "success";
  data: T;
};

export type User = {
  id: number;
  full_name: string;
  email: string;
  role: "patient" | "doctor" | "admin";
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PatientProfile = {
  id: number;
  user_id: number;
  date_of_birth: string | null;
  phone: string | null;
  blood_group: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
};

export type MedicalHistory = {
  id: number;
  patient_id: number;
  allergies: string | null;
  medications: string | null;
  conditions: string | null;
  dental_history: string | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
};

export function getPatientProfile() {
  return request<{
    status: "success";
    data: { user: User; profile: PatientProfile | null };
  }>("/api/patients/me");
}

export function updatePatientProfile(payload: {
  full_name?: string;
  date_of_birth?: string | null;
  phone?: string | null;
  blood_group?: string | null;
  address?: string | null;
}) {
  return request<{
    status: "success";
    data: { user: User; profile: PatientProfile };
  }>("/api/patients/me", { method: "PUT", body: JSON.stringify(payload) });
}

export function getMedicalHistory() {
  return request<{ status: "success"; data: MedicalHistory | null }>(
    "/api/patients/me/medical-history"
  );
}

export function updateMedicalHistory(payload: {
  allergies: string;
  medications: string;
  conditions: string;
  dental_history: string;
}) {
  return request<{ status: "success"; data: MedicalHistory }>(
    "/api/patients/me/medical-history",
    { method: "PUT", body: JSON.stringify(payload) }
  );
}

export function applyAsDoctor(payload: {
  registration_number: string;
  specialization: string;
}) {
  return request<{ status: "success"; message: string }>("/api/doctors/apply", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type DoctorApplication = {
  user_id: number;
  full_name: string;
  email: string;
  registration_number: string | null;
  specialization: string | null;
  approved_at: string | null;
};

export function listPendingDoctors() {
  return request<{ status: "success"; data: DoctorApplication[] }>(
    "/api/admin/doctors/pending"
  );
}

export function approveDoctor(userId: number) {
  return request<{ status: "success"; data: User }>(
    `/api/admin/doctors/${userId}/approve`,
    { method: "POST" }
  );
}

export type Assignment = {
  id: number;
  doctor_id: number;
  patient_id: number;
  status: "active" | "revoked";
};

export function listAssignments() {
  return request<{ status: "success"; data: Assignment[] }>("/api/admin/assignments");
}

export function assignPatient(doctor_id: number, patient_id: number) {
  return request<{ status: "success"; data: Assignment }>("/api/admin/assignments", {
    method: "POST",
    body: JSON.stringify({ doctor_id, patient_id }),
  });
}

export function revokeAssignment(assignmentId: number) {
  return request<{ status: "success"; data: { id: number; status: string } }>(
    `/api/admin/assignments/${assignmentId}/revoke`,
    { method: "PATCH", body: JSON.stringify({}) }
  );
}

export type ClinicalReport = {
  id: number;
  patient_id: number;
  assessment_id: number | null;
  created_by: number;
  title: string;
  report_status: string;
  content_json: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export function getReports() {
  return request<{ status: "success"; data: ClinicalReport[] }>("/api/reports");
}

export function listAuditLogs() {
  return request<{ status: "success"; data: Array<Record<string, unknown>> }>(
    "/api/reports/admin/audit-logs"
  );
}

export function getSystemStatus() {
  return Promise.all([
    request<{ status: string }>("/api/health"),
    request<{ status: string }>("/api/database/health"),
    request<{ status: string; data: Array<{ name: string; available: boolean; status: string }> }>(
      "/api/system/modules"
    ),
  ]);
}

export function updateConsultationState(
  id: number,
  state: Record<string, unknown>
) {
  return request<{
    status: "success";
    data: { id: number; shared_state: Record<string, unknown> };
  }>(`/api/consultations/${id}/state`, {
    method: "PUT",
    body: JSON.stringify({ state }),
  });
}

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      body?.detail || body?.message || "The request could not be completed";
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return body as T;
}

export function checkBackendHealth() {
  return request<{ status: string; service: string; version: string }>(
    "/api/health"
  );
}

export function registerPatient(payload: {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
}) {
  return request<{ status: "success"; data: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return request<{ status: "success"; data: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser() {
  return request<ApiResponse<User>>("/api/auth/me");
}

export function logout() {
  return request<{ status: "success"; message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export type Assessment = {
  id: number;
  patient_id: number;
  assessment_type: "dental" | "oral_screening";
  status: string;
  model_status: string;
  created_at: string;
};

export function listAssessments() {
  return request<{ status: "success"; data: Assessment[] }>("/api/assessments");
}

export function createAssessment(assessment_type: "dental" | "oral_screening") {
  return request<{ status: "success"; data: Assessment }>("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ assessment_type }),
  });
}

export function dentalHistory() {
  return request<{ status: "success"; data: Assessment[] }>("/api/dental/history");
}

export function uploadDentalImage(file: File, imageType: "intraoral" | "panoramic") {
  const body = new FormData();
  body.append("image", file);
  body.append("image_type", imageType);
  return request<{ status: "success"; message: string; data: Assessment }>("/api/dental/upload", {
    method: "POST",
    body,
  });
}

export function oralScreeningHistory() {
  return request<{ status: "success"; data: Assessment[] }>("/api/oral-screening/history");
}

export function uploadOralScreeningImage(file: File, lesionLocation: string) {
  const body = new FormData();
  body.append("image", file);
  body.append("lesion_location", lesionLocation);
  return request<{ status: "success"; message: string; data: Assessment }>("/api/oral-screening/upload", {
    method: "POST",
    body,
  });
}

export type Consultation = {
  id: number;
  patient_id: number;
  title: string;
  status: string;
  created_at: string;
  shared_state: Record<string, unknown> | null;
};

export type ConsultationMessage = {
  id: number;
  session_id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

export function createConsultation(title = "New consultation") {
  return request<{ status: "success"; data: Consultation }>("/api/consultations", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export function listConsultations() {
  return request<{ status: "success"; data: Consultation[] }>("/api/consultations");
}

export function getConsultation(id: number) {
  return request<{
    status: "success";
    data: Consultation;
    messages: ConsultationMessage[];
  }>(`/api/consultations/${id}`);
}

export function addConsultationMessage(id: number, content: string) {
  return request<{ status: "success"; data: ConsultationMessage }>(
    `/api/consultations/${id}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
}

export function listAdminUsers() {
  return request<{ status: "success"; data: User[] }>("/api/admin/users");
}

export function setUserActive(userId: number, isActive: boolean) {
  return request<{ status: "success"; data: User }>(`/api/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}

export function listAdminAssessments() {
  return request<{ status: "success"; data: Assessment[] }>("/api/assessments");
}

export function listDoctorAssessments() {
  return request<{ status: "success"; data: Assessment[] }>("/api/doctor/assessments");
}

export function listDoctorPatients(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return request<{ status: "success"; data: Array<User> }>(
    `/api/doctor/patients${query}`
  );
}

export function getPatientRecord(patientId: number) {
  return request<{
    status: "success";
    data: { user: User; profile: PatientProfile | null };
  }>(`/api/patients/${patientId}`);
}

export function getPatientMedicalHistory(patientId: number) {
  return request<{ status: "success"; data: MedicalHistory | null }>(
    `/api/patients/${patientId}/medical-history`
  );
}

export function submitClinicalReview(
  assessmentId: number,
  payload: { findings: Record<string, string>; doctor_notes: string }
) {
  return request<{ status: "success"; data: Record<string, unknown> }>(
    `/api/doctor/assessments/${assessmentId}/review`,
    { method: "PUT", body: JSON.stringify(payload) }
  );
}

export function createClinicalReport(payload: {
  patient_id: number;
  assessment_id?: number | null;
  title: string;
  content: Record<string, unknown>;
}) {
  return request<{ status: "success"; data: ClinicalReport }>("/api/reports", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
