import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminRecord,
  AdminRequest,
  AppNotification,
  CampusIssue,
  DEFAULT_SETTINGS_VALUES,
  IssueCategory,
  IssueEvent,
  IssuePriority,
  IssueStatus,
  LIMITS,
  NotificationType,
  UserPrivateContact,
  UserProfile,
  UserRole,
  UserSettings,
  UserStatus,
} from '../types';
import {
  clampString,
  db,
  generateIssueCode,
  getInitials,
  handleFirestoreError,
  OperationType,
} from './firebase';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

// ---------- User Profile & Private Contact ----------

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserContact(uid: string): Promise<UserPrivateContact | null> {
  const path = `users/${uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    return snap.exists() ? (snap.data() as UserPrivateContact) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserSettings(uid: string): Promise<UserSettings | null> {
  const path = `users/${uid}/settings/preferences`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    return snap.exists() ? (snap.data() as UserSettings) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAdminRecord(uid: string): Promise<AdminRecord | null> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() ? (snap.data() as AdminRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerStudentAccount(input: {
  uid: string;
  email: string;
  fullName: string;
  enrollment: string;
  course: string;
  year: string;
  phone: string;
  hostel: string;
  city: string;
  role?: UserRole;
  isNewAdminBootstrap?: boolean;
}): Promise<void> {
  const path = `users/${input.uid}`;
  const fullName = clampString(input.fullName, LIMITS.fullNameMax);
  const batch = writeBatch(db);
  const now = serverTimestamp();

  const role: UserRole = input.isNewAdminBootstrap ? 'admin' : 'student';

  const userRef = doc(db, 'users', input.uid);
  const contactRef = doc(db, 'users', input.uid, 'private', 'contact');
  const settingsRef = doc(db, 'users', input.uid, 'settings', 'preferences');
  const adminRef = doc(db, 'admins', input.uid);

  const [existingUser, existingContact, existingSettings, existingAdmin] = await Promise.all([
    getDoc(userRef),
    getDoc(contactRef),
    getDoc(settingsRef),
    input.isNewAdminBootstrap ? getDoc(adminRef) : Promise.resolve(null),
  ]);

  if (existingUser.exists()) {
    batch.update(userRef, {
      fullName,
      initials: getInitials(fullName),
      enrollment: clampString(input.enrollment, LIMITS.enrollmentMax),
      course: clampString(input.course, LIMITS.courseMax),
      year: clampString(input.year, LIMITS.yearMax),
      department: input.isNewAdminBootstrap
        ? existingUser.data().department || 'Campus Administration'
        : existingUser.data().department || '',
      designation: input.isNewAdminBootstrap
        ? existingUser.data().designation || 'System Administrator'
        : existingUser.data().designation || '',
      hostel: clampString(input.hostel, LIMITS.hostelMax),
      city: clampString(input.city, LIMITS.cityMax),
      bio:
        existingUser.data().bio ||
        (input.isNewAdminBootstrap
          ? 'Campus Care administrator account.'
          : 'Student member at Campus Care.'),
      updatedAt: now,
    });
  } else {
    batch.set(userRef, {
      uid: input.uid,
      fullName,
      initials: getInitials(fullName),
      enrollment: clampString(input.enrollment, LIMITS.enrollmentMax),
      course: clampString(input.course, LIMITS.courseMax),
      year: clampString(input.year, LIMITS.yearMax),
      department: input.isNewAdminBootstrap ? 'Campus Administration' : '',
      designation: input.isNewAdminBootstrap ? 'System Administrator' : '',
      hostel: clampString(input.hostel, LIMITS.hostelMax),
      city: clampString(input.city, LIMITS.cityMax),
      bio: input.isNewAdminBootstrap
        ? 'Campus Care administrator account.'
        : 'Student member at Campus Care.',
      role,
      status: 'Active' as UserStatus,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (existingContact.exists()) {
    batch.update(contactRef, {
      email: clampString(input.email, LIMITS.emailMax),
      phone: clampString(input.phone, LIMITS.phoneMax),
      updatedAt: now,
    });
  } else {
    batch.set(contactRef, {
      uid: input.uid,
      email: clampString(input.email, LIMITS.emailMax),
      phone: clampString(input.phone, LIMITS.phoneMax),
      updatedAt: now,
    });
  }

  if (existingSettings.exists()) {
    batch.update(settingsRef, {
      ...DEFAULT_SETTINGS_VALUES,
      updatedAt: now,
    });
  } else {
    batch.set(settingsRef, {
      uid: input.uid,
      ...DEFAULT_SETTINGS_VALUES,
      updatedAt: now,
    });
  }

  if (input.isNewAdminBootstrap) {
    const staffId = clampString(input.enrollment || 'ADMIN-001', 40);
    if (existingAdmin?.exists()) {
      batch.update(adminRef, {
        fullName,
        staffId,
        department: existingAdmin.data().department || 'Campus Administration',
        designation: existingAdmin.data().designation || 'System Administrator',
      });
    } else {
      batch.set(adminRef, {
        uid: input.uid,
        fullName,
        staffId,
        department: 'Campus Administration',
        designation: 'System Administrator',
        createdAt: now,
      });
    }
  }

  const notifId = makeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: input.uid,
    issueId: '',
    issueCode: '',
    title: 'Welcome to Campus Care',
    message: input.isNewAdminBootstrap
      ? 'Your administrator workspace is ready. Review student issues and manage access requests.'
      : 'Your student account is set up. Report campus issues and track resolution updates here.',
    type: 'info' as NotificationType,
    read: false,
    createdAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureAdminRecordForBootstrap(uid: string, fullName: string, email: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    const existingAdmin = await getDoc(doc(db, 'admins', uid));
    if (!existingAdmin.exists()) {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        fullName: clampString(fullName, LIMITS.fullNameMax),
        staffId: 'ADMIN-001',
        department: 'Campus Administration',
        designation: 'System Administrator',
        createdAt: serverTimestamp(),
      });
    }
    const existingProfile = await getDoc(doc(db, 'users', uid));
    if (existingProfile.exists() && existingProfile.data().role !== 'admin') {
      await updateDoc(doc(db, 'users', uid), {
        role: 'admin',
        status: 'Active',
        department: existingProfile.data().department || 'Campus Administration',
        designation: existingProfile.data().designation || 'System Administrator',
        updatedAt: serverTimestamp(),
      });
    }
    if (existingProfile.exists()) {
      const existingContact = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
      if (!existingContact.exists()) {
        await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
          uid,
          email: clampString(email, LIMITS.emailMax),
          phone: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileAndContact(
  uid: string,
  profileUpdates: {
    fullName: string;
    enrollment: string;
    course: string;
    year: string;
    department: string;
    designation: string;
    hostel: string;
    city: string;
    bio: string;
  },
  phone: string,
  email: string
): Promise<void> {
  const path = `users/${uid}`;
  const fullName = clampString(profileUpdates.fullName, LIMITS.fullNameMax);
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.update(doc(db, 'users', uid), {
    fullName,
    initials: getInitials(fullName),
    enrollment: clampString(profileUpdates.enrollment, LIMITS.enrollmentMax),
    course: clampString(profileUpdates.course, LIMITS.courseMax),
    year: clampString(profileUpdates.year, LIMITS.yearMax),
    department: clampString(profileUpdates.department, LIMITS.departmentMax),
    designation: clampString(profileUpdates.designation, LIMITS.designationMax),
    hostel: clampString(profileUpdates.hostel, LIMITS.hostelMax),
    city: clampString(profileUpdates.city, LIMITS.cityMax),
    bio: clampString(profileUpdates.bio, LIMITS.bioMax),
    updatedAt: now,
  });

  batch.set(
    doc(db, 'users', uid, 'private', 'contact'),
    {
      uid,
      email: clampString(email, LIMITS.emailMax),
      phone: clampString(phone, LIMITS.phoneMax),
      updatedAt: now,
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserSettings(
  uid: string,
  settings: Omit<UserSettings, 'uid' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  try {
    const ref = doc(db, 'users', uid, 'settings', 'preferences');
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...settings,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        ...settings,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Admin Requests ----------

export async function fetchMyAdminRequest(uid: string): Promise<AdminRequest | null> {
  const path = `adminRequests/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'adminRequests', uid));
    return snap.exists() ? (snap.data() as AdminRequest) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitAdminRequest(input: {
  uid: string;
  fullName: string;
  staffId: string;
  department: string;
  designation: string;
  reason: string;
  phone?: string;
  email?: string;
}): Promise<void> {
  const path = `adminRequests/${input.uid}`;
  const ref = doc(db, 'adminRequests', input.uid);
  try {
    const snap = await getDoc(ref);
    const now = serverTimestamp();
    if (snap.exists() && snap.data().status === 'Pending') {
      await updateDoc(ref, {
        fullName: clampString(input.fullName, LIMITS.fullNameMax),
        staffId: clampString(input.staffId, 40),
        department: clampString(input.department, LIMITS.departmentMax),
        designation: clampString(input.designation, LIMITS.designationMax),
        reason: clampString(input.reason, LIMITS.reasonMax),
        updatedAt: now,
      });
    } else {
      await setDoc(ref, {
        uid: input.uid,
        fullName: clampString(input.fullName, LIMITS.fullNameMax),
        staffId: clampString(input.staffId, 40),
        department: clampString(input.department, LIMITS.departmentMax),
        designation: clampString(input.designation, LIMITS.designationMax),
        reason: clampString(input.reason, LIMITS.reasonMax),
        status: 'Pending',
        adminNote: '',
        createdAt: now,
        updatedAt: now,
      });
    }
    if (input.phone !== undefined && input.email) {
      await updateDoc(doc(db, 'users', input.uid, 'private', 'contact'), {
        phone: clampString(input.phone, LIMITS.phoneMax),
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAdminRequests(): Promise<AdminRequest[]> {
  const path = 'adminRequests';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function reviewAdminRequest(
  request: AdminRequest,
  decision: 'Approved' | 'Rejected',
  adminNote: string
): Promise<void> {
  const path = `adminRequests/${request.uid}`;
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.update(doc(db, 'adminRequests', request.uid), {
    status: decision,
    adminNote: clampString(adminNote, LIMITS.requestNoteMax),
    updatedAt: now,
  });

  if (decision === 'Approved') {
    const adminRef = doc(db, 'admins', request.uid);
    const existingAdmin = await getDoc(adminRef);
    if (existingAdmin.exists()) {
      batch.update(adminRef, {
        fullName: clampString(request.fullName, LIMITS.fullNameMax),
        staffId: clampString(request.staffId, 40),
        department: clampString(request.department, LIMITS.departmentMax),
        designation: clampString(request.designation, LIMITS.designationMax),
      });
    } else {
      batch.set(adminRef, {
        uid: request.uid,
        fullName: clampString(request.fullName, LIMITS.fullNameMax),
        staffId: clampString(request.staffId, 40),
        department: clampString(request.department, LIMITS.departmentMax),
        designation: clampString(request.designation, LIMITS.designationMax),
        createdAt: now,
      });
    }
    batch.update(doc(db, 'users', request.uid), {
      role: 'admin',
      status: 'Active',
      department: clampString(request.department, LIMITS.departmentMax),
      designation: clampString(request.designation, LIMITS.designationMax),
      updatedAt: now,
    });
  }

  const notifId = makeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: request.uid,
    issueId: '',
    issueCode: '',
    title: decision === 'Approved' ? 'Admin access approved' : 'Admin access declined',
    message:
      decision === 'Approved'
        ? 'Your administrator request was approved. Switch to Admin Console from the sidebar.'
        : clampString(
            adminNote || 'Your administrator request was reviewed and declined.',
            LIMITS.notifMessageMax
          ),
    type: 'admin' as NotificationType,
    read: false,
    createdAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Issues ----------

export async function listStudentIssues(ownerId: string): Promise<CampusIssue[]> {
  const path = 'issues';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CampusIssue, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllIssuesAdmin(): Promise<CampusIssue[]> {
  const path = 'issues';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CampusIssue, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCampusIssue(input: {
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
  description: string;
  attachmentName: string;
  customCode?: string;
}): Promise<{ id: string; issueCode: string }> {
  const issueId = makeId('issue');
  const issueCode = input.customCode || generateIssueCode();
  const room = clampString(input.room, LIMITS.roomMax);
  const building = clampString(input.building, LIMITS.buildingMax);
  const location = clampString(room ? `${building}, ${room}` : building, LIMITS.locationMax);
  const now = serverTimestamp();

  const batch = writeBatch(db);

  batch.set(doc(db, 'issues', issueId), {
    issueCode,
    ownerId: input.ownerId,
    studentName: clampString(input.anonymous ? 'Anonymous Student' : input.studentName, LIMITS.fullNameMax),
    studentInitials: input.anonymous ? 'AS' : clampString(input.studentInitials || 'ST', 4),
    studentEnrollment: input.anonymous ? '' : clampString(input.studentEnrollment, LIMITS.enrollmentMax),
    anonymous: input.anonymous,
    showPhone: input.showPhone,
    title: clampString(input.title, LIMITS.titleMax),
    category: input.category,
    priority: input.priority,
    building,
    room,
    location,
    description: clampString(input.description, LIMITS.descriptionMax),
    attachmentName: clampString(input.attachmentName, LIMITS.attachmentNameMax),
    status: 'Pending' as IssueStatus,
    adminNote: '',
    assignedTo: '',
    createdAt: now,
    updatedAt: now,
  });

  const eventId = makeId('evt');
  batch.set(doc(db, 'issues', issueId, 'events', eventId), {
    issueId,
    actorId: input.ownerId,
    actorName: clampString(input.anonymous ? 'Anonymous Student' : input.studentName, LIMITS.fullNameMax),
    actorRole: 'student' as UserRole,
    status: 'Pending' as IssueStatus,
    note: 'Complaint submitted and queued for administrator review.',
    createdAt: now,
  });

  const notifId = makeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: input.ownerId,
    issueId,
    issueCode,
    title: `Complaint ${issueCode} submitted`,
    message: clampString(`"${input.title}" is now pending review.`, LIMITS.notifMessageMax),
    type: 'info' as NotificationType,
    read: false,
    createdAt: now,
  });

  try {
    await batch.commit();
    return { id: issueId, issueCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `issues/${issueId}`);
  }
}

export async function updateIssueByStudent(
  issueId: string,
  updates: {
    title: string;
    category: IssueCategory;
    priority: IssuePriority;
    building: string;
    room: string;
    description: string;
    attachmentName: string;
    anonymous: boolean;
    showPhone: boolean;
  }
): Promise<void> {
  const path = `issues/${issueId}`;
  const room = clampString(updates.room, LIMITS.roomMax);
  const building = clampString(updates.building, LIMITS.buildingMax);
  const location = clampString(room ? `${building}, ${room}` : building, LIMITS.locationMax);
  try {
    await updateDoc(doc(db, 'issues', issueId), {
      title: clampString(updates.title, LIMITS.titleMax),
      category: updates.category,
      priority: updates.priority,
      building,
      room,
      location,
      description: clampString(updates.description, LIMITS.descriptionMax),
      attachmentName: clampString(updates.attachmentName, LIMITS.attachmentNameMax),
      anonymous: updates.anonymous,
      showPhone: updates.showPhone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateIssueByAdmin(
  issue: CampusIssue,
  adminUser: UserProfile,
  updates: {
    status: IssueStatus;
    priority: IssuePriority;
    assignedTo: string;
    adminNote: string;
  }
): Promise<void> {
  const path = `issues/${issue.id}`;
  const batch = writeBatch(db);
  const now = serverTimestamp();
  const note = clampString(updates.adminNote, LIMITS.adminNoteMax);
  const assignedTo = clampString(updates.assignedTo, LIMITS.assignedToMax);

  batch.update(doc(db, 'issues', issue.id), {
    status: updates.status,
    priority: updates.priority,
    assignedTo,
    adminNote: note,
    updatedAt: now,
  });

  const eventNote =
    note ||
    (assignedTo
      ? `Status set to ${updates.status}. Assigned to ${assignedTo}.`
      : `Status updated to ${updates.status}.`);

  const eventId = makeId('evt');
  batch.set(doc(db, 'issues', issue.id, 'events', eventId), {
    issueId: issue.id,
    actorId: adminUser.uid,
    actorName: clampString(adminUser.fullName, LIMITS.fullNameMax),
    actorRole: 'admin' as UserRole,
    status: updates.status,
    note: clampString(eventNote, LIMITS.eventNoteMax),
    createdAt: now,
  });

  const notifId = makeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: issue.ownerId,
    issueId: issue.id,
    issueCode: issue.issueCode,
    title:
      updates.status === 'Resolved'
        ? `${issue.issueCode} resolved`
        : `${issue.issueCode} marked ${updates.status}`,
    message: clampString(eventNote, LIMITS.notifMessageMax),
    type: updates.status === 'Resolved' ? 'resolved' : 'status',
    read: false,
    createdAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCampusIssue(issueId: string): Promise<void> {
  const path = `issues/${issueId}`;
  try {
    await deleteDoc(doc(db, 'issues', issueId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchIssueEvents(issueId: string): Promise<IssueEvent[]> {
  const path = `issues/${issueId}/events`;
  try {
    const q = query(collection(db, 'issues', issueId, 'events'), orderBy('createdAt', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IssueEvent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------- Notifications ----------

export async function listUserNotifications(userId: string): Promise<AppNotification[]> {
  const path = 'notifications';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(items: AppNotification[]): Promise<void> {
  const unread = items.filter((n) => !n.read).slice(0, 40);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((n) => batch.update(doc(db, 'notifications', n.id), { read: true }));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotification(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Users Directory (Admin) ----------

export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserStatusByAdmin(uid: string, status: UserStatus): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Explicit One-Time Sample Data Seeding ----------

export async function seedSampleIssuesForUser(profile: UserProfile): Promise<void> {
  const samples: Array<{
    issueCode: string;
    title: string;
    category: IssueCategory;
    priority: IssuePriority;
    building: string;
    room: string;
    description: string;
  }> = [
    {
      issueCode: 'CC-1001',
      title: 'Wi-Fi disconnecting on Library 2nd floor',
      category: 'Internet',
      priority: 'High',
      building: 'Central Library',
      room: '2nd Floor',
      description: 'The campus Wi-Fi network drops every few minutes near the reading desks on the second floor.',
    },
    {
      issueCode: 'CC-1002',
      title: 'Broken chair in Classroom 204',
      category: 'Furniture',
      priority: 'Medium',
      building: 'B Block',
      room: 'Room 204',
      description: 'A student chair in the third row has a broken backrest support and needs replacement.',
    },
    {
      issueCode: 'CC-1003',
      title: 'Water leakage near ground floor washroom',
      category: 'Water Supply',
      priority: 'Critical',
      building: 'Hostel Block A',
      room: 'Ground Floor',
      description: 'Water is continuously leaking from a pipe outside the washroom entrance making the floor slippery.',
    },
    {
      issueCode: 'CC-1004',
      title: 'Projector not powering on in Seminar Hall',
      category: 'Electrical',
      priority: 'High',
      building: 'Seminar Hall',
      room: 'Hall 1',
      description: 'The ceiling projector shows no standby indicator light when switched on from the podium panel.',
    },
    {
      issueCode: 'CC-1005',
      title: 'Overflowing dustbin outside cafeteria',
      category: 'Cleanliness',
      priority: 'Low',
      building: 'Cafeteria',
      room: 'Main Entrance',
      description: 'The waste bin near the cafeteria exit has been full since yesterday afternoon.',
    },
  ];

  const batch = writeBatch(db);
  const now = serverTimestamp();

  samples.forEach((sample, index) => {
    const issueId = makeId(`seed${index}`);
    const location = `${sample.building}, ${sample.room}`;
    batch.set(doc(db, 'issues', issueId), {
      issueCode: sample.issueCode,
      ownerId: profile.uid,
      studentName: profile.fullName,
      studentInitials: profile.initials,
      studentEnrollment: profile.enrollment,
      anonymous: false,
      showPhone: true,
      title: sample.title,
      category: sample.category,
      priority: sample.priority,
      building: sample.building,
      room: sample.room,
      location,
      description: sample.description,
      attachmentName: '',
      status: 'Pending' as IssueStatus,
      adminNote: '',
      assignedTo: '',
      createdAt: now,
      updatedAt: now,
    });

    const eventId = makeId(`ev${index}`);
    batch.set(doc(db, 'issues', issueId, 'events', eventId), {
      issueId,
      actorId: profile.uid,
      actorName: profile.fullName,
      actorRole: 'student' as UserRole,
      status: 'Pending' as IssueStatus,
      note: 'Complaint submitted and queued for administrator review.',
      createdAt: now,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'issues');
  }
}

export function isTimestamp(value: unknown): value is Timestamp {
  return value instanceof Timestamp;
}
