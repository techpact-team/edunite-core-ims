import { UserAccount } from "../ims-types";

/**
 * Edunite2Serve personnel roster.
 *
 * Only the provisioned Superadmin account is seeded here so the
 * authenticated Cloud session can be resolved on sign-in. All other
 * staff accounts are created manually through the Superadmin
 * User Management panel and assigned the appropriate role.
 */
export const INITIAL_USERS: UserAccount[] = [
  {
    id: "usr-09",
    employeeId: "E2S-ADMIN-001",
    name: "Yohanes Chepe",
    email: "yohanechepe@gmail.com",
    role: "system_admin",
    departmentId: "dept-ict-mkt",
    jobTitle: "Lead Administrator & Systems Owner",
    position: "Lead Administrator (Superadmin)",
    employmentStatus: "Full-Time Active",
    contractStartDate: "2022-01-15",
    contractEndDate: "2027-01-14",
    phone: "+254 700 999 888",
    address: "", // personal address not yet confirmed — left blank for verification
    leaveBalance: { annual: 21, sick: 10, compassionate: 5, maternityPaternity: 0 },
    acknowledgedPolicyIds: [],
  },
];
