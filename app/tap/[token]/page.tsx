import { PublicTapView } from "@/features/verticals/restaurant";

export default function NfcTapPage({ params }: { params: Promise<{ token: string }> }) {
  return <PublicTapView params={params} />;
}
