import { mockRags } from "../mocks";
import type { Rag } from "../types";
import { USE_MOCK, apiFetch } from "./client";

export interface CreateRagInput {
  name: string;
  documents: string[];
  embeddingModel: string;
  repo: string;
}

export async function getRags(): Promise<Rag[]> {
  if (USE_MOCK) return mockRags;
  return apiFetch<Rag[]>("/rags");
}

export async function getRag(id: string): Promise<Rag | null> {
  if (USE_MOCK) return mockRags.find((r) => r.id === id) ?? null;
  return apiFetch<Rag>(`/rags/${id}`);
}

export async function createRag(input: CreateRagInput): Promise<Rag> {
  if (USE_MOCK) {
    return {
      id: `rag_${Date.now()}`,
      name: input.name,
      repo: input.repo,
      embeddingModel: input.embeddingModel,
      documentCount: input.documents.length,
      status: "open",
      createdAt: new Date().toISOString(),
    };
  }
  return apiFetch<Rag>("/rags", { method: "POST", body: JSON.stringify(input) });
}
