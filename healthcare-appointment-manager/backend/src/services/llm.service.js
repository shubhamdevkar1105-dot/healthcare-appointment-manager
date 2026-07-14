// const axios = require('axios');
// const env = require('../config/env');
// const logger = require('../config/logger');

// /**
//  * Calls OpenAI's chat completions endpoint and requests strict JSON output.
//  */
// async function callOpenAI(systemPrompt, userPrompt) {
//   const OpenAI = require('openai');
//   const client = new OpenAI({ apiKey: env.llm.openaiApiKey });

//   const completion = await client.chat.completions.create({
//     model: env.llm.openaiModel,
//     messages: [
//       { role: 'system', content: systemPrompt },
//       { role: 'user', content: userPrompt },
//     ],
//     response_format: { type: 'json_object' },
//     temperature: 0.3,
//   });

//   return completion.choices[0].message.content;
// }

// /**
//  * Calls Google's Gemini API as a fallback provider when configured.
//  */
// async function callGemini(systemPrompt, userPrompt) {
//   const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.llm.geminiModel}:generateContent?key=${env.llm.geminiApiKey}`;

//   const response = await axios.post(url, {
//     contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
//     generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
//   });

//   return response.data.candidates[0].content.parts[0].text;
// }

// /**
//  * Provider-agnostic entry point. Tries the configured provider; if it fails
//  * and a fallback provider is configured, retries once with the fallback.
//  */
// async function generateJson(systemPrompt, userPrompt) {
//   const primary = env.llm.provider === 'gemini' ? callGemini : callOpenAI;
//   const fallback = env.llm.provider === 'gemini' ? callOpenAI : callGemini;

//   try {
//     const raw = await primary(systemPrompt, userPrompt);
//     return JSON.parse(raw);
//   } catch (err) {
//     logger.warn('Primary LLM provider failed, attempting fallback', { error: err.message });
//     try {
//       const raw = await fallback(systemPrompt, userPrompt);
//       return JSON.parse(raw);
//     } catch (fallbackErr) {
//       logger.error('LLM generation failed on both providers', { error: fallbackErr.message });
//       throw fallbackErr;
//     }
//   }
// }

// /**
//  * Pre-appointment: given the patient's free-text symptoms, generate a
//  * chief complaint, urgency level, and up to 3 clarifying follow-up questions.
//  */
// async function generatePreAppointmentSummary(symptomsText) {
//   const systemPrompt = `You are a clinical intake assistant. Given a patient's described symptoms,
// respond ONLY with a JSON object of this exact shape:
// {
//   "chiefComplaint": "one concise sentence summarizing the primary complaint",
//   "urgency": "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY",
//   "followUpQuestions": ["question1", "question2", "question3"]
// }
// Do not provide a diagnosis or treatment advice. Flag "EMERGENCY" only for symptoms suggesting
// immediate life-threatening danger (e.g. chest pain, difficulty breathing, severe bleeding).`;

//   try {
//     const result = await generateJson(systemPrompt, `Patient symptoms: ${symptomsText}`);
//     return {
//       chiefComplaint: result.chiefComplaint || null,
//       urgency: result.urgency || 'LOW',
//       followUpQuestions: Array.isArray(result.followUpQuestions)
//         ? result.followUpQuestions.slice(0, 3)
//         : [],
//       rawModelResponse: result,
//     };
//   } catch (err) {
//     // Never block appointment booking on an LLM failure — degrade gracefully.
//     logger.error('Failed to generate pre-appointment summary', { error: err.message });
//     return {
//       chiefComplaint: null,
//       urgency: 'LOW',
//       followUpQuestions: [],
//       rawModelResponse: null,
//     };
//   }
// }

// /**
//  * Post-consultation: convert the doctor's clinical notes into a
//  * plain-language explanation for the patient.
//  */
// async function generatePatientFriendlySummary(consultationNotes, prescriptions) {
//   const systemPrompt = `You are a medical communicator who explains clinical notes to patients in
// simple, warm, non-alarming language at an 8th-grade reading level. Respond ONLY with a JSON object:
// { "patientSummary": "the plain-language explanation, 3-6 sentences" }
// Do not invent any information not present in the notes or prescriptions provided.`;

//   const userPrompt = `Consultation notes: ${consultationNotes}
// Prescriptions: ${JSON.stringify(prescriptions || [])}`;

//   try {
//     const result = await generateJson(systemPrompt, userPrompt);
//     return { patientSummary: result.patientSummary || null, rawModelResponse: result };
//   } catch (err) {
//     logger.error('Failed to generate patient-friendly summary', { error: err.message });
//     return { patientSummary: null, rawModelResponse: null };
//   }
// }

// module.exports = { generatePreAppointmentSummary, generatePatientFriendlySummary };


const axios = require('axios');
const env = require('../config/env');
const logger = require('../config/logger');

