import { notFound } from "next/navigation";
import FotoCropperPreviewClient from "@/components/dev/foto-cropper-preview-client";

export default async function AiuvlDevFotoCropperPage() {
  if (process.env.ENVIRONMENT !== "local") notFound();

  return <FotoCropperPreviewClient />;
}
