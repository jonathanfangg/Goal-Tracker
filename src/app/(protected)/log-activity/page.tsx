import { GroupAccessPending } from "@/components/group-access-pending";
import { PagePlaceholder } from "@/components/page-placeholder";
import { getApprovedGroupAccess } from "@/server/group-access";

export default async function LogActivityPage() {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return <GroupAccessPending />;
  }

  return (
    <PagePlaceholder
      description="The fast activity logging flow will include goal selection, amount, proof photo, and optional note."
      title="Log Activity"
    />
  );
}
