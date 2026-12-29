import type { IdentitySession, NamedIdentity, RecordIdentity } from "../types/identity";

interface Operator extends NamedIdentity { salt: string; passwordHash: string; version: number }
interface Store { operators: Operator[]; machines: NamedIdentity[] }
export const identityStorageKey = "euro_identities_v1";
const key = identityStorageKey;
const sessionKey = "euro_identity_session_v1";
const machineKey = "euro_current_machine_v1";
export const identityChanged = "euro-identity-changed";

function read(): Store {
  const raw = localStorage.getItem(key);
  if (!raw) return { operators: [], machines: [] };
  const data = JSON.parse(raw) as Store;
  const named = (item: NamedIdentity) => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.active === "boolean";
  if (!data || !Array.isArray(data.operators) || !Array.isArray(data.machines) ||
    !data.machines.every(named) || !data.operators.every(user => named(user) &&
      typeof user.salt === "string" && typeof user.passwordHash === "string" && Number.isSafeInteger(user.version))) {
    throw new Error("စက်ကိုင်နှင့် စက်စာရင်းကို ဖတ်၍မရပါ။");
  }
  return data;
}
function notify() { if (typeof window !== "undefined") window.dispatchEvent(new Event(identityChanged)); }
function write(data: Store) { localStorage.setItem(key, JSON.stringify(data)); notify(); }
const normalize = (name: string) => name.trim().normalize("NFC").toLowerCase();
function checkName(name: string, records: NamedIdentity[], id?: string) {
  if (!name.trim()) throw new Error("အမည် အနည်းဆုံး စာလုံးတစ်လုံး ထည့်ပါ။");
  if (records.some(item => item.active && item.id !== id && normalize(item.name) === normalize(name))) throw new Error("ဤအမည် ရှိပြီးသားဖြစ်ပါသည်။");
}
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
async function hashPassword(password: string, salt: string) {
  if (!password.length) throw new Error("Password အနည်းဆုံး စာလုံးတစ်လုံး ထည့်ပါ။");
  const saltBytes = Uint8Array.from(salt.match(/../g) ?? [], byte => parseInt(byte, 16));
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: 600000 }, material, 256)));
}
async function credentials(password: string) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, passwordHash: await hashPassword(password, salt) };
}
const publicName = ({ id, name, active }: NamedIdentity): NamedIdentity => ({ id, name, active });
function operators(includeInactive = false) { return read().operators.filter(item => includeInactive || item.active).map(publicName); }
function machines(includeInactive = false) { return read().machines.filter(item => includeInactive || item.active).map(publicName); }

