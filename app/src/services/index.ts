import { config } from '../config';
import type { DetectionService } from './DetectionService';
import { HttpDetectionService } from './HttpDetectionService';
import { MockDetectionService } from './MockDetectionService';

export type { DetectionResult, DetectionService, Frame, Spot } from './DetectionService';

export function createDetectionService(): DetectionService {
  return config.useMock ? new MockDetectionService({ realLayout: config.demoImage }) : new HttpDetectionService(config.apiBaseUrl);
}
