import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { Db } from "@crm/db";
import { readAgentModel } from "@crm/db/settings";
import type { EveLanguageModel } from "eve";

// Manifest (https://app.manifest.build) — an OpenAI-compatible gateway.
// The research agent's LLM runs on the "auto" model through this endpoint.
// Give the provider its own name (not "openai") so eve does not attach the
// OpenAI web_search tool, which the endpoint rejects.
const manifest = createOpenAICompatible({
	name: "manifest",
	baseURL: "https://app.manifest.build/v1",
	apiKey: process.env.MANIFEST_API_KEY,
	includeUsage: true,
});

export interface ModelSelection {
	model: EveLanguageModel;
	modelContextWindowTokens: number;
}

export async function selectedModel(_db?: Db): Promise<ModelSelection> {
	const contextWindowTokens =
		process.env.MANIFEST_MODEL_CONTEXT_WINDOW != null
			? Number(process.env.MANIFEST_MODEL_CONTEXT_WINDOW)
			: 1_000_000;

	// A per-session/model id and context window can still be read from the
	// DB setting when one is stored; the model object always routes through
	// the Manifest endpoint.
	let id = "auto";
	try {
		if (_db) {
			const setting = await readAgentModel(_db);
			if (setting.id) id = setting.id;
		}
	} catch (error) {
		console.error(
			`[agent] could not read the configured model, using auto: ${
				error instanceof Error ? error.message : String(error)
			}`,
		);
	}

	return {
		model: manifest(id),
		modelContextWindowTokens: contextWindowTokens,
	};
}
