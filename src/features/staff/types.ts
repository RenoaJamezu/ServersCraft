export type StaffMember = {
  staff_user_id: string;
  username: string;
  role_id: string;
  role_name: string;
  role_description: string | null;
  assigned_at: string;
};

export type ServerRole = {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
};

export type Permission = {
  permission_key: string;
  category: string;
  label: string;
  description: string;
  is_assignable_to_staff: boolean;
};

export type AccountResult = {
  user_id: string;
  username: string;
};
