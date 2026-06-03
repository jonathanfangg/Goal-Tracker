import { GroupAccessPending } from "@/components/group-access-pending";
import { PagePlaceholder } from "@/components/page-placeholder";
import { getApprovedGroupAccess } from "@/server/group-access";

export default async function RecapPage() {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return <GroupAccessPending />;
  }

  return (
    <PagePlaceholder
      description="Weekly completed and missed goal summaries will appear here."
      title="Recap"
    />
  );
}
