/**
 * Centralized API Slice for Ugbekun 2.0
 * Define the Base URL and manage all endpoints and fetch requests in one place.
 */

import { showSystemStatus, resolveHttpStatus } from './systemStatus';

const getBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // Same-origin proxy so the httpOnly session cookie is sent and never read by JS.
    return '/api/proxy';
  }

  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  }

  return 'https://ugbekunsmp-backend.onrender.com/api';
};

export const BASE_URL = getBaseUrl();

// 2. Centralized Endpoints Catalog
export const endpoints = {
  auth: {
    login: typeof window !== 'undefined' ? '/api/auth/login' : `${BASE_URL}/auth/login`,
    logout: typeof window !== 'undefined' ? '/api/auth/logout' : `${BASE_URL}/auth/logout`,
    register: `${BASE_URL}/auth/register`,
    me: typeof window !== 'undefined' ? '/api/auth/me' : `${BASE_URL}/auth/me`,
    refresh: typeof window !== 'undefined' ? '/api/auth/refresh' : `${BASE_URL}/auth/refresh`,
    forgotPassword: `${BASE_URL}/auth/forgot-password`,
    verifyResetToken: `${BASE_URL}/auth/verify-reset-token`,
    resetPassword: `${BASE_URL}/auth/reset-password`,
  },
  public: {
    branding: `${BASE_URL}/public/tenant/branding`,
    homepage: `${BASE_URL}/public/tenant/homepage`,
    schools: `${BASE_URL}/public/tenant/schools`,
    schoolInfo: `${BASE_URL}/public/tenant/school-info`,
    resolveDomain: `${BASE_URL}/public/tenant/resolve-domain`,
  },
  health: `${BASE_URL}/health`,
  onboarding: {
    plans: `${BASE_URL}/onboarding/plans`,
    planSummary: (slug: string) => `${BASE_URL}/onboarding/plans/${slug}/summary`,
    register: `${BASE_URL}/onboarding/register`,
  },
  superadmin: {
    stats: `${BASE_URL}/superadmin/stats`,
    branches: `${BASE_URL}/superadmin/branches`,
    addBranch: `${BASE_URL}/superadmin/branches`,
    branch: (id: number) => `${BASE_URL}/superadmin/branches/${id}`,
    toggleBranchStatus: (id: number) => `${BASE_URL}/superadmin/branches/${id}/toggle-status`,
    branchLandingPage: (branchId: number | string) => `${BASE_URL}/superadmin/branches/${branchId}/landing-page`,
    uploadLandingPageMedia: (branchId: number | string) => `${BASE_URL}/superadmin/branches/${branchId}/landing-page/upload-media`,
    domains: `${BASE_URL}/superadmin/domains`,
    updateDomain: (branchId: number | string) => `${BASE_URL}/superadmin/domains/${branchId}`,
    forceActivateDomain: (branchId: number | string) => `${BASE_URL}/superadmin/domains/${branchId}/force-activate`,
    verifyDomainDns: (branchId: number | string) => `${BASE_URL}/superadmin/domains/${branchId}/verify-dns`,
    exportCsv: `${BASE_URL}/superadmin/branches/export.csv`,
    exportPdf: `${BASE_URL}/superadmin/branches/export.pdf`,
    sessions: `${BASE_URL}/superadmin/sessions`,
    setActiveSession: `${BASE_URL}/superadmin/sessions/active`,
    subscriptions: `${BASE_URL}/superadmin/subscriptions`,
    renewSubscription: (id: number) => `${BASE_URL}/superadmin/branches/${id}/renew-subscription`,
    extendSubscription: (id: number) => `${BASE_URL}/superadmin/branches/${id}/extend-subscription`,
    analytics: `${BASE_URL}/superadmin/analytics`,
    revenueAnalytics: (params?: { sessionId?: number | string; branchId?: number | string; period?: string }) => {
      const searchParams = new URLSearchParams()
      if (params?.sessionId) searchParams.append('sessionId', String(params.sessionId))
      if (params?.branchId) searchParams.append('branchId', String(params.branchId))
      if (params?.period) searchParams.append('period', params.period)
      const qs = searchParams.toString()
      return `${BASE_URL}/superadmin/revenue-analytics${qs ? `?${qs}` : ''}`
    },
    revenueExportCsv: (params?: { sessionId?: number | string; branchId?: number | string; period?: string }) => {
      const searchParams = new URLSearchParams()
      if (params?.sessionId) searchParams.append('sessionId', String(params.sessionId))
      if (params?.branchId) searchParams.append('branchId', String(params.branchId))
      if (params?.period) searchParams.append('period', params.period)
      const qs = searchParams.toString()
      return `${BASE_URL}/superadmin/revenue-analytics/export/csv${qs ? `?${qs}` : ''}`
    },
    revenueExportPdf: (params?: { sessionId?: number | string; branchId?: number | string; period?: string }) => {
      const searchParams = new URLSearchParams()
      if (params?.sessionId) searchParams.append('sessionId', String(params.sessionId))
      if (params?.branchId) searchParams.append('branchId', String(params.branchId))
      if (params?.period) searchParams.append('period', params.period)
      const qs = searchParams.toString()
      return `${BASE_URL}/superadmin/revenue-analytics/export/pdf${qs ? `?${qs}` : ''}`
    },
    platform: `${BASE_URL}/superadmin/platform`,
    platformApiKeys: `${BASE_URL}/superadmin/platform/api-keys`,
    platformApiKey: (id: number | string) => `${BASE_URL}/superadmin/platform/api-keys/${id}`,
    platformWebhooks: `${BASE_URL}/superadmin/platform/webhooks`,
    platformWebhook: (id: number | string) => `${BASE_URL}/superadmin/platform/webhooks/${id}`,
    testPlatformWebhook: (id: number | string) => `${BASE_URL}/superadmin/platform/webhooks/${id}/test`,
    platformBackups: `${BASE_URL}/superadmin/platform/backups`,
    restorePlatformBackup: (id: number | string) => `${BASE_URL}/superadmin/platform/backups/${id}/restore`,
    platformBackup: (id: number | string) => `${BASE_URL}/superadmin/platform/backups/${id}`,
    platformAuditLogs: `${BASE_URL}/superadmin/platform/audit-logs`,
    platformAuditLog: (id: number | string) => `${BASE_URL}/superadmin/platform/audit-logs/${id}`,
    systemLogs: (params?: { type?: string; lines?: number; search?: string }) => {
      const sp = new URLSearchParams()
      if (params?.type) sp.append('type', params.type)
      if (params?.lines) sp.append('lines', String(params.lines))
      if (params?.search) sp.append('search', params.search)
      const qs = sp.toString()
      return `${BASE_URL}/superadmin/system/logs${qs ? `?${qs}` : ''}`
    },
  },
  admin: {
    stats: `${BASE_URL}/admin/stats`,
    studentsParents: `${BASE_URL}/admin/students-parents`,
    deleteParent: (id: number | string) => `${BASE_URL}/admin/parents/${id}`,
    updateParent: (id: number | string) => `${BASE_URL}/admin/parents/${id}`,
    attachStudentToParent: (id: number | string) => `${BASE_URL}/admin/parents/${id}/attach-student`,
    detachStudentFromParent: (id: number | string) => `${BASE_URL}/admin/parents/${id}/detach-student`,
    reassignStudentParent: (id: number | string) => `${BASE_URL}/admin/parents/${id}/reassign-student`,
    parentMessages: (parentId: number | string) => `${BASE_URL}/admin/parents/${parentId}/messages`,
    sendParentMessage: (parentId: number | string) => `${BASE_URL}/admin/parents/${parentId}/messages`,
    updateParentMessage: (messageId: number | string) => `${BASE_URL}/admin/parent-messages/${messageId}`,
    deleteParentMessage: (messageId: number | string) => `${BASE_URL}/admin/parent-messages/${messageId}`,
    sendParentBroadcast: `${BASE_URL}/admin/parents/broadcast`,
    teachersStaff: `${BASE_URL}/admin/teachers-staff`,
    classesSections: `${BASE_URL}/admin/classes-sections`,
    classroomStudents: (classId: number, sectionId: number) => `${BASE_URL}/admin/classroom-students?classId=${classId}&sectionId=${sectionId}`,
    removeStudentEnrollment: `${BASE_URL}/admin/classrooms/remove-student-enrollment`,
    classes: `${BASE_URL}/admin/classes`,
    classDetail: (id: number | string, force?: boolean) =>
      `${BASE_URL}/admin/classes/${id}${force ? '?force=true' : ''}`,
    seedClassPreset: `${BASE_URL}/admin/classes/seed-preset`,
    toggleEcdClass: `${BASE_URL}/admin/classes/toggle-ecd`,
    toggleClassUsesScores: `${BASE_URL}/admin/classes/toggle-uses-scores`,
    sections: `${BASE_URL}/admin/sections`,
    sectionDetail: (id: number | string) => `${BASE_URL}/admin/sections/${id}`,
    allocateSections: `${BASE_URL}/admin/classes/allocate-sections`,
    subjects: `${BASE_URL}/admin/subjects`,
    subjectDetail: (id: number | string) => `${BASE_URL}/admin/subjects/${id}`,
    assignSubject: `${BASE_URL}/admin/subjects/assign`,
    assignSubjectBulk: `${BASE_URL}/admin/subjects/assign-bulk`,
    deleteSubjectAssign: (id: number | string) => `${BASE_URL}/admin/subjects/assign/${id}`,
    classAcademicOverview: (classId: number | string, sectionId?: number | string) =>
      `${BASE_URL}/admin/classes/${classId}/academic-overview${sectionId ? `?sectionId=${sectionId}` : ''}`,
    allocateClassSubjects: (classId: number | string) => `${BASE_URL}/admin/classes/${classId}/allocate-subjects`,
    assignClassTeacher: (classId: number | string) => `${BASE_URL}/admin/classes/${classId}/class-teacher`,
    removeClassTeacher: (classId: number | string, sectionId?: number | string) =>
      `${BASE_URL}/admin/classes/${classId}/class-teacher${sectionId ? `?sectionId=${sectionId}` : ''}`,
    assignSubjectTeacher: (classId: number | string) => `${BASE_URL}/admin/classes/${classId}/assign-subject-teacher`,
    removeSubjectTeacher: (classId: number | string) => `${BASE_URL}/admin/classes/${classId}/remove-subject-teacher`,
    exams: `${BASE_URL}/admin/exams`,
    examDetail: (id: number | string) => `${BASE_URL}/admin/exams/${id}`,
    examSetups: `${BASE_URL}/admin/academics/exam-setup`,
    activeExamSetup: `${BASE_URL}/admin/academics/exam-setup/active`,
    examSetupDetail: (id: number | string) => `${BASE_URL}/admin/academics/exam-setup/${id}`,
    onboardStudent: `${BASE_URL}/admin/students/onboard`,
    searchParents: (query: string) => `${BASE_URL}/admin/parents/search?query=${encodeURIComponent(query)}`,
    uploadStudentPhoto: (id: number) => `${BASE_URL}/admin/students/${id}/upload-photo`,
    uploadParentPhoto: (id: number) => `${BASE_URL}/admin/parents/${id}/upload-photo`,
    importStudentsBulk: `${BASE_URL}/admin/students/import-bulk`,
    exportClassLoginSlipsPdf: (classId: number | string, sectionId?: number | string) => `${BASE_URL}/admin/credentials-slips/class-pdf?classId=${classId}${sectionId ? `&sectionId=${sectionId}` : ''}`,
    student: (id: number) => `${BASE_URL}/admin/students/${id}`,
    updateStudent: (id: number) => `${BASE_URL}/admin/students/${id}`,
    deleteStudent: (id: number) => `${BASE_URL}/admin/students/${id}`,
    promoteStudent: (id: number) => `${BASE_URL}/admin/students/${id}/promote`,
    toggleStudentStatus: (id: number) => `${BASE_URL}/admin/students/${id}/toggle-status`,
    alumni: `${BASE_URL}/admin/alumni`,
    moveToAlumni: (id: number) => `${BASE_URL}/admin/students/${id}/move-to-alumni`,
    restoreFromAlumni: (id: number) => `${BASE_URL}/admin/students/${id}/restore-from-alumni`,
    onboardTeacher: `${BASE_URL}/admin/teachers/onboard`,
    updateTeacher: (id: number) => `${BASE_URL}/admin/teachers/${id}`,
    deleteTeacher: (id: number) => `${BASE_URL}/admin/teachers/${id}`,
    uploadTeacherPhoto: (id: number) => `${BASE_URL}/admin/teachers/${id}/upload-photo`,
    uploadStaffPhoto: (userId: number) => `${BASE_URL}/admin/staff/${userId}/upload-photo`,
    updateStaff: (id: number) => `${BASE_URL}/admin/staff/${id}`,
    deleteStaff: (id: number) => `${BASE_URL}/admin/staff/${id}`,
    staffMessages: (recipientId?: number) => `${BASE_URL}/admin/staff-messages${recipientId ? `?recipientId=${recipientId}` : ''}`,
    sendStaffMessage: `${BASE_URL}/admin/staff-messages`,
    toggleTeacherStatus: (id: number) => `${BASE_URL}/admin/teachers/${id}/toggle-status`,
    toggleStaffStatus: (id: number) => `${BASE_URL}/admin/staff/${id}/toggle-status`,
    roles: `${BASE_URL}/admin/roles`,
    roleDetail: (id: number | string) => `${BASE_URL}/admin/roles/${id}`,
    timetable: (classId?: number, sectionId?: number, teacherId?: number, sessionId?: number) =>
      `${BASE_URL}/admin/timetable?${classId ? `classId=${classId}` : ''}${sectionId ? `&sectionId=${sectionId}` : ''}${teacherId ? `&teacherId=${teacherId}` : ''}${sessionId ? `&sessionId=${sessionId}` : ''}`,
    timetableSlot: `${BASE_URL}/admin/timetable/slot`,
    deleteTimetableSlot: (id: number) => `${BASE_URL}/admin/timetable/slot/${id}`,
    timetableClear: `${BASE_URL}/admin/timetable/clear`,
    timetableAiGenerate: `${BASE_URL}/admin/timetable/ai-generate`,
    timetablePublish: `${BASE_URL}/admin/timetable/publish`,
    timetableSessions: `${BASE_URL}/admin/timetable/sessions`,
    evaluationMatrices: `${BASE_URL}/admin/evaluation-matrices`,
    evaluationMatrixDetail: (id: number | string) => `${BASE_URL}/admin/evaluation-matrices/${id}`,
    setEvaluationMatrixDefault: (id: number | string) => `${BASE_URL}/admin/evaluation-matrices/${id}/set-default`,
    gradingScales: `${BASE_URL}/admin/grading-scales`,
    gradingScaleDetail: (id: number | string) => `${BASE_URL}/admin/grading-scales/${id}`,
    setGradingScaleDefault: (id: number | string) => `${BASE_URL}/admin/grading-scales/${id}/set-default`,
    assignClassGradingScale: `${BASE_URL}/admin/grading-scales/assign-class`,
    examHalls: `${BASE_URL}/admin/exam-halls`,
    examHallDetail: (id: number | string) => `${BASE_URL}/admin/exam-halls/${id}`,
    examSchedule: (classId?: number, sectionId?: number, hallId?: number) =>
      `${BASE_URL}/admin/exam-schedule?${classId ? `classId=${classId}` : ''}${sectionId ? `&sectionId=${sectionId}` : ''}${hallId ? `&hallId=${hallId}` : ''}`,
    examScheduleSlot: `${BASE_URL}/admin/exam-schedule/slot`,
    deleteExamScheduleSlot: (id: number) => `${BASE_URL}/admin/exam-schedule/slot/${id}`,
    publishExamSchedule: `${BASE_URL}/admin/exam-schedule/publish`,
    clearExamSchedule: `${BASE_URL}/admin/exam-schedule/clear`,
    marksEntry: (classId?: number, sectionId?: number, subjectId?: number, sessionId?: number) =>
      `${BASE_URL}/admin/marks-entry?${classId ? `classId=${classId}` : ''}${sectionId ? `&sectionId=${sectionId}` : ''}${subjectId ? `&subjectId=${subjectId}` : ''}${sessionId ? `&sessionId=${sessionId}` : ''}`,
    saveMarksBatch: `${BASE_URL}/admin/marks-entry/batch-save`,
    subjectComments: (classId?: number, sectionId?: number, subjectId?: number, sessionId?: number, termId?: number) => {
      const p = new URLSearchParams()
      if (classId) p.set('classId', String(classId))
      if (sectionId) p.set('sectionId', String(sectionId))
      if (subjectId) p.set('subjectId', String(subjectId))
      if (sessionId) p.set('sessionId', String(sessionId))
      if (termId) p.set('termId', String(termId))
      return `${BASE_URL}/admin/subject-comments?${p.toString()}`
    },
    saveSubjectCommentsBatch: `${BASE_URL}/admin/subject-comments/batch-save`,
    assignClassMatrix: `${BASE_URL}/admin/evaluation-matrices/assign-class`,
    aiDistributeMarks: `${BASE_URL}/admin/marks-entry/ai-distribute`,
    cbtGroups: (subjectId?: number) => `${BASE_URL}/admin/cbt/groups${subjectId ? `?subjectId=${subjectId}` : ''}`,
    cbtGroupDetail: (id: number) => `${BASE_URL}/admin/cbt/groups/${id}`,
    cbtDistributions: (classId?: number, sectionId?: number, subjectId?: number) => {
      const params = new URLSearchParams()
      if (classId) params.set('classId', String(classId))
      if (sectionId) params.set('sectionId', String(sectionId))
      if (subjectId) params.set('subjectId', String(subjectId))
      const qs = params.toString()
      return `${BASE_URL}/admin/cbt/distributions${qs ? `?${qs}` : ''}`
    },
    cbtDistributionDetail: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}`,
    toggleCbtDistributionPublish: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}/toggle-publish`,
    rescheduleCbtDistribution: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}/reschedule`,
    cbtQuestionBank: (query = '') => `${BASE_URL}/admin/cbt/question-bank${query}`,
    cbtQuestionBankItem: (id: number) => `${BASE_URL}/admin/cbt/question-bank/${id}`,
    cbtQuestionBankImport: `${BASE_URL}/admin/cbt/question-bank/import`,
    cbtQuestionBankExtract: `${BASE_URL}/admin/cbt/question-bank/extract`,
    cbtQuestionBankBulk: `${BASE_URL}/admin/cbt/question-bank/bulk`,
    cbtQuestionBankAiGenerate: `${BASE_URL}/admin/cbt/question-bank/ai-generate`,
    homeworks: `${BASE_URL}/admin/homeworks`,
    homeworkSubmissions: (id: number) => `${BASE_URL}/admin/homeworks/${id}/submissions`,
    gradeHomework: (submissionId: number) => `${BASE_URL}/admin/homeworks/submissions/${submissionId}/grade`,
    batchGradeHomework: (id: number) => `${BASE_URL}/admin/homeworks/${id}/batch-grade`,
    autoGradeHomework: (id: number) => `${BASE_URL}/admin/homeworks/${id}/auto-grade`,
    deleteHomework: (id: number) => `${BASE_URL}/admin/homeworks/${id}`,
    cbtDistributionAnalytics: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}/analytics`,
    cbtDistributionSyncMarks: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}/sync-marks`,
    cbtDistributionOverrideMark: (id: number) => `${BASE_URL}/admin/cbt/distributions/${id}/override-mark`,
    onlineExams: `${BASE_URL}/admin/online-exams`,
    onlineExamDetail: (id: number) => `${BASE_URL}/admin/online-exams/${id}`,
    studentAttendance: (classId?: number, sectionId?: number, date?: string, extra?: { page?: number; pageSize?: number; q?: string }) => {
      const params = new URLSearchParams()
      if (classId) params.set('classId', String(classId))
      if (sectionId) params.set('sectionId', String(sectionId))
      if (date) params.set('date', date)
      if (extra?.page) params.set('page', String(extra.page))
      if (extra?.pageSize) params.set('pageSize', String(extra.pageSize))
      if (extra?.q) params.set('q', extra.q)
      const qs = params.toString()
      return `${BASE_URL}/admin/attendance/students${qs ? `?${qs}` : ''}`
    },
    saveStudentAttendanceBatch: `${BASE_URL}/admin/attendance/students/batch-save`,
    attendanceRegister: `${BASE_URL}/admin/attendance/register`,
    unlockAttendanceRegister: `${BASE_URL}/admin/attendance/register/unlock`,
    staffAttendance: (date?: string, extra?: { page?: number; pageSize?: number; q?: string }) => {
      const params = new URLSearchParams()
      if (date) params.set('date', date)
      if (extra?.page) params.set('page', String(extra.page))
      if (extra?.pageSize) params.set('pageSize', String(extra.pageSize))
      if (extra?.q) params.set('q', extra.q)
      const qs = params.toString()
      return `${BASE_URL}/admin/attendance/staff${qs ? `?${qs}` : ''}`
    },
    saveStaffAttendanceBatch: `${BASE_URL}/admin/attendance/staff/batch-save`,
    siblingRequests: `${BASE_URL}/admin/sibling-requests`,
    approveSiblingRequest: (id: number) => `${BASE_URL}/admin/sibling-requests/${id}/approve`,
    rejectSiblingRequest: (id: number) => `${BASE_URL}/admin/sibling-requests/${id}/reject`,
    onlineAdmissions: `${BASE_URL}/admin/online-admissions`,
    updateOnlineAdmission: (id: number) => `${BASE_URL}/admin/online-admissions/${id}`,
    updateOnlineAdmissionStatus: (id: number) => `${BASE_URL}/admin/online-admissions/${id}/status`,
    syncCbtMarks: `${BASE_URL}/admin/cbt/sync`,

    // Credentials & Accounting
    idCards: (query = '') => `${BASE_URL}/admin/id-cards${query}`,
    provisionStudentIdCard: (studentId: number) => `${BASE_URL}/admin/id-cards/provision/student/${studentId}`,
    provisionStaffIdCard: (userId: number) => `${BASE_URL}/admin/id-cards/provision/staff/${userId}`,
    provisionBatchIdCard: `${BASE_URL}/admin/id-cards/provision/batch`,
    revokeIdCard: (cardId: number) => `${BASE_URL}/admin/id-cards/${cardId}/revoke`,
    downloadIdCard: (cardId: number) => `${BASE_URL}/admin/id-cards/${cardId}/download`,
    cardTemplate: `${BASE_URL}/admin/card-template`,
    idCardStats: `${BASE_URL}/admin/id-cards/stats`,
    certificates: (query = '') => `${BASE_URL}/admin/certificates${query}`,
    issueCertificate: `${BASE_URL}/admin/certificates/issue`,
    downloadCertificate: (certId: number) => `${BASE_URL}/admin/certificates/${certId}/download`,
    financesOverview: (query = '') => `${BASE_URL}/admin/finances/overview${query}`,
    feeTypes: `${BASE_URL}/admin/finances/fee-types`,
    feeTypeItem: (id: number) => `${BASE_URL}/admin/finances/fee-types/${id}`,
    feeTypesBulk: `${BASE_URL}/admin/finances/fee-types/bulk`,
    feeAssignments: (query = '') => `${BASE_URL}/admin/finances/fee-assignments${query}`,
    invoices: (query = '') => `${BASE_URL}/admin/finances/invoices${query}`,
    createInvoice: `${BASE_URL}/admin/finances/invoices`,
    bulkInvoice: `${BASE_URL}/admin/finances/invoices/bulk`,
    batchInvoicesPreview: (query: string) => `${BASE_URL}/admin/finances/invoices/batch-preview${query}`,
    batchInvoicesGenerate: `${BASE_URL}/admin/finances/invoices/batch-generate`,
    downloadInvoicePdf: (id: number) => `${BASE_URL}/admin/finances/invoices/${id}/pdf`,
    downloadReceiptPdf: (invoiceId: number, paymentId?: number | string | null) =>
      `${BASE_URL}/admin/finances/invoices/${invoiceId}/receipt-pdf${paymentId ? `?paymentId=${encodeURIComponent(String(paymentId))}` : ''}`,
    downloadBatchInvoicesPdf: (query: string) => `${BASE_URL}/admin/finances/invoices/batch-pdf${query}`,
    deleteInvoice: (id: number) => `${BASE_URL}/admin/finances/invoices/${id}`,
    voidInvoice: (id: number) => `${BASE_URL}/admin/finances/invoices/${id}/void`,
    recordPayment: `${BASE_URL}/admin/finances/payments`,
    feeInvoicePayments: (_id?: number | string) => `${BASE_URL}/admin/finances/payments`,
    reversePayment: (id: number) => `${BASE_URL}/admin/finances/payments/${id}/reverse`,
    deletePayment: (id: number) => `${BASE_URL}/admin/finances/payments/${id}`,
    createRefund: `${BASE_URL}/admin/finances/refunds`,
    createAdjustment: `${BASE_URL}/admin/finances/adjustments`,
    legacyFeesReview: `${BASE_URL}/admin/finances/legacy-review`,
    legacyFeesAssign: `${BASE_URL}/admin/finances/legacy-review/assign`,
    syncFinanceLedger: `${BASE_URL}/admin/finances/sync-ledger`,

    // Double-Entry Accounting, Controls, Reconciliation, 8 Reports & RBAC
    accountingMyPermissions: `${BASE_URL}/admin/accounting/my-permissions`,
    accountingDashboard: (query = '') => `${BASE_URL}/admin/accounting/dashboard${query}`,
    accountingSyncLedger: `${BASE_URL}/admin/accounting/sync-ledger`,
    accountingCoa: (query = '') => `${BASE_URL}/admin/accounting/coa${query}`,
    accountingCoaItem: (id: number) => `${BASE_URL}/admin/accounting/coa/${id}`,
    accountingCoaArchive: (id: number) => `${BASE_URL}/admin/accounting/coa/${id}/archive`,
    accountingFinancialAccounts: `${BASE_URL}/admin/accounting/financial-accounts`,
    accountingFinancialAccountItem: (id: number) => `${BASE_URL}/admin/accounting/financial-accounts/${id}`,
    accountingOpeningBalances: `${BASE_URL}/admin/accounting/opening-balances`,
    accountingJournals: (query = '') => `${BASE_URL}/admin/accounting/journals${query}`,
    accountingJournalReverse: (id: number) => `${BASE_URL}/admin/accounting/journals/${id}/reverse`,
    accountingJournalApprove: (id: number) => `${BASE_URL}/admin/accounting/journals/${id}/approve`,
    accountingApprovals: `${BASE_URL}/admin/accounting/approvals`,
    approveOfficeTx: (id: number) => `${BASE_URL}/admin/accounting/approvals/office-transactions/${id}/approve`,
    rejectOfficeTx: (id: number) => `${BASE_URL}/admin/accounting/approvals/office-transactions/${id}/reject`,
    approveFeeRefund: (id: number) => `${BASE_URL}/admin/accounting/approvals/refunds/${id}/approve`,
    rejectFeeRefund: (id: number) => `${BASE_URL}/admin/accounting/approvals/refunds/${id}/reject`,
    accountingReconciliation: (query = '') => `${BASE_URL}/admin/accounting/reconciliation${query}`,
    accountingReconciliationImport: `${BASE_URL}/admin/accounting/reconciliation/import`,
    accountingReconciliationMatch: (id: number) => `${BASE_URL}/admin/accounting/reconciliation/lines/${id}/match`,
    accountingPeriods: `${BASE_URL}/admin/accounting/periods`,
    accountingPeriodClose: (id: number) => `${BASE_URL}/admin/accounting/periods/${id}/close`,
    accountingPeriodReopen: (id: number) => `${BASE_URL}/admin/accounting/periods/${id}/reopen`,
    accountingSettings: `${BASE_URL}/admin/accounting/settings`,
    accountingPermissions: `${BASE_URL}/admin/accounting/permissions`,
    accountingPermissionRevoke: (userId: number) => `${BASE_URL}/admin/accounting/permissions/${userId}`,
    accountingAuditLogs: (query = '') => `${BASE_URL}/admin/accounting/audit-logs${query}`,
    accountingReport: (reportType: string, query = '') => `${BASE_URL}/admin/accounting/reports/${reportType}${query}`,
    accountingReportExport: (reportType: string, format: 'pdf' | 'xlsx' | 'csv', query = '') => {
      const cleanQ = query.startsWith('?') ? query.slice(1) : query
      return `${BASE_URL}/admin/accounting/reports/${reportType}/export?format=${format}${cleanQ ? `&${cleanQ}` : ''}`
    },
    accountingTransactionDetail: (sourceType: string, sourceId: number | string) =>
      `${BASE_URL}/admin/accounting/reports/transactions/${encodeURIComponent(sourceType)}/${sourceId}`,
    exportFinancesCsv: `${BASE_URL}/admin/finances/export/csv`,
    exportFinancesPdf: `${BASE_URL}/admin/finances/export/pdf`,
    pendingCommentaries: `${BASE_URL}/admin/commentary/pending`,
    reviewCommentary: `${BASE_URL}/admin/commentary/review`,
    lessonPlans: (query = '') => `${BASE_URL}/admin/lesson-plans${query}`,
    generateLessonPlan: `${BASE_URL}/admin/lesson-plans/generate`,
    createLessonPlan: `${BASE_URL}/admin/lesson-plans`,
    lessonPlanItem: (id: number) => `${BASE_URL}/admin/lesson-plans/${id}`,
    approveLessonPlan: (id: number) => `${BASE_URL}/admin/lesson-plans/${id}/approve`,
    reviseLessonPlan: (id: number) => `${BASE_URL}/admin/lesson-plans/${id}/revision`,
    downloadLessonPlanPdf: (id: number) => `${BASE_URL}/admin/lesson-plans/${id}/pdf`,
    batchGenerateCommentary: `${BASE_URL}/admin/report-cards/batch-generate-commentary`,
    batchSaveCommentary: `${BASE_URL}/admin/report-cards/batch-save-commentary`,
    staffActivities: `${BASE_URL}/admin/reports/staff-activities`,
    events: `${BASE_URL}/admin/events`,
    eventItem: (id: number) => `${BASE_URL}/admin/events/${id}`,
    leaveCategories: `${BASE_URL}/admin/hr/leave-categories`,
    leaveCategory: (id: number) => `${BASE_URL}/admin/hr/leave-categories/${id}`,
    leaveRequests: `${BASE_URL}/admin/hr/leave-requests`,
    reviewLeaveRequest: (id: number) => `${BASE_URL}/admin/hr/leave-requests/${id}/review`,
    payrollComponents: `${BASE_URL}/admin/hr/payroll/components`,
    payrollRuns: `${BASE_URL}/admin/hr/payroll/runs`,
    updatePayrollStatus: (id: number) => `${BASE_URL}/admin/hr/payroll/runs/${id}/status`,
    downloadPayslipPdf: (id: number) => `${BASE_URL}/admin/hr/payroll/payslips/${id}/pdf`,
    salaryAdvances: `${BASE_URL}/admin/hr/salary-advances`,
    reviewSalaryAdvance: (id: number) => `${BASE_URL}/admin/hr/salary-advances/${id}/review`,
    staffConduct: `${BASE_URL}/admin/hr/staff-conduct`,
    staffConductItem: (id: number) => `${BASE_URL}/admin/hr/staff-conduct/${id}`,
    employmentLetters: `${BASE_URL}/admin/hr/employment-letters`,
    generateAiEmploymentLetter: `${BASE_URL}/admin/hr/employment-letters/ai-generate`,
    downloadEmploymentLetterPdf: (id: number) => `${BASE_URL}/admin/hr/employment-letters/${id}/pdf`,
    promotionsClassStudents: `${BASE_URL}/admin/promotions/class-students`,
    batchPromoteStudents: `${BASE_URL}/admin/promotions/batch`,
    promotionsHistory: `${BASE_URL}/admin/promotions/history`,
    libraryResources: `${BASE_URL}/admin/library/resources`,
    aiEbookDraft: `${BASE_URL}/admin/library/resources/ai-ebook-draft`,
    libraryIssues: `${BASE_URL}/admin/library/issues`,
    returnLibraryBook: (id: number) => `${BASE_URL}/admin/library/issues/${id}/return`,
    deleteLibraryResource: (id: number) => `${BASE_URL}/admin/library/resources/${id}`,
    userCredentials: (userId: number, role?: string) => `${BASE_URL}/admin/users/${userId}/credentials${role ? `?role=${encodeURIComponent(role)}` : ''}`,
    resetUserPassword: (userId: number) => `${BASE_URL}/admin/users/${userId}/reset-password`,
    feeGroups: `${BASE_URL}/admin/finances/fee-groups`,
    feeGroupItem: (id: number) => `${BASE_URL}/admin/finances/fee-groups/${id}`,
    feeGroupAllocate: (id: number) => `${BASE_URL}/admin/finances/fee-groups/${id}/allocate`,
    studentFeeSummaries: (query = '') => `${BASE_URL}/admin/finances/student-fee-summaries${query}`,
    recentPayments: (query = '') => `${BASE_URL}/admin/finances/recent-payments${query}`,
    bulkDuesPost: `${BASE_URL}/admin/finances/bulk-dues-post`,
    bulkPaymentsPost: `${BASE_URL}/admin/finances/bulk-payments-post`,
    sendParentReminder: `${BASE_URL}/admin/finances/send-parent-reminder`,
    financesCollectionsReport: (query = '') => `${BASE_URL}/admin/finances/reports/collections${query}`,
    voucherHeads: `${BASE_URL}/admin/finances/voucher-heads`,
    voucherHeadItem: (id: number) => `${BASE_URL}/admin/finances/voucher-heads/${id}`,
    voucherHeadArchive: (id: number) => `${BASE_URL}/admin/finances/voucher-heads/${id}/archive`,
    officeTransactions: `${BASE_URL}/admin/finances/office-transactions`,
    officeTransactionItem: (id: number) => `${BASE_URL}/admin/finances/office-transactions/${id}`,
    officeTransactionVoid: (id: number) => `${BASE_URL}/admin/finances/office-transactions/${id}/void`,
    schoolBank: `${BASE_URL}/admin/finances/school-bank`,
    comprehensiveReports: `${BASE_URL}/admin/reports/comprehensive`,
    reportStudentRecords: (query = '') => `${BASE_URL}/admin/reports/student-records${query}`,
    reportAttendanceAnalytics: (query = '') => `${BASE_URL}/admin/reports/attendance-analytics${query}`,
    reportFinancialAging: (query = '') => `${BASE_URL}/admin/reports/financial-aging${query}`,
    reportAdmissionsFunnel: (query = '') => `${BASE_URL}/admin/reports/admissions-funnel${query}`,
    reportInventoryValuation: (query = '') => `${BASE_URL}/admin/reports/inventory-valuation${query}`,
    reportStaffAttendanceAudit: (query = '') => `${BASE_URL}/admin/reports/staff-attendance-audit${query}`,
    reportExportCsv: (type: string, query = '') =>
      `${BASE_URL}/admin/reports/export-csv?type=${encodeURIComponent(type)}${query ? `&${query}` : ''}`,
    systemSettings: `${BASE_URL}/admin/settings`,
    classTeacherSignatures: `${BASE_URL}/admin/settings/class-signatures`,
    academicSessions: `${BASE_URL}/admin/sessions`,
    academicSession: (id: number | string) => `${BASE_URL}/admin/sessions/${id}`,
    setCurrentAcademicSession: (id: number | string) => `${BASE_URL}/admin/sessions/${id}/current`,
    uploadSchoolLogo: `${BASE_URL}/admin/settings/upload-logo`,
    uploadProfilePhoto: `${BASE_URL}/admin/profile/upload-photo`,
    schoolInfo: `${BASE_URL}/public/tenant/school-info`,
    inventory: `${BASE_URL}/admin/inventory`,
    inventoryItems: `${BASE_URL}/admin/inventory/items`,
    inventoryPurchase: `${BASE_URL}/admin/inventory/purchase`,
    inventorySale: `${BASE_URL}/admin/inventory/sale`,
    inventoryItemDelete: (id: number) => `${BASE_URL}/admin/inventory/items/${id}`,
    reportCards: {
      classes: (sessionId?: number, termId?: number) => {
        const params = new URLSearchParams()
        if (sessionId) params.append('sessionId', String(sessionId))
        if (termId) params.append('termId', String(termId))
        const qs = params.toString()
        return `${BASE_URL}/admin/report-cards/classes${qs ? `?${qs}` : ''}`
      },
      students: (classId: number, sectionId: number, sessionId?: number, stage?: string, termId?: number) => {
        const params = new URLSearchParams({ classId: String(classId), sectionId: String(sectionId) })
        if (sessionId) params.append('sessionId', String(sessionId))
        if (stage) params.append('stage', stage)
        if (termId) params.append('termId', String(termId))
        return `${BASE_URL}/admin/report-cards/students?${params.toString()}`
      },
      exportPdf: (studentId: number, classId: number, sectionId: number, rankingType = 'full', rankingLimit = 3, sessionId?: number, stage?: string, termId?: number, colorMode?: 'color' | 'grayscale') => {
        const params = new URLSearchParams({
          studentId: String(studentId),
          classId: String(classId),
          sectionId: String(sectionId),
          rankingType,
          rankingLimit: String(rankingLimit),
        })
        if (sessionId) params.append('sessionId', String(sessionId))
        if (stage) params.append('stage', stage)
        if (termId) params.append('termId', String(termId))
        if (colorMode) params.append('colorMode', colorMode)
        return `${BASE_URL}/admin/report-cards/export-pdf?${params.toString()}`
      },
      sendWhatsApp: `${BASE_URL}/admin/report-cards/send-whatsapp`,
      exportBatchPdf: (classId: number, sectionId: number, rankingType = 'full', rankingLimit = 3, sessionId?: number, stage?: string, termId?: number, colorMode?: 'color' | 'grayscale') => {
        const params = new URLSearchParams({
          classId: String(classId),
          sectionId: String(sectionId),
          rankingType,
          rankingLimit: String(rankingLimit),
        })
        if (sessionId) params.append('sessionId', String(sessionId))
        if (stage) params.append('stage', stage)
        if (termId) params.append('termId', String(termId))
        if (colorMode) params.append('colorMode', colorMode)
        return `${BASE_URL}/admin/report-cards/export-batch-pdf?${params.toString()}`
      },
      commentary: `${BASE_URL}/admin/report-cards/commentary`,
      behavioral: `${BASE_URL}/admin/report-cards/behavioral`,
      aiComments: `${BASE_URL}/admin/report-cards/ai-comments`,
      togglePublish: `${BASE_URL}/admin/report-cards/toggle-publish`,
      positionSettings: `${BASE_URL}/admin/report-cards/position-settings`,
      publishStatus: (sessionId?: number, classId?: number, termId?: number, sectionId?: number) => {
        const params = new URLSearchParams()
        if (sessionId) params.append('sessionId', String(sessionId))
        if (classId) params.append('classId', String(classId))
        if (termId) params.append('termId', String(termId))
        if (sectionId) params.append('sectionId', String(sectionId))
        const qs = params.toString()
        return `${BASE_URL}/admin/report-cards/publish-status${qs ? `?${qs}` : ''}`
      },
    },
    myeduride: {
      config: `${BASE_URL}/admin/myeduride/config`,
      testConnection: `${BASE_URL}/admin/myeduride/test-connection`,
      syncRoster: `${BASE_URL}/admin/myeduride/sync-roster`,
      overview: `${BASE_URL}/admin/myeduride/overview`,
      buses: `${BASE_URL}/admin/myeduride/buses`,
      gateLogs: (params?: { role?: string; status?: string; direction?: string; search?: string; limit?: number }) => {
        const searchParams = new URLSearchParams()
        if (params?.role) searchParams.append('role', params.role)
        if (params?.status) searchParams.append('status', params.status)
        if (params?.direction) searchParams.append('direction', params.direction)
        if (params?.search) searchParams.append('search', params.search)
        if (params?.limit) searchParams.append('limit', String(params.limit))
        const qs = searchParams.toString()
        return `${BASE_URL}/admin/myeduride/gate-logs${qs ? `?${qs}` : ''}`
      },
      scanGate: `${BASE_URL}/admin/myeduride/gate-logs/scan`,
      manifestBoard: `${BASE_URL}/admin/myeduride/manifest/board`,
      exportCsv: `${BASE_URL}/admin/myeduride/export/csv`,
      exportPdf: `${BASE_URL}/admin/myeduride/export/pdf`,
    },
  },
  teacher: {
    dashboardOverview: `${BASE_URL}/teacher/dashboard-overview`,
    profile: `${BASE_URL}/teacher/profile`,
    classesSections: `${BASE_URL}/teacher/classes-sections`,
    classes: `${BASE_URL}/teacher/classes`,
    subjects: `${BASE_URL}/teacher/subjects`,
    subjectStudents: (assignId: number) => `${BASE_URL}/teacher/subjects/${assignId}/students`,
    exams: `${BASE_URL}/teacher/exams`,
    students: `${BASE_URL}/teacher/students`,
    scores: `${BASE_URL}/teacher/scores`,
    attendance: `${BASE_URL}/teacher/attendance`,
    attendanceRegister: `${BASE_URL}/teacher/attendance/register`,
    attendanceRegisterEntries: `${BASE_URL}/teacher/attendance/register/entries`,
    attendanceRegisterSubmit: `${BASE_URL}/teacher/attendance/register/submit`,
    attendanceWeek: `${BASE_URL}/teacher/attendance/week`,
    attendanceDailyReport: (
      classId: number | string,
      sectionId: number | string,
      date?: string,
      sessionId?: number | string
    ) => {
      const q = new URLSearchParams()
      q.set('classId', String(classId))
      q.set('sectionId', String(sectionId))
      if (date) q.set('date', date)
      if (sessionId) q.set('sessionId', String(sessionId))
      return `${BASE_URL}/teacher/attendance/daily-report?${q.toString()}`
    },
    attendanceMonthlyReport: (
      classId: number | string,
      sectionId: number | string,
      month?: string,
      sessionId?: number | string
    ) => {
      const q = new URLSearchParams()
      q.set('classId', String(classId))
      q.set('sectionId', String(sectionId))
      if (month) q.set('month', month)
      if (sessionId) q.set('sessionId', String(sessionId))
      return `${BASE_URL}/teacher/attendance/monthly-report?${q.toString()}`
    },
    attendanceTermlyReport: (
      classId: number | string,
      sectionId: number | string,
      termId?: number | string,
      sessionId?: number | string
    ) => {
      const q = new URLSearchParams()
      q.set('classId', String(classId))
      q.set('sectionId', String(sectionId))
      if (termId) q.set('termId', String(termId))
      if (sessionId) q.set('sessionId', String(sessionId))
      return `${BASE_URL}/teacher/attendance/termly-report?${q.toString()}`
    },
    commentary: `${BASE_URL}/teacher/commentary`,
    saveCommentary: `${BASE_URL}/teacher/commentary`,
    generateAiCommentary: `${BASE_URL}/teacher/commentary/generate-ai`,
    batchGenerateAiCommentary: `${BASE_URL}/teacher/commentary/batch-generate-ai`,
    batchSaveCommentary: `${BASE_URL}/teacher/commentary/batch-save`,
    lessonPlans: `${BASE_URL}/teacher/lesson-plan`,
    lessonPlanGenerate: `${BASE_URL}/teacher/lesson-plan/generate`,
    lessonPlanItem: (id: number) => `${BASE_URL}/teacher/lesson-plan/${id}`,
    downloadLessonPlanPdf: (id: number) => `${BASE_URL}/teacher/lesson-plan/${id}/pdf`,
    reportCards: `${BASE_URL}/teacher/report-cards`,
    montessoriSheet: (classId: number, sectionId: number, examId: number) =>
      `${BASE_URL}/teacher/montessori/sheet?classId=${classId}&sectionId=${sectionId}&examId=${examId}`,
    saveMontessoriSingle: `${BASE_URL}/teacher/montessori/save-single`,
    homeworks: `${BASE_URL}/teacher/homeworks`,
    onlineExams: `${BASE_URL}/teacher/online-exams`,
    onlineExamItem: (id: number) => `${BASE_URL}/teacher/online-exams/${id}`,
    questionBank: (query = '') => `${BASE_URL}/teacher/question-bank${query}`,
    questionBankItem: (id: number) => `${BASE_URL}/teacher/question-bank/${id}`,
    questionBankImport: `${BASE_URL}/teacher/question-bank/import`,
    questionBankExtract: `${BASE_URL}/teacher/question-bank/extract`,
    questionBankBulk: `${BASE_URL}/teacher/question-bank/bulk`,
    questionBankAiGenerate: `${BASE_URL}/teacher/question-bank/ai-generate`,
    schoolInfo: `${BASE_URL}/public/tenant/school-info`,
    cbtDistributionAnalytics: (id: number) => `${BASE_URL}/teacher/cbt/distributions/${id}/analytics`,
    cbtDistributionSyncMarks: (id: number) => `${BASE_URL}/teacher/cbt/distributions/${id}/sync-marks`,
    distributeExam: `${BASE_URL}/teacher/online-exams/distribute`,
    homeworkSubmissions: (homeworkId: number) => `${BASE_URL}/teacher/homeworks/${homeworkId}/submissions`,
    uploadHomework: `${BASE_URL}/teacher/homeworks/upload`,
    batchGradeHomework: (homeworkId: number) => `${BASE_URL}/teacher/homeworks/${homeworkId}/batch-grade`,
    autoGradeHomework: (homeworkId: number) => `${BASE_URL}/teacher/homeworks/${homeworkId}/auto-grade`,
    onlineExamSubmissions: (examId: number) => `${BASE_URL}/teacher/online-exams/${examId}/submissions`,
    gradeHomework: (submissionId: number) => `${BASE_URL}/teacher/homeworks/submissions/${submissionId}/grade`,
    gradeOnlineExam: (submissionId: number) => `${BASE_URL}/teacher/online-exams/submissions/${submissionId}/grade`,
    exportPdf: (studentId: number, classId: number, sectionId: number, rankingType: string, rankingLimit?: number, stage?: string, sessionId?: number, colorMode?: 'color' | 'grayscale') =>
      `${BASE_URL}/teacher/report-cards/export-pdf?studentId=${studentId}&classId=${classId}&sectionId=${sectionId}&rankingType=${rankingType}${rankingLimit ? `&rankingLimit=${rankingLimit}` : ''}${stage ? `&stage=${encodeURIComponent(stage)}` : ''}${sessionId ? `&sessionId=${sessionId}` : ''}${colorMode ? `&colorMode=${colorMode}` : ''}`,
    exportReportCardPdf: (
      studentId: number,
      examId?: number,
      extra?: { classId?: number | string; sectionId?: number | string; stage?: string; sessionId?: number | string; colorMode?: 'color' | 'grayscale' }
    ) => {
      const p = new URLSearchParams({ studentId: String(studentId), rankingType: 'full' })
      if (examId) p.set('examId', String(examId))
      if (extra?.classId) p.set('classId', String(extra.classId))
      if (extra?.sectionId) p.set('sectionId', String(extra.sectionId))
      if (extra?.stage) p.set('stage', String(extra.stage))
      if (extra?.sessionId) p.set('sessionId', String(extra.sessionId))
      if (extra?.colorMode) p.set('colorMode', extra.colorMode)
      return `${BASE_URL}/teacher/report-cards/export-pdf?${p.toString()}`
    },
    exportBatchPdf: (classId: number, sectionId: number, rankingType = 'full', rankingLimit = 3, stage?: string, sessionId?: number, colorMode?: 'color' | 'grayscale') =>
      `${BASE_URL}/teacher/report-cards/export-batch-pdf?classId=${classId}&sectionId=${sectionId}&rankingType=${rankingType}&rankingLimit=${rankingLimit}${stage ? `&stage=${encodeURIComponent(stage)}` : ''}${sessionId ? `&sessionId=${sessionId}` : ''}${colorMode ? `&colorMode=${colorMode}` : ''}`,
    gradebookSheet: `${BASE_URL}/teacher/gradebook/sheet`,
    gradebookSaveSingle: `${BASE_URL}/teacher/gradebook/save-single`,
    gradebookBatchSave: `${BASE_URL}/teacher/gradebook/batch-save`,
    marksEntry: (query: string) => `${BASE_URL}/teacher/marks-entry?${query}`,
    cbtAttempts: (query: string) => `${BASE_URL}/teacher/marks-entry/cbt-attempts?${query}`,
    saveMarksEntryBatch: `${BASE_URL}/teacher/marks-entry/batch-save`,
    subjectComments: (query: string) => `${BASE_URL}/teacher/subject-comments?${query}`,
    saveSubjectCommentsBatch: `${BASE_URL}/teacher/subject-comments/batch-save`,
    aiDistributeMarks: `${BASE_URL}/teacher/marks-entry/ai-distribute`,
    evaluationMatrices: `${BASE_URL}/teacher/evaluation-matrices`,
    gradingSystem: (classId?: number) => `${BASE_URL}/teacher/grading-system${classId ? `?classId=${classId}` : ''}`,
    classReports: (query: string) => `${BASE_URL}/teacher/class-reports?${query}`,
    classCredentials: (query: string) => `${BASE_URL}/teacher/class-credentials?${query}`,
    exportClassCredentialsPdf: (query: string) => `${BASE_URL}/teacher/class-credentials/export-pdf?${query}`,
    studentPool: (params: string) => `${BASE_URL}/teacher/students/pool?${params}`,
    autoGenerateStudent: `${BASE_URL}/teacher/students/auto-generate`,
    roster: `${BASE_URL}/teacher/roster`,
    rosterFiltered: (query: string) => `${BASE_URL}/teacher/roster?${query}`,
    reminders: `${BASE_URL}/teacher/reminders`,
    toggleReminder: (id: number) => `${BASE_URL}/teacher/reminders/${id}/toggle`,
    createReminder: `${BASE_URL}/teacher/reminders`,
    deleteReminder: (id: number) => `${BASE_URL}/teacher/reminders/${id}`,
    messages: `${BASE_URL}/teacher/messages`,
    sendMessage: `${BASE_URL}/teacher/messages`,
    gradebookCsvUpload: `${BASE_URL}/teacher/gradebook/csv-upload`,
    timetable: (sessionId?: number) => `${BASE_URL}/teacher/timetable${sessionId ? `?sessionId=${sessionId}` : ''}`,
    scanScoreSheet: `${BASE_URL}/teacher/grades/scan`,
    getScanRecord: (scanId: number) => `${BASE_URL}/teacher/grades/scan/${scanId}`,
    commitScanRecord: (scanId: number) => `${BASE_URL}/teacher/grades/scan/${scanId}/commit`,
    gamificationProfile: `${BASE_URL}/teacher/gamification/profile`,
    gamificationLeaderboard: (periodType: string) => `${BASE_URL}/teacher/gamification/leaderboard?periodType=${periodType}`,
    attritionDashboard: `${BASE_URL}/teacher/attrition/dashboard`,
    attritionDetail: (studentId: number) => `${BASE_URL}/teacher/attrition/detail/${studentId}`,
    attritionAction: (alertId: number) => `${BASE_URL}/teacher/attrition/action/${alertId}`,
    uploadPhoto: `${BASE_URL}/teacher/profile/upload-photo`,
    updateProfile: `${BASE_URL}/teacher/profile`,
    changePassword: `${BASE_URL}/teacher/change-password`,
    changeUsername: `${BASE_URL}/teacher/change-username`,
    events: `${BASE_URL}/teacher/events`,
    extendCbtDistribution: (id: number) => `${BASE_URL}/teacher/cbt/distributions/${id}/extend-date`,
  },
  student: {
    dashboardOverview: `${BASE_URL}/student/dashboard-overview`,
    profile: `${BASE_URL}/student/profile`,
    attendance: `${BASE_URL}/student/attendance`,
    tasks: `${BASE_URL}/student/tasks`,
    homeworkDetail: (homeworkId: number) => `${BASE_URL}/student/homeworks/${homeworkId}`,
    uploadHomework: `${BASE_URL}/student/homeworks/upload`,
    submitHomework: (homeworkId: number) => `${BASE_URL}/student/homeworks/${homeworkId}/submit`,
    submitOnlineExam: (examId: number) => `${BASE_URL}/student/online-exams/${examId}/submit`,
    startOnlineExam: (examId: number) => `${BASE_URL}/student/online-exams/${examId}/start`,
    cbtActiveExams: (params?: string) => `${BASE_URL}/student/cbt/active-exams${params ? `?${params}` : ''}`,
    cbtTakeExam: (examId: number) => `${BASE_URL}/student/cbt/exams/${examId}/take`,
    cbtSubmitExam: (examId: number) => `${BASE_URL}/student/cbt/exams/${examId}/submit`,
    grades: `${BASE_URL}/student/grades`,
    reportCardOptions: `${BASE_URL}/student/report-card/options`,
    gradesReport: (params?: { sessionId?: number; classId?: number; termId?: number; stage?: string }) => {
      const sp = new URLSearchParams()
      if (params?.sessionId) sp.set('sessionId', String(params.sessionId))
      if (params?.classId) sp.set('classId', String(params.classId))
      if (params?.termId) sp.set('termId', String(params.termId))
      if (params?.stage) sp.set('stage', params.stage)
      const qs = sp.toString()
      return `${BASE_URL}/student/grades${qs ? `?${qs}` : ''}`
    },
    exportPdf: (
      rankingType: string,
      rankingLimit?: number,
      filters?: { sessionId?: number; classId?: number; termId?: number; stage?: string; colorMode?: 'color' | 'grayscale' }
    ) => {
      const sp = new URLSearchParams({ rankingType })
      if (rankingLimit) sp.set('rankingLimit', String(rankingLimit))
      if (filters?.sessionId) sp.set('sessionId', String(filters.sessionId))
      if (filters?.classId) sp.set('classId', String(filters.classId))
      if (filters?.termId) sp.set('termId', String(filters.termId))
      if (filters?.stage) sp.set('stage', filters.stage)
      if (filters?.colorMode) sp.set('colorMode', filters.colorMode)
      return `${BASE_URL}/student/grades/export-pdf?${sp.toString()}`
    },
    events: `${BASE_URL}/student/events`,
    teachers: `${BASE_URL}/student/teachers`,
    invoices: `${BASE_URL}/student/invoices`,
    timetable: `${BASE_URL}/student/timetable`,
    reminders: `${BASE_URL}/student/reminders`,
    toggleReminder: (id: number) => `${BASE_URL}/student/reminders/${id}/toggle`,
    createReminder: `${BASE_URL}/student/reminders`,
    deleteReminder: (id: number) => `${BASE_URL}/student/reminders/${id}`,
    messages: `${BASE_URL}/student/messages`,
    sendMessage: `${BASE_URL}/student/messages`,
    changePassword: `${BASE_URL}/student/change-password`,
    changeUsername: `${BASE_URL}/student/change-username`,
    uploadPhoto: `${BASE_URL}/student/upload-photo`,
  },
  common: {
    upload: `${BASE_URL}/upload`,
  },
  parent: {
    children: `${BASE_URL}/parent/children`,
    childProfile: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/profile`,
    childAttendance: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/attendance`,
    childTasks: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/tasks`,
    childGrades: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/grades`,
    childReportCardOptions: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/report-card/options`,
    childGradesReport: (
      studentId: number,
      params?: { sessionId?: number; classId?: number; termId?: number; stage?: string }
    ) => {
      const sp = new URLSearchParams()
      if (params?.sessionId) sp.set('sessionId', String(params.sessionId))
      if (params?.classId) sp.set('classId', String(params.classId))
      if (params?.termId) sp.set('termId', String(params.termId))
      if (params?.stage) sp.set('stage', params.stage)
      const qs = sp.toString()
      return `${BASE_URL}/parent/child/${studentId}/grades${qs ? `?${qs}` : ''}`
    },
    childExportPdf: (
      studentId: number,
      rankingType: string,
      rankingLimit?: number,
      filters?: { sessionId?: number; classId?: number; termId?: number; stage?: string; colorMode?: 'color' | 'grayscale' }
    ) => {
      const sp = new URLSearchParams({ rankingType })
      if (rankingLimit) sp.set('rankingLimit', String(rankingLimit))
      if (filters?.sessionId) sp.set('sessionId', String(filters.sessionId))
      if (filters?.classId) sp.set('classId', String(filters.classId))
      if (filters?.termId) sp.set('termId', String(filters.termId))
      if (filters?.stage) sp.set('stage', filters.stage)
      if (filters?.colorMode) sp.set('colorMode', filters.colorMode)
      return `${BASE_URL}/parent/child/${studentId}/export-pdf?${sp.toString()}`
    },
    childInvoices: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/invoices`,
    childReceiptPdf: (studentId: number, invoiceId: number, paymentId?: number | string | null) =>
      `${BASE_URL}/parent/child/${studentId}/invoices/${invoiceId}/receipt-pdf${paymentId ? `?paymentId=${encodeURIComponent(String(paymentId))}` : ''}`,
    payChildInvoice: (studentId: number, invoiceId: number) => `${BASE_URL}/parent/child/${studentId}/invoices/${invoiceId}/pay`,
    verifyChildPayment: `${BASE_URL}/parent/payments/verify`,
    childTimetable: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/timetable`,
    childTeachers: (studentId: number) => `${BASE_URL}/parent/child/${studentId}/teachers`,
    classesSections: `${BASE_URL}/parent/classes-sections`,
    siblingRequests: `${BASE_URL}/parent/sibling-requests`,
    createSiblingRequest: `${BASE_URL}/parent/sibling-requests`,
    events: `${BASE_URL}/parent/events`,
    messages: `${BASE_URL}/parent/messages`,
    sendMessage: `${BASE_URL}/parent/messages`,
    profile: `${BASE_URL}/parent/profile`,
    updateProfile: `${BASE_URL}/parent/profile`,
    changePassword: `${BASE_URL}/parent/change-password`,
  },
};

