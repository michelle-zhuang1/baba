import { notFound } from "next/navigation";
import { isValidSecret } from "@/lib/auth";
import { InterviewClient } from "./InterviewClient";

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ secret: string }>;
}) {
  const { secret } = await params;

  if (!isValidSecret(secret, process.env.INTERVIEW_SECRET ?? "")) {
    notFound();
  }

  return <InterviewClient secret={secret} mockMode={process.env.MOCK_AI === "true"} />;
}
