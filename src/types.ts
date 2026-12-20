import { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'admin';
export type UserStatus = 'Active' | 'Pending' | 'Suspended';
export type IssueCategory =
  | 'Electrical'
  | 'Water Supply'
  | 'Cleanliness'
  | 'Classroom'
  | 'Laboratory'
  | 'Library'
  | 'Washroom'
  | 'Internet'
  | 'Furniture'
  | 'Other';
export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type IssueStatus = 'Pending' | 'Under Review' | 'In Progress' | 'Resolved';
export type NotificationType = 'info' | 'status' | 'admin' | 'resolved';
export type AdminRequestStatus = 'Pending' | 'Approved' | 'Rejected';
export type ThemeMode = 'light' | 'dark';
export type FontSizeOption = 'small' | 'medium' | 'large';
export type LanguageOption = 'English' | 'Hindi';
export type IssuesPerPageOption = '5' | '10' | '20';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'harshitrathourpk@gmail.com';

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Electrical',
  'Water Supply',
  'Cleanliness',
  'Classroom',
  'Laboratory',
  'Library',
  'Washroom',
  'Internet',
  'Furniture',
  'Other',
];

export const ISSUE_PRIORITIES: IssuePriority[] = ['Low', 'Medium', 'High', 'Critical'];
export const ISSUE_STATUSES: IssueStatus[] = ['Pending', 'Under Review', 'In Progress', 'Resolved'];

export const CAMPUS_BUILDINGS: string[] = [
  'A Block',
  'B Block',
  'C Block',
  'D Block',
  'Central Library',
  'Seminar Hall',
  'Cafeteria',
  'Hostel Block A',
  'Hostel Block B',
  'Laboratory Wing',
  'Other',
];

export const COURSE_OPTIONS: string[] = ['MCA', 'B.Tech', 'BCA', 'MBA', 'M.Tech'];
export const YEAR_OPTIONS: string[] = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export const LIMITS = {
  fullNameMin: 2,
  fullNameMax: 80,
  enrollmentMax: 40,
  courseMax: 40,
  yearMax: 20,
  departmentMax: 60,
  designationMax: 60,
  hostelMax: 80,
  cityMax: 80,
  bioMax: 400,
  emailMax: 120,
  phoneMax: 20,
  titleMin: 3,
  titleMax: 120,
  buildingMax: 60,
  roomMax: 60,
  locationMax: 130,
  descriptionMin: 5,
  descriptionMax: 1200,
  attachmentNameMax: 160,
  adminNoteMax: 500,
  requestNoteMax: 300,
  assignedToMax: 80,
  reasonMin: 5,
  reasonMax: 400,
  eventNoteMax: 400,
  notifTitleMax: 100,
  notifMessageMax: 300,
} as const;

export interface UserProfile {
  uid: string;
  fullName: string;
  initials: string;
  enrollment: string;
  course: string;
  year: string;
  department: string;
  designation: string;
  hostel: string;
  city: string;
  bio: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserPrivateContact {
  uid: string;
  email: string;
  phone: string;
  updatedAt: Timestamp;
}

export interface UserSettings {
  uid: string;
  emailNotify: boolean;
  smsNotify: boolean;
  statusNotify: boolean;
  weeklySummary: boolean;
  showPhone: boolean;
  anonymousReport: boolean;
  theme: ThemeMode;
  fontSize: FontSizeOption;
  language: LanguageOption;
  issuesPerPage: IssuesPerPageOption;
  updatedAt: Timestamp;
}

export const DEFAULT_SETTINGS_VALUES: Omit<UserSettings, 'uid' | 'updatedAt'> = {
  emailNotify: true,
  smsNotify: false,
  statusNotify: true,
  weeklySummary: false,
  showPhone: true,
  anonymousReport: false,
  theme: 'light',
  fontSize: 'medium',
  language: 'English',
  issuesPerPage: '10',
};

export interface AdminRecord {
  uid: string;
  fullName: string;
  staffId: string;
  department: string;
  designation: string;
  createdAt: Timestamp;
}

export interface AdminRequest {
  uid: string;
  fullName: string;
  staffId: string;
  department: string;
  designation: string;
  reason: string;
  status: AdminRequestStatus;
  adminNote: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CampusIssue {
  id: string;
  issueCode: string;
  ownerId: string;
  studentName: string;
  studentInitials: string;
  studentEnrollment: string;
  anonymous: boolean;
  showPhone: boolean;
  title: string;
  category: IssueCategory;
  priority: IssuePriority;
  building: string;
  room: string;
  location: string;
  description: string;
  attachmentName: string;
  status: IssueStatus;
  adminNote: string;
  assignedTo: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface IssueEvent {
  id: string;
  issueId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  status: IssueStatus;
  note: string;
  createdAt: Timestamp;
}

export interface AppNotification {
  id: string;
  userId: string;
  issueId: string;
  issueCode: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: Timestamp;
}

export type AppPage =
  | 'dashboard'
  | 'report'
  | 'my-issues'
  | 'track'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin-request'
  | 'admin';

export type AdminTab = 'overview' | 'issues' | 'users' | 'requests';
