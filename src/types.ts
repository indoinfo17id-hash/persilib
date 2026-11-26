export type UserRole = 'member' | 'admin';

export interface LibraryUser {
  id: string;
  name: string;
  email: string;
  memberCode: string;
  role: UserRole;
  department: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  year: number;
  isbn: string;
  pages: number;
  coverUrl: string;
  accentColor: string;
  description: string;
  pdfFilename: string;
  fileSizeBytes: number;
  totalCopies: number;
  availableCopies: number;
  createdAt: string;
}

export type LoanStatus = 'active' | 'overdue' | 'returned';

export interface Loan {
  id: string;
  bookId: string;
  userId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  status: LoanStatus;
  lastPageRead: number;
  reminderSentAt: string | null;
  reminderCount: number;
}

export type NotificationType =
  | 'overdue'
  | 'due_soon'
  | 'borrowed'
  | 'returned'
  | 'admin_reminder';

export interface LibraryNotification {
  id: string;
  userId: string;
  loanId: string | null;
  bookId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface LibraryStats {
  totalBooks: number;
  totalCopies: number;
  activeLoans: number;
  overdueLoans: number;
  totalRemindersSent: number;
  unreadNotifications: number;
}

export interface BootstrapResponse {
  users: LibraryUser[];
  currentUser: LibraryUser;
  books: Book[];
  loans: Loan[];
  notifications: LibraryNotification[];
  stats: LibraryStats;
}
