import { describe, expect, it } from "vitest";

import {
  type ApprovedGroupMembershipRow,
  toGroupAccess
} from "@/server/group-access";

const approvedMembership: ApprovedGroupMembershipRow = {
  group_id: "00000000-0000-4000-8000-000000000001",
  groups: {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Accountability Group"
  },
  id: "membership-id",
  role: "member",
  status: "approved"
};

describe("toGroupAccess", () => {
  it("returns approved access for an approved membership with a visible group", () => {
    expect(toGroupAccess(approvedMembership)).toEqual({
      group: {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Accountability Group"
      },
      membershipId: "membership-id",
      role: "member",
      status: "approved"
    });
  });

  it("returns pending access when no approved membership exists", () => {
    expect(toGroupAccess(null)).toEqual({
      status: "pending"
    });
  });

  it("returns pending access for inactive memberships", () => {
    expect(
      toGroupAccess({
        ...approvedMembership,
        status: "inactive"
      })
    ).toEqual({
      status: "pending"
    });
  });

  it("returns pending access when the group row is not visible", () => {
    expect(
      toGroupAccess({
        ...approvedMembership,
        groups: null
      })
    ).toEqual({
      status: "pending"
    });
  });
});
