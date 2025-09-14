export enum Severity {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical',
}

export interface AnalysisResult {
  damageAssessment: string;
  severity: Severity;
  actionableGuidance: string[];
  beforeImagePrompt: string;
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}