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
  plan: "monthly" | "annual" | null;
  /** situação que vale agora (active, past_due, canceled…) */
  status: string;
  /** cancelada pela pessoa; pode seguir "active" até o fim do pago */
  canceled: boolean;
  price_cents: number | null;
  installments: number | null;
  platform: string;
  external_id: string | null;
  /** até quando vale o que foi pago */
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
  /** prévia da última mensagem da thread (exposta pela lista /v1/admin/tickets) */
  last_message: string | null;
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

// Planos e preços (API 0040)

export type PromotionStatus = "off" | "scheduled" | "active" | "ended";

export type Promotion = {
  id: string;
  name: string;
  message: string;
  monthly_cents: number | null;
  annual_cents: number | null;
  monthly_cycles: number | null;
  starts_at: string;
  ends_at: string | null;
  enabled: boolean;
  status: PromotionStatus;
};

export type CurrentPlans = {
  monthly: { price_cents: number; regular_cents: number };
  annual: {
    price_cents: number;
    regular_cents: number;
    savings_cents: number;
    installments: {
      count: number;
      installment_cents: number;
      total_cents: number;
    }[];
  };
  promotion: {
    name: string;
    message: string;
    monthly: boolean;
    annual: boolean;
    monthly_cycles: number | null;
    ends_at: string | null;
  } | null;
};

export type BillingPanel = {
  settings: {
    monthly_cents: number;
    annual_cents: number;
    installment_rates: Record<string, number>;
    updated_at: string;
  };
  promotions: Promotion[];
  current: CurrentPlans;
};

export type BillingOverview = {
  items: {
    id: string;
    name: string;
    owner_email: string | null;
    plan: "monthly" | "annual" | null;
    status: string;
    canceled: boolean;
    paid_until: string | null;
    price_cents: number | null;
  }[];
};

// Links de promoção (API 0041)

export type PromoLink = {
  id: string;
  code: string;
  name: string;
  message: string;
  plan: "monthly" | "annual";
  price_cents: number;
  monthly_cycles: number | null;
  allow_installments: boolean;
  max_installments: number | null;
  interest_free: boolean;
  emails: string[];
  max_paid: number | null;
  starts_at: string;
  ends_at: string | null;
  enabled: boolean;
  status: "active" | "scheduled" | "ended" | "sold_out" | "off";
  opened: number;
  checkout: number;
  paid: number;
};

/** SPEC-metrics-dashboard §5 — GET /v1/admin/metrics (ISO UTC, centavos int). */
export type MetricsMeta = {
  generated_at: string;
  plan_value_cents: number;
  price_source: string;
  churn_note: string;
};

export type MetricsTop = {
  total_tenants: number;
  active: number;
  past_due: number;
  trial: number;
  incomplete: number;
  pilot: number;
  canceled_total: number;
  suspended: number;
  mrr_cents: number;
  mrr_at_risk_cents: number;
  past_due_pct: number;
  churn_30d_count: number;
  churn_30d_rate: number;
  ltv_avg_cents: number;
};

export type MetricsFunnelWindow = {
  signups: number;
  checkout_started: number;
  paid: number;
  signup_to_checkout_pct: number;
  checkout_to_paid_pct: number;
  signup_to_paid_pct: number;
};

export type MetricsCohort = {
  cohort_month: string;
  signups: number;
  retained: number[];
};

export type MetricsUsageItem = {
  business_id: string;
  name: string;
  owner_email: string | null;
  subscription_status: string;
  suspended: boolean;
  appts_last_30d: number;
  appts_prev_30d: number;
  appts_last_14d: number;
  appts_prev_14d: number;
  usage_declining: boolean;
  noshow_pct: number;
  clients: number;
  gcal_connected: boolean;
  whatsapp_pro: boolean;
  finance_used: boolean;
};

export type MetricsUsage = {
  page: number;
  page_size: number;
  total: number;
  items: MetricsUsageItem[];
};

export type MetricsTickets = {
  created_30d: number;
  open_now: number;
  in_progress_now: number;
  resolved_30d: number;
  avg_first_response_min: number | null;
  resolved_48h_pct: number;
};

export type MetricsSuperUser = {
  business_id: string;
  name: string;
  owner_email: string | null;
  appts_last_30d: number;
};

export type MetricsResponse = {
  meta: MetricsMeta;
  top: MetricsTop;
  funnel: { last_30d: MetricsFunnelWindow; all_time: MetricsFunnelWindow };
  cohorts: MetricsCohort[];
  usage: MetricsUsage;
  tickets: MetricsTickets;
  rankings: {
    plans: Record<string, Record<string, number>>;
    super_users: MetricsSuperUser[];
  };
};
