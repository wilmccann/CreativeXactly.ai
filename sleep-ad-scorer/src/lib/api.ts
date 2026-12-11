import { base44 } from "../api/base44Client";
import type { AdvertiserContext, ScoreResult, SleepMetadata } from "../../base44/shared/types.ts";
import type { OasisReply } from "../../base44/shared/oasis.ts";

export type ReviewStatus = "Not sent" | "In review" | "Approved" | "Changes requested" | "Rejected";

export interface CreativeRecord {
  id: string;
  ref: string;
  image_url: string;
  advertiser_name: string;
  product_type: string;
  condition: string;
  sleep_domain: string;
  regulatory_bucket: string;
  context: AdvertiserContext;
  metadata: SleepMetadata;
  result: ScoreResult;
  creative_score: number;
  compliance_verdict: string;
  recommendation: string;
  scored_by: string;
  review_status: ReviewStatus;
  decision_note?: string;
  decided_by?: string;
  oasis_message_id?: string;
  created_date: string;
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

async function invoke<T>(name: string, payload: object): Promise<T> {
  try {
    const res: any = await base44.functions.invoke(name, payload as any);
    return (res?.data ?? res) as T;
  } catch (err: any) {
    const message = err?.response?.data?.error ?? err?.data?.error;
    throw new ApiError(message ?? "Something went wrong. Check your connection and try again.", err?.response?.status ?? err?.status);
  }
}

export interface OasisStatus { hasKey: boolean; connected: boolean; isAdmin: boolean; teammate: string; room: string }

export const score = (imageUrl: string, context: AdvertiserContext, metadata: SleepMetadata) =>
  invoke<{ record: CreativeRecord }>("scoreCreative", { imageUrl, context, metadata }).then((r) => r.record);
export const oasisStatus = () => invoke<OasisStatus>("oasisSetup", {});
export const oasisConnect = () => invoke<OasisStatus>("oasisSetup", { connect: true });
export const oasisSend = (id: string) => invoke<{ record: CreativeRecord }>("oasisSend", { id }).then((r) => r.record);
export const oasisReplies = (id: string) => invoke<{ replies: OasisReply[] }>("oasisReplies", { id }).then((r) => r.replies);
export const decide = (id: string, decision: ReviewStatus, note: string) =>
  invoke<{ record: CreativeRecord; postedToOasis: boolean }>("recordDecision", { id, decision, note }).then((r) => r.record);
export const history = () => (base44.entities as any).CreativeScore.list("-created_date", 100) as Promise<CreativeRecord[]>;
export async function upload(file: File): Promise<string> {
  const { file_url } = await base44.integrations.Core.UploadFile({ file });
  return file_url;
}
