import type { AppLang, Project, Scene } from '@histomap/core';

export interface ScriptGenerateOptions {
  lang?: AppLang;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface MetaSuggestion {
  title: string;
  description: string;
  hashtags: string[];
}

export interface ScriptProvider {
  readonly id: string;
  readonly name: string;
  generateScript(topic: string, opts?: ScriptGenerateOptions): Promise<Project>;
  reviseScene(scene: Scene, instruction: string, opts?: ScriptGenerateOptions): Promise<Scene>;
  suggestMeta(project: Project, opts?: ScriptGenerateOptions): Promise<MetaSuggestion>;
}