function getSession(): IdentitySession | null {
  const raw = sessionStorage.getItem(sessionKey);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { operatorId: string; machineId: string; version: number; startedAt?: number };
    const data = read();
    const user = data.operators.find(item => item.active && item.id === saved.operatorId && item.version === saved.version);
    const machine = data.machines.find(item => item.active && item.id === saved.machineId);
    const startedAt = typeof saved.startedAt === "number" && Number.isFinite(new Date(saved.startedAt).getTime())
      ? saved.startedAt : undefined;
    return user && machine ? { operatorId: user.id, operatorName: user.name, machineId: machine.id, machineName: machine.name, startedAt } : null;
  } catch { return null; }
}
function establish(user: Operator, machine: NamedIdentity) {
  localStorage.setItem(machineKey, machine.id);
  sessionStorage.setItem(sessionKey, JSON.stringify({ operatorId: user.id, machineId: machine.id, version: user.version, startedAt: Date.now() }));
  notify();
  return getSession()!;
}
async function login(username: string, password: string, machineId: string) {
  const user = read().operators.find(item => item.active && normalize(item.name) === normalize(username));
  if (!user || !password || await hashPassword(password, user.salt) !== user.passwordHash) throw new Error("User Name သို့မဟုတ် Password မမှန်ပါ။");
  // Re-read after password verification so a simultaneous edit/delete cannot revive a session.
  const data = read();
  const current = data.operators.find(item => item.active && item.id === user.id && item.version === user.version);
  const machine = data.machines.find(item => item.active && item.id === machineId);
  if (!current || !machine) throw new Error("စက်ကိုင်နှင့် စက်ကို ပြန်ရွေးပါ။");
  return establish(current, machine);
}
function logout() { sessionStorage.removeItem(sessionKey); notify(); }
function getActor(): RecordIdentity {
  // Old unconfigured demo records remain readable and testable.
  if (!read().operators.length) return {};
  const session = getSession();
  if (!session) throw new Error("စာရင်းသိမ်းရန် စက်ကိုင် account ဖြင့် Login ဝင်ပါ။");
  const { operatorId, operatorName, machineId, machineName } = session;
  return { operatorId, operatorName, machineId, machineName };
}
async function bootstrap(username: string, password: string, machineName: string) {
  checkName(username, []); checkName(machineName, []);
  const secret = await credentials(password);
  if (read().operators.length) throw new Error("စက်ကိုင် account ရှိပြီးဖြစ်ပါသည်။ Login ဝင်ပါ။");
  const user: Operator = { id: crypto.randomUUID(), name: username.trim(), active: true, version: 1, ...secret };
  const machine: NamedIdentity = { id: crypto.randomUUID(), name: machineName.trim(), active: true };
  // First account and machine are committed together.
  write({ operators: [user], machines: [machine] });
  return establish(user, machine);
}
async function saveOperator(name: string, password: string, id?: string) {
  getActor();
  const secret = password ? await credentials(password) : undefined;
  getActor();
  const data = read();
  checkName(name, data.operators, id);
  const existing = id ? data.operators.find(item => item.id === id && item.active) : undefined;
  if (id && !existing) throw new Error("စက်ကိုင်ကို ရှာမတွေ့ပါ။");
  if (!existing && !secret) throw new Error("Password အနည်းဆုံး စာလုံးတစ်လုံး ထည့်ပါ။");
  const user: Operator = existing
    ? { ...existing, name: name.trim(), ...(secret ?? {}), version: existing.version + (secret ? 1 : 0) }
    : { id: crypto.randomUUID(), name: name.trim(), active: true, version: 1, ...secret! };
  data.operators = existing ? data.operators.map(item => item.id === id ? user : item) : [...data.operators, user];
  write(data);
  return publicName(user);
}
function saveMachine(name: string, id?: string) {
  getActor();
  const data = read(); checkName(name, data.machines, id);
  if (id && !data.machines.some(item => item.id === id && item.active)) throw new Error("စက်ကို ရှာမတွေ့ပါ။");
  const machine = { id: id ?? crypto.randomUUID(), name: name.trim(), active: true };
  data.machines = id ? data.machines.map(item => item.id === id ? machine : item) : [...data.machines, machine];
  write(data); return machine;
}
function remove(kind: "operators" | "machines", id: string) {
  getActor();
  const session = getSession();
  if (id === (kind === "operators" ? session?.operatorId : session?.machineId)) throw new Error("လက်ရှိအသုံးပြုနေသော စက်ကိုင် / စက်ကို ဖျက်၍မရပါ။");
  const data = read();
  if (!data[kind].some(item => item.id === id && item.active)) throw new Error("စာရင်းကို ရှာမတွေ့ပါ။");
  // Retain IDs so earlier slips and revision history remain identifiable.
  if (kind === "operators") data.operators = data.operators.map(item => item.id === id ? { ...item, active: false } : item);
  else data.machines = data.machines.map(item => item.id === id ? { ...item, active: false } : item);
  write(data);
}
export const identityService = { operators, machines, getSession, getActor, login, logout, bootstrap, saveOperator, saveMachine, remove,
  preferredMachine: () => localStorage.getItem(machineKey) ?? "" };