import { safeStorage } from './safeStorage';
import { getCacheBustingHeaders, appendCacheBuster } from './cacheBuster';
import { isExpiredAuthMessage, redirectExpiredSession, refreshAuthSession } from './authSession';
export { getCacheBustingHeaders, appendCacheBuster };

// Helper to get authorization headers
const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {};
  const token = safeStorage.getItem('ugbekun_token') || safeStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const impersonatedTeacherId = safeStorage.getItem('ugbekun_admin_impersonated_teacher_id');
  if (impersonatedTeacherId) {
    headers['x-admin-teacher-id'] = impersonatedTeacherId;
  }
  const adminBranchId = safeStorage.getItem('ugbekun_admin_branch_id');
  if (adminBranchId) {
    headers['x-branch-id'] = adminBranchId;
  }
  return headers;
};

export const normalizeUrl = (url: string): string => {
  if (typeof window === 'undefined') {
    return url;
  }
  // When running client-side in the browser:
  // Direct cross-origin calls to remote backend trigger CORS preflights, network drops, or cold-start timeouts resulting in "TypeError: Failed to fetch".
  // Rewrite any configured backend or onrender API URL to the same-origin Next.js proxy route /api/proxy.
  const configuredBackend = (process.env.NEXT_PUBLIC_API_URL || 'https://ugbekunsmp-backend.onrender.com/api').replace(/\/$/, '');
  if (url.startsWith(configuredBackend)) {
    const subpath = url.slice(configuredBackend.length);
    return `/api/proxy${subpath.startsWith('/') ? '' : '/'}${subpath}`;
  }
  if (/^https?:\/\/[^\/]+\.onrender\.com\/api/i.test(url)) {
    const subpath = url.replace(/^https?:\/\/[^\/]+\.onrender\.com\/api/, '');
    return `/api/proxy${subpath.startsWith('/') ? '' : '/'}${subpath}`;
  }
  return url;
};