/**
 * Calls OpenAI's chat completions endpoint and requests strict JSON output.
 */
async function callOpenAI(systemPrompt, userPrompt) {
  const OpenAI = require('openai');
  const client = new OpenAI({ apiKey: env.llm.openaiApiKey });

  const completion = await client.chat.completions.create({
    model: env.llm.openaiModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return completion.choices[0].message.content;
}

/**
 * Calls Groq's OpenAI-compatible chat completions endpoint.
 * Groq is used here as a free/low-cost alternative to OpenAI — same SDK,
 * just pointed at Groq's base URL with a Groq API key and model.
 */
async function callGroq(systemPrompt, userPrompt) {
  const OpenAI = require('openai');
  const client = new OpenAI({
    apiKey: env.llm.groqApiKey,
    baseURL: 'https://api.groq.com/openai/v1',
  });

  const completion = await client.chat.completions.create({
    model: env.llm.groqModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  return completion.choices[0].message.content;
}

/**
 * Calls Google's Gemini API as a fallback provider when configured.
 */
async function callGemini(systemPrompt, userPrompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.llm.geminiModel}:generateContent?key=${env.llm.geminiApiKey}`;

  const response = await axios.post(url, {
    contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
    generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
  });

  return response.data.candidates[0].content.parts[0].text;
}

const PROVIDERS = {
  openai: callOpenAI,
  gemini: callGemini,
  groq: callGroq,
};

/**
 * Provider-agnostic entry point. Tries the configured provider; if it fails,
 * retries once with OpenAI as a fallback (unless OpenAI is already the
 * configured provider, in which case Gemini is used as the fallback).
 */
async function generateJson(systemPrompt, userPrompt) {
  const primary = PROVIDERS[env.llm.provider] || callOpenAI;
  const fallback = env.llm.provider === 'openai' ? callGemini : callOpenAI;

  try {
    const raw = await primary(systemPrompt, userPrompt);
    return JSON.parse(raw);
  } catch (err) {
    logger.warn('Primary LLM provider failed, attempting fallback', { error: err.message });
    try {
      const raw = await fallback(systemPrompt, userPrompt);
      return JSON.parse(raw);
    } catch (fallbackErr) {
      logger.error('LLM generation failed on both providers', { error: fallbackErr.message });
      throw fallbackErr;
    }
  }
}

/**
 * Pre-appointment: given the patient's free-text symptoms, generate a
 * chief complaint, urgency level, and up to 3 clarifying follow-up questions.
 */
async function generatePreAppointmentSummary(symptomsText) {
  const systemPrompt = `You are a clinical intake assistant. Given a patient's described symptoms,
respond ONLY with a JSON object of this exact shape:
{
  "chiefComplaint": "one concise sentence summarizing the primary complaint",
  "urgency": "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY",
  "followUpQuestions": ["question1", "question2", "question3"]
}
Do not provide a diagnosis or treatment advice. Flag "EMERGENCY" only for symptoms suggesting
immediate life-threatening danger (e.g. chest pain, difficulty breathing, severe bleeding).`;

  try {
    const result = await generateJson(systemPrompt, `Patient symptoms: ${symptomsText}`);
    return {
      chiefComplaint: result.chiefComplaint || null,
      urgency: result.urgency || 'LOW',
      followUpQuestions: Array.isArray(result.followUpQuestions)
        ? result.followUpQuestions.slice(0, 3)
        : [],
      rawModelResponse: result,
    };
  } catch (err) {
    // Never block appointment booking on an LLM failure — degrade gracefully.
    logger.error('Failed to generate pre-appointment summary', { error: err.message });
    return {
      chiefComplaint: null,
      urgency: 'LOW',
      followUpQuestions: [],
      rawModelResponse: null,
    };
  }
}

/**
 * Post-consultation: convert the doctor's clinical notes into a
 * plain-language explanation for the patient.
 */
async function generatePatientFriendlySummary(consultationNotes, prescriptions) {
  const systemPrompt = `You are a medical communicator who explains clinical notes to patients in
simple, warm, non-alarming language at an 8th-grade reading level. Respond ONLY with a JSON object:
{ "patientSummary": "the plain-language explanation, 3-6 sentences" }
Do not invent any information not present in the notes or prescriptions provided.`;

  const userPrompt = `Consultation notes: ${consultationNotes}
Prescriptions: ${JSON.stringify(prescriptions || [])}`;

  try {
    const result = await generateJson(systemPrompt, userPrompt);
    return { patientSummary: result.patientSummary || null, rawModelResponse: result };
  } catch (err) {
    logger.error('Failed to generate patient-friendly summary', { error: err.message });
    return { patientSummary: null, rawModelResponse: null };
  }
}

module.exports = { generatePreAppointmentSummary, generatePatientFriendlySummary };