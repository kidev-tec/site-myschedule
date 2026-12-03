/** Tipos do contrato /v1/admin/* (PLAN-admin §4) — respostas UTC ISO-8601. */
export type TenantListItem = {
  id: string;
  name: string;
  slug: string;
  owner_email: string | null;
  owner_name: string | null;
  subscription_status: string;
  trial_ends_at: string | null;
  suspended_at: string | null;
  created_at: string;
};

export type TenantDetail = TenantListItem & {
  suspension_reason: string | null;
  timezone: string;
  business_type: string;
};

export type TenantsPage = {
  items: TenantListItem[];
  page: number;
  page_size: number;
  total: number;
};

export type BillingInfo = {
  tenant_id: string;
  subscription_status: string;
  trial_ends_at: string | null;
  provider?: string;
  customer_id?: string;
  subscription_id?: string;
  recent_payments?: {
    id: string;
    status: string;
    value_cents: number;
    due_date: string;
    paid_at: string | null;
  }[];
};

export type AuditEntry = {
  id: string;
  who: { user_id: string; name: string | null; email: string | null };
  what: string;
  target: { type: string; id: string };
  metadata: Record<string, unknown>;
  occurred_at: string;
  ip: string;
};

export type AuditPage = {
  items: AuditEntry[];
  page: number;
  page_size: number;
  total: number;
};

// SPEC-admin-mvp2 (RF-01/02/04)

export type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: string;
  business_name: string;
  created_at: string;
};

export type UsersPage = {
  items: UserListItem[];
  page: number;
  page_size: number;
  total: number;
};

export type SubscriberListItem = {
  id: string;
  business_id: string;
  business_name: string;
  owner_email: string | null;
  platform: string;
  external_id: string;
  status: string;
  expires_at: string | null;
};

export type SubscribersPage = {
  items: SubscriberListItem[];
  page: number;
  page_size: number;
  total: number;
};

export type ProfessionalLinkItem = {
  id: string;
  business_id: string;
  business_name: string;
  professional_user_id: string;
  professional_name: string;
  professional_email: string;
  status: string;
  requested_by: string;
  created_at: string;
};

export type ProfessionalLinksPage = {
  items: ProfessionalLinkItem[];
  page: number;
  page_size: number;
  total: number;
};

// SPEC-tickets-mvp (AC-6 front) — chamados

export type AdminTicket = {
  id: string;
  protocol: string;
  subject: string;
  status: string;
  business_id: string;
  business_name?: string;
  created_at: string;
  updated_at: string;
};

export type TicketMessage = {
  id: string;
  author_role: "subscriber" | "staff";
  body: string;
  created_at: string;
};

export type TicketDetail = AdminTicket & {
  thread: TicketMessage[];
};

export type TicketsPage = {
  items: AdminTicket[];
  page: number;
  page_size: number;
  total: number;
};
