import { invokeFn } from './functions.js';

// All AI work happens in the `ai-generate` Edge Function. The server checks plan, premium
// access and monthly limits; the browser never sees an AI key.
export const generateFromTemplate = ({ templateId, info, lang, title }) =>
  invokeFn('ai-generate', { mode: 'template', templateId, info, lang, title });

export const generateFromScratch = ({ prompt, role, style, info, lang }) =>
  invokeFn('ai-generate', { mode: 'scratch', prompt, role, style, info, lang });

export const regenerateSection = ({ portfolioId, section, info, lang, instruction }) =>
  invokeFn('ai-generate', { mode: 'regenerate_section', portfolioId, sectionId: section.type, section, info, lang, instruction });
