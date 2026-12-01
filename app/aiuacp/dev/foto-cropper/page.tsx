import { notFound } from "next/navigation";
import FotoCropperPreviewClient from "@/components/dev/foto-cropper-preview-client";

export default async function AiuacpDevFotoCropperPage() {
  if (process.env.ENVIRONMENT !== "local") notFound();

  return <FotoCropperPreviewClient />;
}
