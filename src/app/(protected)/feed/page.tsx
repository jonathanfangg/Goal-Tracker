import { GroupAccessPending } from "@/components/group-access-pending";
import { PagePlaceholder } from "@/components/page-placeholder";
import { getApprovedGroupAccess } from "@/server/group-access";

export default async function FeedPage() {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return <GroupAccessPending />;
  }

  return (
    <PagePlaceholder
      description="Recent proof-backed group activity will appear here."
      title="Feed"
    />
  );
}
