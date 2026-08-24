import { notFound } from "next/navigation";
import { isValidSecret } from "@/lib/auth";
import { getChapters } from "@/lib/db";
import { BookClient } from "./BookClient";

export default async function BookPage({
  params,
}: {
  params: Promise<{ secret: string }>;
}) {
  const { secret } = await params;

  if (!isValidSecret(secret, process.env.BOOK_SECRET ?? "")) {
    notFound();
  }

  const chapters = await getChapters();

  return <BookClient chapters={chapters} />;
}
