export type ApplicationStatus =
  | "draft" | "awaiting_payment" | "submitted" | "in_review" | "returned"
  | "approved" | "rejected" | "accepted" | "validated";

export type StaffApplication = {
  key: string;
  status: ApplicationStatus;
  service_configuration_key: string;
  submitted_at: string | null;
  speed_type: "normal" | "premium";
  delivery_type: string;
  applicant_capacity: string;
  uidn?: string | null;
  applicant?: { first_name: string; last_name: string; full_name: string | null; email: string | null };
  submitted_by?: { is_self: boolean; name: string | null; email: string | null };
  has_issued_document?: boolean;
  fee?: {
    fee_key?: string;
    currency?: string;
    service_amount_minor?: number;
    platform_amount_minor?: number;
    delivery_amount_minor?: number;
    amount_minor?: number;
    speed_type?: "normal" | "premium";
    delivery_type?: string;
  } | null;
  appointment?: { appointment_at: string; checked_in_at?: string | null; slot_key?: string | null } | null;
  payload?: Record<string, unknown>;
  form_schema?: { steps?: SchemaStep[] };
  documents?: Array<{ key: string; field_key: string; mime_type: string; size: number }>;
  third_party_details?: Record<string, unknown> | null;
  delivery_address?: Record<string, unknown> | null;
};

export type SchemaField = {
  field_key: string;
  type: string;
  label_fr?: string;
  label_en?: string;
  label?: string;
  options?: Array<{ value: string; label_fr?: string; label_en?: string; label?: string }>;
  sub_fields?: SchemaField[];
};

export type SchemaStep = { slug: string; title_fr?: string; title_en?: string; fields: SchemaField[] };

export type StaffStats = {
  total: number;
  by_status: Record<string, number>;
  awaiting_review: number;
  awaiting_signature: number;
  premium_pending: number;
  appointments_today: number;
};

export type TimelineEntry = {
  from_status: ApplicationStatus;
  to_status: ApplicationStatus;
  actor_role: string | null;
  reason: string | null;
  created_at: string;
};

export type IssuedDocument = {
  key: string;
  type: string;
  reference: string;
  template_version: number;
  delivery: string;
  status: "issued" | "pending";
  issued_at: string | null;
};

export type AppointmentSlot = {
  key: string;
  slot_date: string;
  start_time: string;
  capacity: number;
  booked_count: number;
  remaining_capacity: number;
  is_active: boolean;
  service_configuration?: { key: string; slug: string } | null;
};

export type CatalogService = {
  key: string;
  slug: string;
  name?: string;
  name_fr?: string;
  configurations?: Array<{
    key: string;
    slug: string;
    service?: { name_fr?: string; name?: string } | null;
    sub_service?: { name_fr?: string; name?: string } | null;
    operation?: { name_fr?: string; name?: string } | null;
  }>;
};
