import { GroupAccessPending } from "@/components/group-access-pending";
import { PagePlaceholder } from "@/components/page-placeholder";
import { getApprovedGroupAccess } from "@/server/group-access";

export default async function GoalsPage() {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return <GroupAccessPending />;
  }

  return (
    <PagePlaceholder
      description="Weekly goal creation and management will be added in the goal loop phase."
      title="Goals"
    />
  );
}
