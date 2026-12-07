export type Role = "superadmin" | "owner" | "manager" | "editor";
export type Status = "draft" | "pending" | "scheduled" | "published" | "rejected" | "failed";
export interface Connection { network: string; status: "connected" | "error" | "disabled" }
export interface Workspace { id: number; name: string; portal: string; needApproval: boolean; active: boolean; whatsappGroupId: string | null; aiAssistant: boolean; connections: Connection[] }
export interface Plan { key: string; name: string; price: number; ws: number; seats: number; ai: number }
export interface Me {
  user: { id: number; name: string; email: string; phone: string | null }; role: Role; impersonating: boolean;
  account: { id: number; name: string; type: "agency" | "solo" } | null;
  plan: Plan | null; plans: Plan[]; aiUsed: number;
  usage: { workspaces: number; seats: number; queue: number; queueLimit: number } | null;
  workspaces: Workspace[];
}
export interface Post { id: number; text: string; networks: string[]; media: string[]; at: number | null; status: Status; by: string | null; byId: number | null; metrics: { reach: number; likes: number } | null; note: string | null; errors: Record<string, string>; external?: boolean; likes?: number; comments?: number; shares?: number }
export interface Message { id: number; network: string; who: string; text: string; reply: string; at: number }
export interface Brand { tone: "friendly" | "professional" | "bold"; offer: string; audience: string; hashtags: string[]; banned: string[]; needApproval: boolean }
export interface Member { id: number; name: string; email: string; role: Role }
export interface Audit { id: number; user: string; action: string; at: number; account?: string | null }
export interface Report { published: number; scheduled: number; pending: number; reach: number; likes: number; messages: number; replied: number; days: { date: string; published: number; reach: number }[] }
export interface PlanDay { day: string; theme: string; idea: string }
export interface SocialConn { id: number; network: string; handle: string; name: string; followers: number; status: string; connectedAt: number }
export interface SocialOverview { driver: string; networks: { network: string; limit: number; connection: SocialConn | null }[] }
export interface Task { id: number; listId: number; title: string; description: string; assigneeId: number | null; assignee: string | null; priority: "low" | "normal" | "high" | "urgent"; labels: string[]; checklist: { text: string; done: boolean }[]; position: number; dueAt: number | null; completedAt: number | null; remindCount: number }
export interface TaskList { id: number; name: string; position: number; isDone: boolean; tasks: Task[] }
export interface BoardMember { id: number; name: string; role: Role; hasPhone: boolean }
export interface WaMessage { id: number; direction: "in" | "out"; chat: string; sender: string | null; body: string; status: string; intent: string | null; taskId: number | null; at: number }
export interface WaOverview { driver: "dummy" | "cloud" | "waha"; groupId: string | null; aiAssistant: boolean; simulate: boolean; members: { id: number; name: string; role: Role; phone: string | null }[]; messages: WaMessage[] }
export interface AdminAccount { id: number; name: string; type: string; plan: string; status: "active" | "suspended"; users: number; workspaces: number; owner: string | null; ownerEmail: string | null; createdAt: number }
