import { config } from '../config';
import type { DetectionService } from './DetectionService';
import { HttpDetectionService } from './HttpDetectionService';
import { MockDetectionService } from './MockDetectionService';
import { ParkirDetectionService } from './ParkirDetectionService';

export type { DetectionResult, DetectionService, Frame, Spot } from './DetectionService';

export function createDetectionService(): DetectionService {
  if (config.useMock) return new MockDetectionService({ realLayout: config.demoImage });
  return config.apiFormat === 'standard'
    ? new HttpDetectionService(config.apiBaseUrl)
    : new ParkirDetectionService(config.apiBaseUrl);
}
