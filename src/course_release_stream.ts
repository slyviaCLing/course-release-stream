import OpenAI from "openai";
import { z } from "zod";

export const releaseRequest = z.object({
  courseTitle: z.string().min(1),
  lessonCount: z.number().int().positive(),
  releaseId: z.string().min(1)
});

export type ReleaseRequest = z.infer<typeof releaseRequest>;
export type ReleaseEvent =
  | { type: "build"; message: string }
  | { type: "diagnostic"; message: string }
  | { type: "release"; message: string };

const client = new OpenAI({
  apiKey: process.env.INFRAI_API_KEY,
  baseURL: "https://api.infrai.cc/v1"
});

export function parseReleaseRequest(body: unknown): ReleaseRequest {
  return releaseRequest.parse(body);
}

export async function* streamCourseRelease(body: unknown): AsyncGenerator<ReleaseEvent> {
  const request = parseReleaseRequest(body);
  yield { type: "build", message: `Preparing ${request.lessonCount} lessons for ${request.courseTitle}.` };

  const completion = await client.chat.completions.create({
    model: "auto",
    stream: true,
    messages: [
      { role: "system", content: "You are a careful course release assistant. Return one concise release note." },
      { role: "user", content: `Course: ${request.courseTitle}; lessons: ${request.lessonCount}.` }
    ]
  });
  let note = "";
  for await (const chunk of completion) {
    note += chunk.choices[0]?.delta?.content ?? "";
  }

  yield { type: "diagnostic", message: note || "Release note generated without additional diagnostics." };
  yield { type: "release", message: `Release ${request.releaseId} is ready for the developer-tools panel.` };
}

export function toSse(event: ReleaseEvent): string {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

if (process.argv[1]?.endsWith("course_release_stream.ts")) {
  const sample = { courseTitle: "Intro to Web Accessibility", lessonCount: 6, releaseId: "release-001" };
  for await (const event of streamCourseRelease(sample)) console.log(toSse(event).trimEnd());
}
