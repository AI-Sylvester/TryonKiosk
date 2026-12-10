import type { Garment, TryOnProviderId } from "../types";

export interface TryOnInferenceInput {
  personImageBuffer: Buffer;
  garment: Garment;
  garmentImageBuffer: Buffer;
}

export interface TryOnInferenceOutput {
  provider: TryOnProviderId;
  modeLabel: string;
  imageBuffer: Buffer;
  elapsedMs: number;
}

export interface TryOnProvider {
  id: TryOnProviderId;
  label: string;
  isConfigured(): boolean;
  run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput>;
}
