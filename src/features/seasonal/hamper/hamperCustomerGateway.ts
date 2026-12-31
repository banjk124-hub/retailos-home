import { supabaseClient } from '../../auth/services/supabaseClient';

export type HamperCustomerProfile = {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
};

export type HamperCustomerDraft = {
  customerName: string;
  customerPhone: string | null;
};

export type HamperReviewCustomerSelection =
  | { kind: 'none' }
  | { kind: 'existing'; customer: HamperCustomerProfile }
  | { kind: 'new'; customerName: string; customerPhone: string };

function parseCustomer(value: unknown): HamperCustomerProfile | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  if (typeof entry.id !== 'string' || !entry.id.trim()
    || (entry.customerName !== null && typeof entry.customerName !== 'string')
    || (entry.customerPhone !== null && typeof entry.customerPhone !== 'string')) return null;
  return {
    id: entry.id,
    customerName: entry.customerName,
    customerPhone: entry.customerPhone,
  };
}

/** Targeted employee lookup only. Results are held in component memory, never in IndexedDB. */
export async function searchHamperCustomers(query: string): Promise<HamperCustomerProfile[]> {
  const normalized = query.trim();
  if (normalized.length < 2) throw new Error('Nhập ít nhất 2 ký tự tên hoặc số điện thoại để tìm khách hàng.');
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');

  const { data, error } = await supabaseClient.rpc('search_hamper_customers', { p_query: normalized });
  if (error) throw new Error(error.message || 'Không thể tìm khách hàng.');
  if (!data || typeof data !== 'object' || !Array.isArray((data as { customers?: unknown }).customers)) {
    throw new Error('Danh sách khách hàng trả về không đúng cấu trúc.');
  }
  const customers = (data as { customers: unknown[] }).customers.map(parseCustomer);
  if (customers.some((entry) => entry === null)) throw new Error('Có hồ sơ khách hàng chưa đủ dữ liệu xác minh.');
  return customers as HamperCustomerProfile[];
}

/** Read one selected Customer for an Edit Review; never used for the broad Picked List. */
export async function getHamperCustomer(customerId: string): Promise<HamperCustomerProfile | null> {
  if (!customerId.trim()) return null;
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('get_hamper_customer', { p_customer_id: customerId });
  if (error) throw new Error(error.message || 'Không thể đọc hồ sơ khách hàng.');
  if (data === null) return null;
  const customer = parseCustomer(data);
  if (!customer) throw new Error('Hồ sơ khách hàng trả về không đúng cấu trúc.');
  return customer;
}
