import { openai } from "@ai-sdk/openai";
import {
  customProvider,
  extractReasoningMiddleware,
  wrapLanguageModel,
} from "ai";
import { isTestEnvironment } from "../constants";

const THINKING_SUFFIX_REGEX = /-thinking$/;

export const myProvider = isTestEnvironment
  ? (() => {
      const {
        artifactModel,
        chatModel,
        reasoningModel,
        titleModel,
      } = require("./models.mock");
      return customProvider({
        languageModels: {
          "chat-model": chatModel,
          "chat-model-reasoning": reasoningModel,
          "title-model": titleModel,
          "artifact-model": artifactModel,
        },
      });
    })()
  : null;

export function getLanguageModel(modelId: string) {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel(modelId);
  }

  const isReasoningModel =
    modelId.includes("reasoning") || modelId.endsWith("-thinking");

  if (isReasoningModel) {
    const openaiModelId = modelId.replace(THINKING_SUFFIX_REGEX, "").replace("grok", "gpt-4o").replace("claude", "gpt-4o");

    return wrapLanguageModel({
      model: openai(openaiModelId),
      middleware: extractReasoningMiddleware({ tagName: "thinking" }),
    });
  }

  // Map model names to OpenAI equivalents
  const openaiModelId = mapToOpenAIModel(modelId);
  return openai(openaiModelId);
}

function mapToOpenAIModel(modelId: string): string {
  // Map Vercel/xAI/Anthropic models to OpenAI equivalents
  if (modelId.includes("claude")) return "gpt-4-turbo";
  if (modelId.includes("grok")) return "gpt-4-turbo";
  if (modelId.includes("haiku")) return "gpt-3.5-turbo";
  return "gpt-4-turbo"; // default
}

export function getTitleModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("title-model");
  }
  return openai("gpt-3.5-turbo");
}

export function getArtifactModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("artifact-model");
  }
  return openai("gpt-4-turbo");
}
