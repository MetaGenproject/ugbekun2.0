'use client'

import { useState, useEffect, useRef, useId } from 'react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { showSystemStatus, resolveHttpStatus } from '@/lib/systemStatus'
import { 
  Plus, 
  Settings, 
  Layers, 
  BookOpen, 
  Award, 
  Check, 
  Loader2, 
  BookMarked,
  Info,
  Sparkles,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  GraduationCap
} from 'lucide-react'
import { ClassAcademicManager } from './class-academic-manager'

interface ClassData {
  id: number
  name: string
  nameNumeric: string
  isEcd: boolean
  usesScores?: boolean
  sections: {
    section: {
      id: number
      name: string
    }
  }[]
}

interface SectionData {
  id: number
  name: string
  capacity: string | null
}

interface SubjectData {
  id: number
  name: string
  subjectCode: string
  subjectType: string
  subjectAuthor: string
}

interface SubjectAssignment {
  id: number
  class: { name: string }
  section: { name: string }
  subject: { name: string; subjectCode: string }
  teacher: { name: string }
}

interface ExamData {
  id: number
  name: string
  remark: string
  markDistribution: string
}

interface Teacher {
  id: number
  name: string
}

type SeedPresetCategory = 'nursery_primary' | 'secondary_only' | 'combined_k12'

const SEED_PRESET_DETAILS: Record<
  SeedPresetCategory,
  { title: string; badge: string; summary: string }
> = {
  nursery_primary: {
    title: 'Seed Primary School',
    badge: 'Nursery & Primary',
    summary:
      'Nursery 1, Nursery 2, and Primary 1 through Primary 6 with Sections A (Gold) & B (Silver).',
  },
  secondary_only: {
    title: 'Seed Secondary College',
    badge: 'Secondary',
    summary:
      'JSS 1, JSS 2, JSS 3, and SSS 1 through SSS 3 with Sections A (Gold) & B (Silver).',
  },
  combined_k12: {
    title: 'Seed Complete K-12',
    badge: 'K-12 Academy',
    summary:
      'Nursery 1 through SSS 3 (14 classes total) with Sections A (Gold) & B (Silver).',
  },
}

