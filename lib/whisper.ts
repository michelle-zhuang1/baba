import OpenAI from "openai";
import { isMockAiEnabled, mockTranscription } from "./mock";

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY must be set");
  return new OpenAI({ apiKey });
}

export async function transcribeAudio(audioFile: File): Promise<string> {
  if (isMockAiEnabled()) return mockTranscription();

  const client = getClient();
  const transcription = await client.audio.transcriptions.create({
    file: audioFile,
    model: "whisper-1",
    language: "zh",
  });

  return transcription.text;
}
