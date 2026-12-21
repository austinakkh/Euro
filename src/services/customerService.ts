export interface Customer {
  id: string;
  name: string;
  phone: string;
  type: "customer" | "dealer";
}
const STORAGE_KEY = "euro_mock_customers";

function getAll(): Customer[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  const data: unknown = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(data)) throw new Error("Unable to read customers.");
  return data.map((item: unknown) => {
    if (!item || typeof item !== "object" || !("id" in item) || typeof item.id !== "string" || !("name" in item) || typeof item.name !== "string" || !("phone" in item) || typeof item.phone !== "string" || !("type" in item) || (item.type !== "customer" && item.type !== "dealer")) throw new Error("Unable to read customers.");
    return { id: item.id, name: item.name, phone: item.phone, type: item.type };
  });
}

function create(data: Omit<Customer, "id">): Customer {
  const name = data.name.trim();
  if (!name) throw new Error("အမည် ထည့်သွင်းပါ။");
  if (data.type !== "customer" && data.type !== "dealer") throw new Error("အမျိုးအစား ရွေးချယ်ပါ။");
  const customers = getAll();
  if (name.toLowerCase() === "$cash" || customers.some(customer => customer.name.toLowerCase() === name.toLowerCase())) throw new Error("ဤအမည် ရှိပြီးသားဖြစ်ပါသည်။");
  const customer: Customer = { id: crypto.randomUUID(), name, phone: data.phone.trim(), type: data.type };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...customers, customer]));
  return customer;
}

export const customerService = { getAll, create };