export function BranchSetup() {
  const [activeTab, setActiveTab] = useState<'classrooms' | 'subjects'>('classrooms')

  // Classes & Sections state
  const [classes, setClasses] = useState<ClassData[]>([])
  const [sections, setSections] = useState<SectionData[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [isLoadingClasses, setIsLoadingClasses] = useState(false)
  const [classError, setClassError] = useState<string | null>(null)

  // Form states
  const [newClassName, setNewClassName] = useState('')
  const [newClassNumeric, setNewClassNumeric] = useState('')
  const [newClassIsEcd, setNewClassIsEcd] = useState(false)
  const [newClassUsesScores, setNewClassUsesScores] = useState(true)
  const [newSectionName, setNewSectionName] = useState('')
  const [newSectionCapacity, setNewSectionCapacity] = useState('')
  const [isSubmittingClass, setIsSubmittingClass] = useState(false)
  const [isSubmittingSection, setIsSubmittingSection] = useState(false)
  const [isSeedingPreset, setIsSeedingPreset] = useState(false)
  const [pendingSeedCategory, setPendingSeedCategory] = useState<SeedPresetCategory | null>(null)
  const seedConfirmDialogRef = useRef<HTMLDialogElement>(null)
  const seedConfirmTitleId = useId()

  // Modals & Editing states
  const [editingClass, setEditingClass] = useState<ClassData | null>(null)
  const [deletingClassId, setDeletingClassId] = useState<number | null>(null)
  const [forceDeleteWarning, setForceDeleteWarning] = useState<{
    className: string
    message: string
    dependencies?: Record<string, number>
  } | null>(null)
  const [academicManagingClass, setAcademicManagingClass] = useState<ClassData | null>(null)

  const [editingSection, setEditingSection] = useState<SectionData | null>(null)
  const [deletingSectionId, setDeletingSectionId] = useState<number | null>(null)

  const [editingSubject, setEditingSubject] = useState<SubjectData | null>(null)
  const [deletingSubjectId, setDeletingSubjectId] = useState<number | null>(null)
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<number | null>(null)

  const [editingExam, setEditingExam] = useState<ExamData | null>(null)
  const [deletingExamId, setDeletingExamId] = useState<number | null>(null)

  const [isActionLoading, setIsActionLoading] = useState(false)

  const handleSeedPreset = async (category: SeedPresetCategory) => {
    try {
      setIsSeedingPreset(true)
      showSystemStatus({
        type: 'PROCESSING',
        title: 'Processing...',
        message: 'Seeding class and section presets for school category...',
        durationMs: 0
      })

      const res = await apiSlice.post<{ success: boolean; message: string; classesCount: number }>(
        endpoints.admin.seedClassPreset,
        { category }
      )

      if (res.success) {
        await loadClassrooms()
        showSystemStatus({
          type: 'ACTION_SUCCESS',
          title: 'Successfully completed.',
          message: res.message || 'School category classes and sections seeded successfully!'
        })
      }
    } catch (err: any) {
      showSystemStatus(resolveHttpStatus(500, err.message || 'Failed to seed class presets.'))
    } finally {
      setIsSeedingPreset(false)
      setPendingSeedCategory(null)
    }
  }

  useEffect(() => {
    const dialog = seedConfirmDialogRef.current
    if (!dialog) return
    if (pendingSeedCategory) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [pendingSeedCategory])

  // Light-dismiss fallback for browsers without native dialog closedBy support
  useEffect(() => {
    const dialog = seedConfirmDialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    let pressedOutside = false
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !isSeedingPreset) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [isSeedingPreset])

  // Allocation state
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null)
  const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>([])
  const [selectedClassIsEcd, setSelectedClassIsEcd] = useState(false)
  const [isSubmittingAllocation, setIsSubmittingAllocation] = useState(false)

  // Subjects state
  const [subjects, setSubjects] = useState<SubjectData[]>([])
  const [assignments, setAssignments] = useState<SubjectAssignment[]>([])
  const [newSubjectName, setNewSubjectName] = useState('')
  const [newSubjectCode, setNewSubjectCode] = useState('')
  const [newSubjectType, setNewSubjectType] = useState('Mandatory')
  const [newSubjectAuthor, setNewSubjectAuthor] = useState('')
  const [isSubmittingSubject, setIsSubmittingSubject] = useState(false)

  // Subject assignment form state
  const [assignClassId, setAssignClassId] = useState('')
  const [assignSectionId, setAssignSectionId] = useState('')
  const [assignTeacherId, setAssignTeacherId] = useState('')
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false)

  // Bulk subject assignment states
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([])
  const [defaultTeacherId, setDefaultTeacherId] = useState('')
  const [subjectTeacherOverrides, setSubjectTeacherOverrides] = useState<Record<number, string>>({})
  const [subjectSearchQuery, setSubjectSearchQuery] = useState('')

  // Exams state
  const [exams, setExams] = useState<ExamData[]>([])
  const [newExamName, setNewExamName] = useState('')
  const [newExamRemark, setNewExamRemark] = useState('')
  const [newExamDist, setNewExamDist] = useState<string[]>([])
  const [distInput, setDistInput] = useState('')
  const [isSubmittingExam, setIsSubmittingExam] = useState(false)

  // Exam Edit State Distributions
  const [editExamDist, setEditExamDist] = useState<string[]>([])
  const [editDistInput, setEditDistInput] = useState('')

  // Global notifications
  const [notify, setNotify] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotify({ type, message })
    setTimeout(() => setNotify(null), 5000)
  }

  // Load classrooms (classes, sections, teachers)
  async function loadClassrooms() {
    setIsLoadingClasses(true)
    setClassError(null)
    try {
      const res = await apiSlice.get<{ success: boolean; classes: ClassData[]; sections: SectionData[] }>(
        endpoints.admin.classesSections
      )
      setClasses(res.classes)
      setSections(res.sections)

      // Fetch teachers for curriculum dropdown
      const tRes = await apiSlice.get<{ success: boolean; data: { teachers: Teacher[] } }>(
        endpoints.admin.teachersStaff
      )
      setTeachers(tRes.data.teachers || [])
    } catch (err) {
      setClassError(err instanceof Error ? err.message : 'Failed to load branch configuration.')
    } finally {
      setIsLoadingClasses(false)
    }
  }

  // Load Subjects & Curriculum Assigns
  async function loadSubjects() {
    try {
      const res = await apiSlice.get<{ success: boolean; subjects: SubjectData[]; assignments: SubjectAssignment[] }>(
        endpoints.admin.subjects
      )
      setSubjects(res.subjects || [])
      setAssignments(res.assignments || [])
    } catch (err) {
      showNotification('error', 'Failed to load curriculum subjects.')
    }
  }

  // Load Exams
  async function loadExams() {
    try {
      const res = await apiSlice.get<{ success: boolean; exams: ExamData[] }>(
        endpoints.admin.exams
      )
      setExams(res.exams || [])
    } catch (err) {
      showNotification('error', 'Failed to load exams matrix.')
    }
  }

  useEffect(() => {
    loadClassrooms()
  }, [])

  useEffect(() => {
    if (activeTab === 'subjects') {
      loadSubjects()
    }
  }, [activeTab])

  // Create Class
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newClassName) return

    setIsSubmittingClass(true)
    try {
      await apiSlice.post(endpoints.admin.classes, {
        name: newClassName,
        nameNumeric: newClassNumeric,
        isEcd: newClassIsEcd,
        usesScores: newClassUsesScores,
      })
      setNewClassName('')
      setNewClassNumeric('')
      setNewClassIsEcd(false)
      setNewClassUsesScores(true)
      showNotification('success', 'Academic Class successfully registered!')
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to create class.')
    } finally {
      setIsSubmittingClass(false)
    }
  }

  // Update Class
  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingClass) return

    setIsActionLoading(true)
    try {
      await apiSlice.put(endpoints.admin.classDetail(editingClass.id), {
        name: editingClass.name,
        nameNumeric: editingClass.nameNumeric,
        isEcd: editingClass.isEcd,
        usesScores: editingClass.usesScores,
      })
      showNotification('success', 'Class updated successfully!')
      setEditingClass(null)
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update class.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Delete Class
  const handleDeleteClass = async (id: number, force = false) => {
    setIsActionLoading(true)
    try {
      await apiSlice.delete(endpoints.admin.classDetail(id, force), {
        suppressErrorToast: !force,
      })
      showNotification('success', 'Class deleted successfully!')
      setDeletingClassId(null)
      setForceDeleteWarning(null)
      if (selectedClassId === id) setSelectedClassId(null)
      await loadClassrooms()
    } catch (err: any) {
      if (!force && err?.status === 409 && err?.data?.requiresForce) {
        setForceDeleteWarning({
          className: err.data.className || 'this class',
          message: err.data.message || 'This class still has linked student or academic records.',
          dependencies: err.data.dependencies,
        })
        return
      }
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete class.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Create Section
  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSectionName) return

    setIsSubmittingSection(true)
    try {
      await apiSlice.post(endpoints.admin.sections, {
        name: newSectionName,
        capacity: newSectionCapacity,
      })
      setNewSectionName('')
      setNewSectionCapacity('')
      showNotification('success', 'Class Section successfully registered!')
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to create section.')
    } finally {
      setIsSubmittingSection(false)
    }
  }

  // Update Section
  const handleUpdateSection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSection) return

    setIsActionLoading(true)
    try {
      await apiSlice.put(endpoints.admin.sectionDetail(editingSection.id), {
        name: editingSection.name,
        capacity: editingSection.capacity,
      })
      showNotification('success', 'Section updated successfully!')
      setEditingSection(null)
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update section.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Delete Section
  const handleDeleteSection = async (id: number) => {
    setIsActionLoading(true)
    try {
      await apiSlice.delete(endpoints.admin.sectionDetail(id))
      showNotification('success', 'Section deleted successfully!')
      setDeletingSectionId(null)
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete section.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Handle Class Click for allocation
  const handleSelectClass = (cls: ClassData) => {
    setSelectedClassId(cls.id)
    setSelectedSectionIds(cls.sections.map(s => s.section.id))
    setSelectedClassIsEcd(cls.isEcd)
  }

  // Handle allocation submission
  const handleSaveAllocation = async () => {
    if (!selectedClassId) return

    setIsSubmittingAllocation(true)
    try {
      await apiSlice.post(endpoints.admin.allocateSections, {
        classId: selectedClassId,
        sectionIds: selectedSectionIds,
      })
      await apiSlice.post(endpoints.admin.toggleEcdClass, {
        classId: selectedClassId,
        isEcd: selectedClassIsEcd,
      })
      
      showNotification('success', 'Classroom configuration updated successfully!')
      setSelectedClassId(null)
      await loadClassrooms()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to save classroom configurations.')
    } finally {
      setIsSubmittingAllocation(false)
    }
  }

  // Create Subject
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSubjectName || !newSubjectCode) return

    setIsSubmittingSubject(true)
    try {
      await apiSlice.post(endpoints.admin.subjects, {
        name: newSubjectName,
        subjectCode: newSubjectCode,
        subjectType: newSubjectType,
        subjectAuthor: newSubjectAuthor,
      })
      setNewSubjectName('')
      setNewSubjectCode('')
      setNewSubjectAuthor('')
      showNotification('success', 'Academic Subject successfully created!')
      await loadSubjects()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to create subject.')
    } finally {
      setIsSubmittingSubject(false)
    }
  }

  // Update Subject
  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSubject) return

    setIsActionLoading(true)
    try {
      await apiSlice.put(endpoints.admin.subjectDetail(editingSubject.id), {
        name: editingSubject.name,
        subjectCode: editingSubject.subjectCode,
        subjectType: editingSubject.subjectType,
        subjectAuthor: editingSubject.subjectAuthor,
      })
      showNotification('success', 'Subject updated successfully!')
      setEditingSubject(null)
      await loadSubjects()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update subject.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Delete Subject
  const handleDeleteSubject = async (id: number) => {
    setIsActionLoading(true)
    try {
      await apiSlice.delete(endpoints.admin.subjectDetail(id))
      showNotification('success', 'Subject deleted successfully!')
      setDeletingSubjectId(null)
      await loadSubjects()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete subject.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Delete Assignment
  const handleDeleteAssignment = async (id: number) => {
    setIsActionLoading(true)
    try {
      await apiSlice.delete(endpoints.admin.deleteSubjectAssign(id))
      showNotification('success', 'Course assignment unlinked successfully!')
      setDeletingAssignmentId(null)
      await loadSubjects()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to remove assignment.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Assign Subjects to Class/Section (Bulk)
  const handleAssignSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignClassId || !assignSectionId) {
      showNotification('error', 'Please select Class and Section.')
      return
    }

    if (selectedSubjectIds.length === 0) {
      showNotification('error', 'Please select at least one subject to assign.')
      return
    }

    const assignmentsList = []
    for (const subId of selectedSubjectIds) {
      const teacherId = subjectTeacherOverrides[subId] || defaultTeacherId || null
      assignmentsList.push({
        subjectId: subId,
        teacherId: teacherId ? Number(teacherId) : null
      })
    }

    setIsSubmittingAssign(true)
    try {
      await apiSlice.post(endpoints.admin.assignSubjectBulk, {
        classId: Number(assignClassId),
        sectionId: Number(assignSectionId),
        assignments: assignmentsList,
      })
      setSelectedSubjectIds([])
      setSubjectTeacherOverrides({})
      setDefaultTeacherId('')
      showNotification('success', `${assignmentsList.length} subjects assigned successfully!`)
      await loadSubjects()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to assign subjects.')
    } finally {
      setIsSubmittingAssign(false)
    }
  }

  // Create Exam
  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExamName || newExamDist.length === 0) {
      showNotification('error', 'Exam name and at least one mark distribution metric is required.')
      return
    }

    setIsSubmittingExam(true)
    try {
      await apiSlice.post(endpoints.admin.exams, {
        name: newExamName,
        remark: newExamRemark,
        markDistribution: newExamDist,
      })
      setNewExamName('')
      setNewExamRemark('')
      setNewExamDist([])
      showNotification('success', 'Exam configuration matrix successfully defined!')
      await loadExams()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to create exam matrix.')
    } finally {
      setIsSubmittingExam(false)
    }
  }

  // Update Exam
  const handleUpdateExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingExam) return

    setIsActionLoading(true)
    try {
      await apiSlice.put(endpoints.admin.examDetail(editingExam.id), {
        name: editingExam.name,
        remark: editingExam.remark,
        markDistribution: editExamDist,
      })
      showNotification('success', 'Exam matrix updated successfully!')
      setEditingExam(null)
      await loadExams()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update exam.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Delete Exam
  const handleDeleteExam = async (id: number) => {
    setIsActionLoading(true)
    try {
      await apiSlice.delete(endpoints.admin.examDetail(id))
      showNotification('success', 'Exam matrix deleted successfully!')
      setDeletingExamId(null)
      await loadExams()
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete exam.')
    } finally {
      setIsActionLoading(false)
    }
  }

  // Add Distribution Chip
  const addDistChip = () => {
    if (!distInput.trim()) return
    if (newExamDist.includes(distInput.trim())) return
    setNewExamDist([...newExamDist, distInput.trim()])
    setDistInput('')
  }

  const addEditDistChip = () => {
    if (!editDistInput.trim()) return
    if (editExamDist.includes(editDistInput.trim())) return
    setEditExamDist([...editExamDist, editDistInput.trim()])
    setEditDistInput('')
  }

  const filteredSubjects = subjects.filter(sub => 
    sub.name.toLowerCase().includes(subjectSearchQuery.toLowerCase()) ||
    sub.subjectCode.toLowerCase().includes(subjectSearchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute right-0 top-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl opacity-60" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Branch Setup Desk</h1>
            <p className="text-slate-500 text-sm font-medium">Configure classes, subjects, allocations, and grading structures for your school.</p>
          </div>
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 p-1 rounded-xl">
            <button 
              onClick={() => setActiveTab('classrooms')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${activeTab === 'classrooms' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Layers size={14} /> Classrooms
            </button>
            <button 
              onClick={() => setActiveTab('subjects')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-xs transition duration-200 cursor-pointer ${activeTab === 'subjects' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <BookOpen size={14} /> Curriculum
            </button>
          </div>
        </div>
      </div>

      {/* Global Notifications */}
      {notify && (
        <div className={`fixed bottom-4 right-4 z-50 rounded-xl border px-4 py-3.5 shadow-xl flex items-center gap-3 animate-slide-up font-semibold text-sm ${notify.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
          <div className={`w-2 h-2 rounded-full ${notify.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          {notify.message}
        </div>
      )}

      {isLoadingClasses ? (
        <div className="flex flex-col items-center justify-center p-20 gap-3">
          <Loader2 className="animate-spin text-blue-600" size={32} />
          <p className="text-slate-500 text-sm font-semibold">Loading branch config...</p>
        </div>
      ) : classError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 font-medium">
          {classError}
        </div>
      ) : (
        <>
          {/* CLASSROOMS TAB */}
          {activeTab === 'classrooms' && (
            <div className="space-y-6">
              {/* One-Click School Category Seeder Banner */}
              <div className="rounded-2xl border border-cyan-200/80 bg-gradient-to-r from-cyan-950 via-slate-900 to-indigo-950 p-6 shadow-md text-white space-y-4 font-sans">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-base text-white flex items-center gap-2">
                      <Sparkles className="text-cyan-400" size={20} /> One-Click School Category Class & Section Seeder
                    </h3>
                    <p className="text-slate-300 text-xs mt-1">
                      Instantly populate all standard classes and sections (A & B) for your school category in 1 click!
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {/* Option 1: Nursery & Primary */}
                  <div
                    onClick={() => !isSeedingPreset && setPendingSeedCategory('nursery_primary')}
                    className="p-4 rounded-xl border border-cyan-500/30 bg-slate-900/80 hover:bg-slate-800/90 hover:border-cyan-400 transition cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl">🏫</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                        Primary
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-white group-hover:text-cyan-300">Nursery & Primary School</h4>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Seeds Nursery 1, Nursery 2, Primary 1 through Primary 6 with Sections A (Gold) & B (Silver).
                    </p>
                    <button
                      type="button"
                      disabled={isSeedingPreset}
                      className="w-full py-1.5 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1 mt-2 cursor-pointer"
                    >
                      {isSeedingPreset ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      <span>Seed Primary School</span>
                    </button>
                  </div>

                  {/* Option 2: Secondary Only */}
                  <div
                    onClick={() => !isSeedingPreset && setPendingSeedCategory('secondary_only')}
                    className="p-4 rounded-xl border border-indigo-500/30 bg-slate-900/80 hover:bg-slate-800/90 hover:border-indigo-400 transition cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl">🏛️</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                        Secondary
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-white group-hover:text-indigo-300">Secondary College</h4>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Seeds JSS 1, JSS 2, JSS 3, SSS 1, SSS 2, SSS 3 with Sections A (Gold) & B (Silver).
                    </p>
                    <button
                      type="button"
                      disabled={isSeedingPreset}
                      className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1 mt-2 cursor-pointer"
                    >
                      {isSeedingPreset ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      <span>Seed Secondary College</span>
                    </button>
                  </div>

                  {/* Option 3: Combined K-12 */}
                  <div
                    onClick={() => !isSeedingPreset && setPendingSeedCategory('combined_k12')}
                    className="p-4 rounded-xl border border-emerald-500/30 bg-slate-900/80 hover:bg-slate-800/90 hover:border-emerald-400 transition cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl">🎓</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        K-12 Academy
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-white group-hover:text-emerald-300">Combined K-12 Institution</h4>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Full suite: Nursery 1 to SSS 3 (14 classes total) with Sections A (Gold) & B (Silver).
                    </p>
                    <button
                      type="button"
                      disabled={isSeedingPreset}
                      className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1 mt-2 cursor-pointer"
                    >
                      {isSeedingPreset ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      <span>Seed Complete K-12</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Class & Section Creation Forms & Sections Management */}
                <div className="space-y-6 lg:col-span-1">
                  {/* Create Class Card */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Plus size={16} className="text-blue-600" /> Create New Class
                    </h3>
                    <form onSubmit={handleCreateClass} className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Class Name</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Primary 1, Nursery 2" 
                          value={newClassName}
                          onChange={e => setNewClassName(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Numeric Value</label>
                        <input 
                          type="number" 
                          placeholder="e.g. 1, 2" 
                          value={newClassNumeric}
                          onChange={e => setNewClassNumeric(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                        />
                      </div>
                      <div className="flex items-center gap-2 py-1">
                        <input 
                          type="checkbox" 
                          id="newClassIsEcd"
                          checked={newClassIsEcd}
                          onChange={e => {
                            const checked = e.target.checked
                            setNewClassIsEcd(checked)
                            if (checked) setNewClassUsesScores(false)
                          }}
                          className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                        <label htmlFor="newClassIsEcd" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                          ECD / Montessori Class
                        </label>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                        <div>
                          <label htmlFor="newClassUsesScores" className="text-xs font-bold text-slate-800 block cursor-pointer select-none">
                            Uses Numerical Scores
                          </label>
                          <p className="text-[10px] text-slate-500">
                            {newClassUsesScores ? 'Continuous Assessment & Exams' : 'Zero-Score Qualitative Comments'}
                          </p>
                        </div>
                        <input 
                          type="checkbox" 
                          id="newClassUsesScores"
                          checked={newClassUsesScores}
                          onChange={e => setNewClassUsesScores(e.target.checked)}
                          className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isSubmittingClass}
                        className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm shadow-blue-500/10"
                      >
                        {isSubmittingClass ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                        Save Class
                      </button>
                    </form>
                  </div>

                  {/* Sections Desk Card (Create, Read, Edit, Delete Sections) */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                    <h3 className="text-sm font-black text-slate-900 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Plus size={16} className="text-amber-600" /> Sections Desk
                      </span>
                      <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        {sections.length} Active
                      </span>
                    </h3>
                    <form onSubmit={handleCreateSection} className="space-y-3 pb-2 border-b border-slate-100">
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Section Name</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Gold, A, Silver" 
                          value={newSectionName}
                          onChange={e => setNewSectionName(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Capacity</label>
                        <input 
                          type="number" 
                          placeholder="e.g. 40" 
                          value={newSectionCapacity}
                          onChange={e => setNewSectionCapacity(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                        />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isSubmittingSection}
                        className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                      >
                        {isSubmittingSection ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                        Save Section
                      </button>
                    </form>

                    {/* Section List with Edit & Delete */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-500 block">Existing Sections:</span>
                      {sections.length === 0 ? (
                        <p className="text-xs text-slate-400 font-semibold italic">No sections created yet.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {sections.map(sec => (
                            <div key={sec.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100/80 transition text-xs">
                              <div>
                                <span className="font-bold text-slate-800">{sec.name}</span>
                                {sec.capacity && <span className="text-[10px] text-slate-400 font-semibold ml-2">(Cap: {sec.capacity})</span>}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingSection(sec)}
                                  className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-white transition cursor-pointer"
                                  title="Edit Section"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingSectionId(sec.id)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white transition cursor-pointer"
                                  title="Delete Section"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Class & Section Listing Workspace */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                    <h3 className="text-sm font-black text-slate-900 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Settings size={16} className="text-blue-600" /> Classrooms Allocation Map
                      </span>
                      <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        {classes.length} Classes Registered
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">Click on a Class below to manage and allocate sections to it, or use the Edit/Delete actions.</p>
                    
                    {classes.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 text-sm font-semibold bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No classes configured yet. Create one on the left panel or use the One-Click Seeder.
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-4">
                        {classes.map(cls => (
                          <div 
                            key={cls.id}
                            className={`p-4 rounded-xl border transition duration-200 flex flex-col justify-between min-h-32 hover:shadow-md ${selectedClassId === cls.id ? 'border-blue-500 bg-blue-50/30 ring-1 ring-blue-500' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div onClick={() => handleSelectClass(cls)} className="cursor-pointer flex-1">
                                <span className="text-xs font-bold text-slate-400">Class ID #{cls.id}</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <h4 className="font-extrabold text-slate-800 text-base">{cls.name}</h4>
                                  {cls.isEcd && (
                                    <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-full font-bold uppercase">ECD</span>
                                  )}
                                  {cls.usesScores === false ? (
                                    <span className="text-[9px] bg-purple-100 text-purple-800 border border-purple-200 px-1.5 py-0.5 rounded-full font-bold">
                                      Qualitative Comments
                                    </span>
                                  ) : (
                                    <span className="text-[9px] bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded-full font-medium">
                                      Scores
                                    </span>
                                  )}
                                </div>
                              </div>
                              {/* Edit & Delete Class Buttons */}
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setEditingClass(cls)
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition cursor-pointer"
                                  title="Edit Class"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setForceDeleteWarning(null)
                                    setDeletingClassId(cls.id)
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition cursor-pointer"
                                  title="Delete Class"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>

                            <div onClick={() => handleSelectClass(cls)} className="cursor-pointer flex flex-wrap gap-1 mt-3">
                              {cls.sections.length === 0 ? (
                                <span className="text-[10px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded-md font-bold uppercase">No sections allocated</span>
                              ) : (
                                cls.sections.map(s => (
                                  <span key={s.section.id} className="text-[10px] bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md font-bold uppercase">
                                    Section {s.section.name}
                                  </span>
                                ))
                              )}
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 mt-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setAcademicManagingClass(cls)
                                }}
                                className="flex-1 py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-indigo-200/60"
                              >
                                <GraduationCap size={14} /> Academic & Teachers
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleSelectClass(cls)
                                }}
                                className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                                title="Manage Sections"
                              >
                                <Layers size={13} /> Sections
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section Allocation Overlay */}
                  {selectedClassId !== null && (
                    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-slate-900 text-sm">
                          Allocate Sections for: <span className="text-blue-600">{classes.find(c => c.id === selectedClassId)?.name}</span>
                        </h4>
                        <button 
                          onClick={() => setSelectedClassId(null)}
                          className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer flex items-center gap-1"
                        >
                          <X size={14} /> Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                        {sections.map(sec => {
                          const isSelected = selectedSectionIds.includes(sec.id)
                          return (
                            <div
                              key={sec.id}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedSectionIds(selectedSectionIds.filter(id => id !== sec.id))
                                } else {
                                  setSelectedSectionIds([...selectedSectionIds, sec.id])
                                }
                              }}
                              className={`p-3 rounded-lg border text-center transition cursor-pointer font-bold text-xs flex flex-col justify-center gap-1 ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                            >
                              <span>{sec.name}</span>
                              {sec.capacity && <span className={`text-[10px] font-semibold ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>Max {sec.capacity}</span>}
                            </div>
                          )
                        })}
                      </div>

                      <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <input 
                          type="checkbox" 
                          id="selectedClassIsEcd"
                          checked={selectedClassIsEcd}
                          onChange={e => setSelectedClassIsEcd(e.target.checked)}
                          className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer"
                        />
                        <div className="space-y-0.5">
                          <label htmlFor="selectedClassIsEcd" className="text-xs font-bold text-slate-800 cursor-pointer select-none">
                            Designate as ECD / Montessori Class
                          </label>
                          <p className="text-[10px] text-slate-400 font-medium leading-normal">
                            ECD classes reject numerical grading and enable the qualitative descriptive assessment rubric.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={handleSaveAllocation}
                        disabled={isSubmittingAllocation}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                      >
                        {isSubmittingAllocation ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        Save Allocations
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CURRICULUM TAB */}
          {activeTab === 'subjects' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Forms side & Subjects CRUD list */}
              <div className="space-y-6 lg:col-span-1">
                {/* Create Subject Card */}
                <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Plus size={16} className="text-blue-600" /> Create Subject
                  </h3>
                  <form onSubmit={handleCreateSubject} className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1">Subject Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Mathematics, Basic Science" 
                        value={newSubjectName}
                        onChange={e => setNewSubjectName(e.target.value)}
                        className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1">Subject Code</label>
                      <input 
                        type="text" 
                        placeholder="e.g. MTH101, SCI202" 
                        value={newSubjectCode}
                        onChange={e => setNewSubjectCode(e.target.value)}
                        className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1">Subject Type</label>
                      <select 
                        value={newSubjectType}
                        onChange={e => setNewSubjectType(e.target.value)}
                        className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                      >
                        <option value="Mandatory">Mandatory</option>
                        <option value="Elective">Elective</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1">Author / Textbook</label>
                      <input 
                        type="text" 
                        placeholder="e.g. MacMillan Publications" 
                        value={newSubjectAuthor}
                        onChange={e => setNewSubjectAuthor(e.target.value)}
                        className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                      />
                    </div>
                    <button 
                      type="submit" 
                      disabled={isSubmittingSubject}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm shadow-blue-500/10"
                    >
                      {isSubmittingSubject ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                      Save Subject
                    </button>
                  </form>
                </div>

                {/* Manage Existing Subjects Desk */}
                <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-900 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <BookOpen size={16} className="text-indigo-600" /> Registered Subjects
                    </span>
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {subjects.length} Total
                    </span>
                  </h3>
                  {subjects.length === 0 ? (
                    <p className="text-xs text-slate-400 font-semibold italic">No subjects created yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {subjects.map(sub => (
                        <div key={sub.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100/80 transition text-xs">
                          <div>
                            <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                              {sub.name}
                              <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-bold uppercase">{sub.subjectCode}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                              Type: {sub.subjectType} {sub.subjectAuthor ? `| Author: ${sub.subjectAuthor}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingSubject(sub)}
                              className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-white transition cursor-pointer"
                              title="Edit Subject"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingSubjectId(sub.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white transition cursor-pointer"
                              title="Delete Subject"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Assignments List view */}
              <div className="lg:col-span-2 space-y-6">
                {/* Allocate Subject to Class-Section-Teacher (Bulk) */}
                <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <BookMarked size={16} className="text-amber-600" /> Assign to Curriculum (Bulk)
                  </h3>
                  <form onSubmit={handleAssignSubject} className="space-y-4">
                    {/* Class & Section Selectors */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Select Class</label>
                        <select 
                          value={assignClassId}
                          onChange={e => {
                            setAssignClassId(e.target.value)
                            setAssignSectionId('')
                          }}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                          required
                        >
                          <option value="">-- Choose Class --</option>
                          {classes.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Select Section</label>
                        <select 
                          value={assignSectionId}
                          onChange={e => setAssignSectionId(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                          required
                        >
                          <option value="">-- Choose Section --</option>
                          {sections.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Global Default Teacher</label>
                        <select 
                          value={defaultTeacherId}
                          onChange={e => setDefaultTeacherId(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                        >
                          <option value="">-- Choose Default Teacher --</option>
                          {teachers.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Subjects Checklist Header & Filter */}
                    <div className="border-t border-slate-100 pt-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="text-xs font-bold text-slate-700">Select Subjects to Assign</span>
                        <div className="flex items-center gap-2">
                          <input 
                            type="text" 
                            placeholder="Search subjects..." 
                            value={subjectSearchQuery}
                            onChange={e => setSubjectSearchQuery(e.target.value)}
                            className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 w-48 font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const filteredIds = filteredSubjects.map(s => s.id)
                              const allSelected = filteredIds.every(id => selectedSubjectIds.includes(id))
                              if (allSelected) {
                                setSelectedSubjectIds(prev => prev.filter(id => !filteredIds.includes(id)))
                              } else {
                                setSelectedSubjectIds(prev => Array.from(new Set([...prev, ...filteredIds])))
                              }
                            }}
                            className="text-[10px] font-black uppercase bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg transition"
                          >
                            Toggle Select All
                          </button>
                        </div>
                      </div>

                      {/* Subjects Scrollable Container */}
                      <div className="max-h-[300px] overflow-y-auto border border-slate-100 rounded-lg divide-y divide-slate-100 pr-1">
                        {filteredSubjects.length === 0 ? (
                          <div className="p-6 text-center text-slate-400 text-xs font-semibold">No subjects match search criteria.</div>
                        ) : (
                          filteredSubjects.map(sub => {
                            const isChecked = selectedSubjectIds.includes(sub.id)
                            const isOptional = sub.subjectType?.toLowerCase() === 'optional' || sub.subjectType?.toLowerCase() === 'elective'

                            return (
                              <div key={sub.id} className={`flex items-center justify-between p-3 transition ${isChecked ? 'bg-blue-50/20' : 'hover:bg-slate-50/50'}`}>
                                <div className="flex items-center gap-3">
                                  <input 
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      if (isChecked) {
                                        setSelectedSubjectIds(prev => prev.filter(id => id !== sub.id))
                                      } else {
                                        setSelectedSubjectIds(prev => [...prev, sub.id])
                                      }
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                                  />
                                  <div>
                                    <div className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
                                      {sub.name}
                                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                                        isOptional 
                                          ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                      }`}>
                                        {sub.subjectType}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-bold uppercase">{sub.subjectCode}</div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-slate-400">Teacher:</span>
                                  <select
                                    value={subjectTeacherOverrides[sub.id] || ''}
                                    onChange={e => {
                                      setSubjectTeacherOverrides(prev => ({
                                        ...prev,
                                        [sub.id]: e.target.value
                                      }))
                                    }}
                                    disabled={!isChecked}
                                    className="text-xs px-2 py-1 rounded-md border border-slate-200 bg-white font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                                  >
                                    <option value="">{defaultTeacherId ? `Default` : '-- Choose Teacher --'}</option>
                                    {teachers.map(t => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={isSubmittingAssign}
                      className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {isSubmittingAssign ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      Link Selected Coursework ({selectedSubjectIds.length} Checked)
                    </button>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <BookOpen size={16} className="text-blue-600" /> Active Course Assignments
                  </h3>
                  {assignments.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-sm font-semibold bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No subjects assigned to any class-sections yet. Complete the assignment form above.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                            <th className="pb-3">Class/Section</th>
                            <th className="pb-3">Subject Details</th>
                            <th className="pb-3">Assigned Faculty</th>
                            <th className="pb-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                          {assignments.map(a => (
                            <tr key={a.id} className="hover:bg-slate-50/50">
                              <td className="py-3.5">
                                <span className="text-slate-950 font-bold">{a.class?.name || 'Class'}</span>
                                <span className="text-xs text-slate-400 ml-1.5 bg-slate-100 px-1.5 py-0.5 rounded-md font-bold uppercase">Sec {a.section?.name || 'A'}</span>
                              </td>
                              <td className="py-3.5">
                                <div className="text-slate-950 font-extrabold">{a.subject?.name || 'Subject'}</div>
                                <div className="text-[10px] text-slate-400 uppercase font-black">{a.subject?.subjectCode || ''}</div>
                              </td>
                              <td className="py-3.5 text-blue-600 font-bold">{a.teacher?.name || 'Unassigned'}</td>
                              <td className="py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setDeletingAssignmentId(a.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                  title="Unlink Assignment"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* EDIT CLASS MODAL */}
      {editingClass && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Pencil size={18} className="text-blue-600" /> Edit Class #{editingClass.id}
              </h3>
              <button onClick={() => setEditingClass(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateClass} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Class Name</label>
                <input 
                  type="text" 
                  value={editingClass.name}
                  onChange={e => setEditingClass({ ...editingClass, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Numeric Value</label>
                <input 
                  type="number" 
                  value={editingClass.nameNumeric || ''}
                  onChange={e => setEditingClass({ ...editingClass, nameNumeric: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                />
              </div>
              <div className="flex items-center gap-2 py-1">
                <input 
                  type="checkbox" 
                  id="editClassIsEcd"
                  checked={editingClass.isEcd}
                  onChange={e => {
                    const checked = e.target.checked
                    setEditingClass({
                      ...editingClass,
                      isEcd: checked,
                      ...(checked ? { usesScores: false } : {}),
                    })
                  }}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="editClassIsEcd" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                  ECD / Montessori Class
                </label>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <div>
                  <label htmlFor="editClassUsesScores" className="text-xs font-bold text-slate-800 block cursor-pointer select-none">
                    Uses Numerical Scores
                  </label>
                  <p className="text-[10px] text-slate-500">
                    {editingClass.usesScores ?? true ? 'Continuous Assessment & Exams' : 'Zero-Score Qualitative Comments'}
                  </p>
                </div>
                <input 
                  type="checkbox" 
                  id="editClassUsesScores"
                  checked={editingClass.usesScores ?? true}
                  onChange={e => setEditingClass({ ...editingClass, usesScores: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Update Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CLASS MODAL */}
      {deletingClassId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 text-center animate-scale-up">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${forceDeleteWarning ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                {forceDeleteWarning
                  ? `Linked Records Found in ${forceDeleteWarning.className}`
                  : 'Delete Academic Class?'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {forceDeleteWarning
                  ? forceDeleteWarning.message
                  : 'This will permanently delete the class and unallocate linked sections and subjects.'}
              </p>
              {forceDeleteWarning?.dependencies && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  {Object.entries(forceDeleteWarning.dependencies)
                    .filter(([, count]) => Number(count) > 0)
                    .map(([key, count]) => (
                      <span
                        key={key}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
                      >
                        {count} {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </span>
                    ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => {
                  setDeletingClassId(null)
                  setForceDeleteWarning(null)
                }}
                className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteClass(deletingClassId, Boolean(forceDeleteWarning))}
                disabled={isActionLoading}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                {forceDeleteWarning ? 'Force Delete Class' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT SECTION MODAL */}
      {editingSection && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Pencil size={18} className="text-amber-600" /> Edit Section #{editingSection.id}
              </h3>
              <button onClick={() => setEditingSection(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateSection} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Section Name</label>
                <input 
                  type="text" 
                  value={editingSection.name}
                  onChange={e => setEditingSection({ ...editingSection, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Capacity</label>
                <input 
                  type="number" 
                  value={editingSection.capacity || ''}
                  onChange={e => setEditingSection({ ...editingSection, capacity: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Update Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SECTION MODAL */}
      {deletingSectionId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Delete Section?</h3>
              <p className="text-xs text-slate-500 mt-1">This will delete the section and remove its allocations from classes.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingSectionId(null)}
                className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSection(deletingSectionId)}
                disabled={isActionLoading}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT SUBJECT MODAL */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Pencil size={18} className="text-blue-600" /> Edit Subject #{editingSubject.id}
              </h3>
              <button onClick={() => setEditingSubject(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateSubject} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Subject Name</label>
                <input 
                  type="text" 
                  value={editingSubject.name}
                  onChange={e => setEditingSubject({ ...editingSubject, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Subject Code</label>
                <input 
                  type="text" 
                  value={editingSubject.subjectCode}
                  onChange={e => setEditingSubject({ ...editingSubject, subjectCode: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Subject Type</label>
                <select 
                  value={editingSubject.subjectType}
                  onChange={e => setEditingSubject({ ...editingSubject, subjectType: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                >
                  <option value="Mandatory">Mandatory</option>
                  <option value="Elective">Elective</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Author / Textbook</label>
                <input 
                  type="text" 
                  value={editingSubject.subjectAuthor || ''}
                  onChange={e => setEditingSubject({ ...editingSubject, subjectAuthor: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSubject(null)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Update Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SUBJECT MODAL */}
      {deletingSubjectId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Delete Subject?</h3>
              <p className="text-xs text-slate-500 mt-1">This will permanently delete the subject and remove all its curriculum assignments.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingSubjectId(null)}
                className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSubject(deletingSubjectId)}
                disabled={isActionLoading}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE ASSIGNMENT MODAL */}
      {deletingAssignmentId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Unlink Course Assignment?</h3>
              <p className="text-xs text-slate-500 mt-1">This will remove this subject allocation from the selected class and section.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingAssignmentId(null)}
                className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteAssignment(deletingAssignmentId)}
                disabled={isActionLoading}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Unlink Course
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT EXAM MODAL */}
      {editingExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Pencil size={18} className="text-blue-600" /> Edit Exam Matrix #{editingExam.id}
              </h3>
              <button onClick={() => setEditingExam(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateExam} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Exam Name</label>
                <input 
                  type="text" 
                  value={editingExam.name}
                  onChange={e => setEditingExam({ ...editingExam, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 font-semibold"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Mark Evaluation Metrics (Distributions)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="e.g. Classwork, Exam" 
                    value={editDistInput}
                    onChange={e => setEditDistInput(e.target.value)}
                    className="flex-1 text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50"
                  />
                  <button 
                    type="button"
                    onClick={addEditDistChip}
                    className="px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-extrabold text-xs cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {editExamDist.map((chip, idx) => (
                    <span 
                      key={idx} 
                      onClick={() => setEditExamDist(editExamDist.filter((_, i) => i !== idx))}
                      className="text-[10px] bg-blue-50 border border-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded-full flex items-center gap-1.5 cursor-pointer hover:bg-rose-50 hover:border-rose-100 hover:text-rose-600 transition"
                    >
                      {chip} <span className="font-extrabold">×</span>
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Remarks / Description</label>
                <textarea 
                  value={editingExam.remark || ''}
                  onChange={e => setEditingExam({ ...editingExam, remark: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-slate-50 h-20 resize-none font-semibold"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingExam(null)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Update Matrix
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE EXAM MODAL */}
      {deletingExamId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Delete Exam Matrix?</h3>
              <p className="text-xs text-slate-500 mt-1">This will permanently delete this academic examination structure.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingExamId(null)}
                className="flex-1 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteExam(deletingExamId)}
                disabled={isActionLoading}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLASS ACADEMIC & TEACHERS SETUP MODAL */}
      {academicManagingClass && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-4xl my-auto">
            <ClassAcademicManager
              classId={academicManagingClass.id}
              className={academicManagingClass.name}
              allClasses={classes.map(c => ({ id: c.id, name: c.name }))}
              onClose={() => setAcademicManagingClass(null)}
              onUpdated={async () => {
                await loadSubjects()
              }}
            />
          </div>
        </div>
      )}
      {/* SEED CATEGORY CONFIRMATION DIALOG */}
      <dialog
        ref={seedConfirmDialogRef}
        aria-labelledby={seedConfirmTitleId}
        {...({ closedby: isSeedingPreset ? 'none' : 'any' } as Record<string, string>)}
        onCancel={(e) => {
          if (isSeedingPreset) e.preventDefault()
        }}
        onClose={() => {
          const dialog = seedConfirmDialogRef.current
          if (dialog) dialog.returnValue = ''
          if (!isSeedingPreset) setPendingSeedCategory(null)
        }}
        className="m-auto p-0 bg-transparent border-0 max-w-md w-[calc(100%-2rem)] rounded-2xl shadow-2xl overflow-visible"
      >
        {pendingSeedCategory && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-left animate-scale-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-50 text-cyan-700 border border-cyan-200 mb-1">
                    {SEED_PRESET_DETAILS[pendingSeedCategory].badge}
                  </span>
                  <h1 id={seedConfirmTitleId} className="font-extrabold text-slate-900 text-base leading-snug">
                    Proceed with {SEED_PRESET_DETAILS[pendingSeedCategory].title}?
                  </h1>
                </div>
              </div>
              <button
                type="button"
                disabled={isSeedingPreset}
                onClick={() => setPendingSeedCategory(null)}
                aria-label="Close confirmation dialog"
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs text-slate-600">
              <p className="font-bold text-slate-800">What will be created:</p>
              <p className="leading-relaxed">{SEED_PRESET_DETAILS[pendingSeedCategory].summary}</p>
              {classes.length > 0 && (
                <p className="text-[11px] text-amber-700 font-semibold pt-1">
                  Note: Your branch already has {classes.length} existing class{classes.length === 1 ? '' : 'es'}. Only confirm if you intend to add these preset classes and sections.
                </p>
              )}
            </div>

            <p className="text-xs text-slate-500">
              If you clicked this by mistake, select <span className="font-bold text-slate-700">Cancel</span> and no classes or sections will be created.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                autoFocus
                disabled={isSeedingPreset}
                onClick={() => setPendingSeedCategory(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSeedingPreset}
                onClick={() => void handleSeedPreset(pendingSeedCategory)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isSeedingPreset ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>{isSeedingPreset ? 'Seeding...' : 'Yes, Proceed & Create'}</span>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
