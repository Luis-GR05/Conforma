import "server-only";
import { dataSource } from "../data-source";
import { memoryRepository } from "./memory/memory-repository";
import { supabaseRepository } from "./supabase-repository";
import type { ScanRepository } from "./types";

export type { CreateScanOutcome, ScanListItem, ScanRepository, ScanStatusResult } from "./types";

export function scanRepository(): ScanRepository {
  return dataSource() === "supabase" ? supabaseRepository : memoryRepository;
}
