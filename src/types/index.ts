export type UserRole = 'student' | 'staff' | 'admin' | 'super_admin';

export interface UserPermissions {
  allowedServices: string[];
  accessLevel: 'read' | 'write' | 'full';
  canManageNotices?: boolean;
  canManagePolicies?: boolean;
  canManageApplications?: boolean;
  canManageAccess?: boolean;
  canManageAudit?: boolean;
  canManageNotifications?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  email: string;
  avatar: string;
  collegeId: string;
  department: string;
  program?: string;
  yearOrDesignation: string;
  bio: string;
  joinedYear: string;
  phone: string;
  isSuperAdmin?: boolean;
  hasAdminPortalAccess?: boolean;
  permissions?: UserPermissions;
}

export interface ApplicationItem {
  id: string;
  name: string;
  description: string;
  category: 'Academic' | 'Administration' | 'Learning' | 'Library' | 'Examination' | 'Career' | 'Research' | 'Productivity';
  iconName: string;
  ssoEnabled: boolean;
  isFavorite: boolean;
  badgeText?: string;
  url: string;
  highlightColor?: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  organization: string;
  date: string;
  category: 'Hackathon' | 'Academic' | 'Research' | 'Sports' | 'Internship' | 'Certification' | 'Leadership';
  description: string;
  verified: boolean;
  badgeType: string;
  role: UserRole;
  proofUrl?: string;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  isOnline: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  category: 'Academic' | 'Examination' | 'Event' | 'Achievement' | 'System' | 'Notice' | 'Urgent' | 'Info';
  isRead: boolean;
  targetRoles: UserRole[];
  /** Where the notification points to, when the backend set a link. */
  linkUrl?: string;
  /** Raw ISO timestamp from the API – `timestamp` is the human "3h ago" version. */
  createdAt?: string;
  /** Id of the record (a notice) that generated this alert, when the backend
   * stored one. Lets the client tell that the notice behind the alert is gone. */
  sourceId?: string;
}

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  location: string;
  type: 'Lecture' | 'Exam' | 'Deadline' | 'Meeting' | 'Workshop';
  code?: string;
}

export interface StatMetric {
  label: string;
  value: string | number;
  change?: string;
  subtext?: string;
}