/**
 * Robust, lightweight API client mimicking the apiSlice pattern.
 * Manages request headers, authentication tokens, and standardized error handling.
 */
export const apiSlice = {
  /**
   * GET Request
   */
  async get<T = any>(url: string, options?: RequestInit & { cacheBust?: boolean }): Promise<T> {
    const hasAbort = typeof AbortController !== 'undefined';
    const controller = hasAbort ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => {
      try { controller.abort(); } catch (e) {}
    }, 90000) : null;

    try {
      const finalUrl = normalizeUrl(options?.cacheBust ? appendCacheBuster(url) : url);
      const headers = {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...getCacheBustingHeaders(),
        ...((options?.headers as Record<string, string>) || {}),
      };

      const fetchOpts: RequestInit = {
        method: 'GET',
        headers,
        credentials: 'include',
        ...options,
      };

      if (controller && controller.signal) {
        fetchOpts.signal = controller.signal;
      }

      const response = await fetch(finalUrl, fetchOpts);
      return handleResponse<T>(response);
    } catch (err: any) {
      if (err && err.name === 'AbortError') {
        throw new Error('Connection timed out. Please check your internet connection or server availability.');
      }
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  },

  /**
   * POST Request
   */
  async post<T = any>(url: string, body: any, options?: RequestInit): Promise<T> {
    const hasAbort = typeof AbortController !== 'undefined';
    const controller = hasAbort ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => {
      try { controller.abort(); } catch (e) {}
    }, 90000) : null;

    try {
      const targetUrl = normalizeUrl(url);
      const headers = {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...((options?.headers as Record<string, string>) || {}),
      };

      const fetchOpts: RequestInit = {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        credentials: 'include',
        ...options,
      };

      if (controller && controller.signal) {
        fetchOpts.signal = controller.signal;
      }

      const response = await fetch(targetUrl, fetchOpts);
      return handleResponse<T>(response);
    } catch (err: any) {
      if (err && err.name === 'AbortError') {
        throw new Error('Server connection timed out. If using remote backend, please wait a moment for server wake up and try again.');
      }
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  },

  /**
   * PUT Request
   */
  async put<T = any>(url: string, body: any, options?: RequestInit): Promise<T> {
    const targetUrl = normalizeUrl(url);
    const response = await fetch(targetUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(options?.headers || {}),
      },
      body: JSON.stringify(body),
      credentials: 'include',
      ...options,
    });
    return handleResponse<T>(response);
  },

  /**
   * PATCH Request with automatic network resilience / retry
   */
  async patch<T = any>(url: string, body: any, options?: RequestInit & { retries?: number }): Promise<T> {
    const targetUrl = normalizeUrl(url);
    const maxRetries = options?.retries ?? 2;
    let attempt = 0;

    while (attempt <= maxRetries) {
      try {
        const response = await fetch(targetUrl, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
            ...(options?.headers || {}),
          },
          body: JSON.stringify(body),
          credentials: 'include',
          ...options,
        });
        return await handleResponse<T>(response);
      } catch (err: any) {
        attempt++;
        if (attempt > maxRetries || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
          throw err;
        }
        // Exponential backoff wait (300ms, 600ms)
        await new Promise((res) => setTimeout(res, attempt * 300));
      }
    }
    throw new Error('Network request failed after retries.');
  },

  /**
   * DELETE Request
   */
  async delete<T = any>(
    url: string,
    options?: RequestInit & { suppressErrorToast?: boolean }
  ): Promise<T> {
    const { suppressErrorToast, ...fetchOptions } = options || {};
    const targetUrl = normalizeUrl(url);
    const response = await fetch(targetUrl, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(fetchOptions.headers || {}),
      },
      credentials: 'include',
      ...fetchOptions,
    });
    return handleResponse<T>(response, { suppressErrorToast });
  },


  /**
   * Download a file (CSV, PDF, etc.) with auth headers.
   */
  async download(url: string, filename: string, options?: { cacheBust?: boolean }): Promise<void> {
    const finalUrl = normalizeUrl(options?.cacheBust ? appendCacheBuster(url) : url);
    const response = await fetch(finalUrl, {
      method: 'GET',
      headers: {
        ...getAuthHeaders(),
        ...getCacheBustingHeaders(),
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const isJson = response.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await response.json() : null;
      const errorMessage = data?.message || `Download failed with status ${response.status}`;
      if (isExpiredAuthMessage(response.status, errorMessage)) {
        redirectExpiredSession();
      }
      throw new Error(errorMessage);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },
};

/**
 * Standardized Response and Error Handler
 */
async function handleResponse<T>(
  response: Response,
  opts?: { suppressErrorToast?: boolean }
): Promise<T> {
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorMessage = data?.message || `Request failed with status ${response.status}`;
    const requestUrl = response.url || '';
    const isAuthFormRequest = /\/auth\/(login|register|forgot-password|reset-password|refresh)/i.test(requestUrl);

    if (!isAuthFormRequest && isExpiredAuthMessage(response.status, errorMessage)) {
      const refreshed = await refreshAuthSession();
      if (!refreshed) {
        redirectExpiredSession();
      }
      throw new Error(errorMessage);
    }

    if (!isAuthFormRequest && !opts?.suppressErrorToast) {
      showSystemStatus(resolveHttpStatus(response.status, errorMessage));
    }
    const error: any = new Error(errorMessage);
    error.status = response.status;
    error.code = data?.code;
    error.data = data;
    throw error;
  }

  return data as T;
}
