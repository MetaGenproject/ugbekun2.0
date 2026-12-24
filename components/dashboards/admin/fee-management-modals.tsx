'use client'

import React, { useState, useEffect, useRef } from 'react'
import { apiSlice, endpoints } from '@/lib/apiSlice'
import { toast } from 'sonner'
import {
  X,
  Edit3,
  Loader2,
  Check,
  Printer,
  Download,
  Upload,
  Receipt,
  Building2,
  User,
  Calendar,
  CreditCard,
  Layers,
  Sparkles
} from 'lucide-react'
import { useSchoolBranding } from '@/lib/schoolBrandingContext'

export interface FeeType {
  id: number
  name: string
  code: string
  amount: number | string
  currency?: string
  frequency: string
  active?: boolean
  sessionId?: number | null
  termId?: number | null
  termLabel?: string | null
}

export interface FeeGroup {
  id: number
  name: string
  description?: string | null
  feeTypeIds?: any
  classIds?: any
  feeTypes?: FeeType[]
  classes?: any[]
  totalAmount: number | string
  sessionId?: number | null
  termId?: number | null
  termLabel?: string | null
}

const ACADEMIC_TERM_OPTIONS = [
  { id: 1, label: 'First Term' },
  { id: 2, label: 'Second Term' },
  { id: 3, label: 'Third Term' },
]

function resolveTermIdValue(termId?: number | string | null, termLabel?: string | null): string {
  const numeric = Number(termId)
  if (numeric === 1 || numeric === 2 || numeric === 3) return String(numeric)
  const text = String(termLabel || termId || '').trim().toLowerCase()
  if (text.includes('first') || text === '1st' || text === '1') return '1'
  if (text.includes('second') || text === '2nd' || text === '2') return '2'
  if (text.includes('third') || text === '3rd' || text === '3') return '3'
  return '1'
}

// ============================================================================
// 1. EDIT FEE TYPE MODAL
// ============================================================================
export function EditFeeTypeModal({
  isOpen,
  onClose,
  feeType,
  sessions = [],
  defaultSessionId = '',
  onSaved,
}: {
  isOpen: boolean
  onClose: () => void
  feeType: FeeType | null
  sessions?: Array<{ id: number; schoolYear: string }>
  defaultSessionId?: string
  onSaved: () => void
}) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [amount, setAmount] = useState('')
  const [frequency, setFrequency] = useState('per_term')
  const [sessionId, setSessionId] = useState('')
  const [termId, setTermId] = useState('1')
  const [active, setActive] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (feeType) {
      setName(feeType.name || '')
      setCode(feeType.code || '')
      setAmount(String(feeType.amount || ''))
      setFrequency(feeType.frequency || 'per_term')
      setSessionId(
        feeType.sessionId
          ? String(feeType.sessionId)
          : defaultSessionId || (sessions[0]?.id ? String(sessions[0].id) : '')
      )
      setTermId(resolveTermIdValue(feeType.termId, feeType.termLabel))
      setActive(feeType.active !== false)
    }
  }, [feeType, defaultSessionId, sessions])

  if (!isOpen || !feeType) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !code.trim() || !amount) {
      toast.error('Please enter fee name, unique code, and amount.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await apiSlice.put<{ success?: boolean; message?: string }>(endpoints.admin.feeTypeItem(feeType.id), {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        amount: parseFloat(amount),
        frequency,
        sessionId: sessionId ? Number(sessionId) : undefined,
        termId: Number(termId),
        active,
      })
      toast.success(res?.message || `Fee Type '${name}' updated successfully!`)
      onSaved()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update fee type.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200/80 space-y-4 my-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Edit3 size={17} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Edit Fee Type</h2>
              <p className="text-[11px] text-slate-400">Update code, title, and billing parameters</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
          <div className="grid grid-cols-2 gap-3">
            {sessions.length > 0 && (
              <div>
                <label className="block text-slate-700 mb-1">Academic Session *</label>
                <select
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.schoolYear}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={sessions.length > 0 ? '' : 'col-span-2'}>
              <label className="block text-slate-700 mb-1">Academic Term *</label>
              <select
                value={termId}
                onChange={(e) => setTermId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900"
              >
                {ACADEMIC_TERM_OPTIONS.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Fee Type Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tuition Fee"
              required
              className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1">Unique Code *</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="TUI01"
                required
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none uppercase text-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1">Amount (₦) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                required
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1">Billing Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900"
              >
                <option value="per_term">Per term</option>
                <option value="per_session">Per session / Annual</option>
                <option value="monthly">Monthly</option>
                <option value="one_off">One-off / Admission</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-700 mb-1">Status</label>
              <select
                value={active ? 'true' : 'false'}
                onChange={(e) => setActive(e.target.value === 'true')}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900"
              >
                <option value="true">Active</option>
                <option value="false">Inactive / Disabled</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ============================================================================
// 2. EDIT FEE GROUP MODAL
// ============================================================================
export function EditFeeGroupModal({
  isOpen,
  onClose,
  feeGroup,
  allFeeTypes,
  classes,
  sessions = [],
  defaultSessionId = '',
  onSaved,
}: {
  isOpen: boolean
  onClose: () => void
  feeGroup: FeeGroup | null
  allFeeTypes: FeeType[]
  classes: any[]
  sessions?: Array<{ id: number; schoolYear: string }>
  defaultSessionId?: string
  onSaved: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [termId, setTermId] = useState('1')
  const [selectedFeeTypeIds, setSelectedFeeTypeIds] = useState<number[]>([])
  const [selectedClassIds, setSelectedClassIds] = useState<number[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const parseIds = (raw: any): number[] => {
    if (Array.isArray(raw)) return raw.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    if (typeof raw === 'string') {
      return raw
        .replace(/[\[\]\s]/g, '')
        .split(',')
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0)
    }
    return []
  }

  useEffect(() => {
    if (feeGroup) {
      setName(feeGroup.name || '')
      setDescription(feeGroup.description || '')
      setSessionId(
        feeGroup.sessionId
          ? String(feeGroup.sessionId)
          : defaultSessionId || (sessions[0]?.id ? String(sessions[0].id) : '')
      )
      setTermId(resolveTermIdValue(feeGroup.termId, feeGroup.termLabel))
      setSelectedFeeTypeIds(
        Array.isArray(feeGroup.feeTypes) && feeGroup.feeTypes.length
          ? feeGroup.feeTypes.map((ft) => ft.id)
          : parseIds(feeGroup.feeTypeIds)
      )
      setSelectedClassIds(
        Array.isArray(feeGroup.classes) && feeGroup.classes.length
          ? feeGroup.classes.map((cls) => cls.id)
          : parseIds(feeGroup.classIds)
      )
    }
  }, [feeGroup, defaultSessionId, sessions])

  if (!isOpen || !feeGroup) return null

  // Computed total
  const computedTotal = allFeeTypes
    .filter((ft) => selectedFeeTypeIds.includes(ft.id))
    .reduce((sum, ft) => sum + Number(ft.amount || 0), 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Fee group name is required.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await apiSlice.put<{ success?: boolean; message?: string }>(endpoints.admin.feeGroupItem(feeGroup.id), {
        name: name.trim(),
        description: description.trim() || null,
        sessionId: sessionId ? Number(sessionId) : undefined,
        termId: Number(termId),
        feeTypeIds: selectedFeeTypeIds,
        classIds: selectedClassIds,
        totalAmount: computedTotal,
      })
      toast.success(res?.message || `Fee Group '${name}' updated successfully!`)
      onSaved()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update fee group.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/80 space-y-4 my-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Layers size={17} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Edit Fee Group Bundle</h2>
              <p className="text-[11px] text-slate-400">Bundle fee types and adjust class allocations</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
          <div className="grid grid-cols-2 gap-3">
            {sessions.length > 0 && (
              <div>
                <label className="block text-slate-700 mb-1">Academic Session *</label>
                <select
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-900"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.schoolYear}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={sessions.length > 0 ? '' : 'col-span-2'}>
              <label className="block text-slate-700 mb-1">Academic Term *</label>
              <select
                value={termId}
                onChange={(e) => setTermId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-900"
              >
                {ACADEMIC_TERM_OPTIONS.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Group Bundle Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Senior Secondary Fees Bundle"
              required
              className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-900"
            />
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Applicable to SS1 to SS3 students"
              className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-slate-900 resize-none"
            />
          </div>

          {/* Bundled Fee Types selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-700">Bundled Fee Types</label>
              <span className="text-[11px] font-bold text-indigo-700">
                Total: ₦{computedTotal.toLocaleString()}
              </span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto border border-slate-200 p-2.5 rounded-xl bg-slate-50/50">
              {allFeeTypes.length === 0 ? (
                <p className="p-2 text-slate-400 text-center">No fee types registered yet.</p>
              ) : (
                allFeeTypes.map((ft) => {
                  const isChecked = selectedFeeTypeIds.includes(ft.id)
                  return (
                    <label
                      key={ft.id}
                      className="flex items-center justify-between p-1.5 hover:bg-white rounded-lg cursor-pointer transition select-none"
                    >
                      <span className="font-bold text-slate-800">
                        {ft.name} ({ft.code})
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-700 font-bold">₦{Number(ft.amount).toLocaleString()}</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedFeeTypeIds((prev) => [...prev, ft.id])
                            } else {
                              setSelectedFeeTypeIds((prev) => prev.filter((id) => id !== ft.id))
                            }
                          }}
                          className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                        />
                      </div>
                    </label>
                  )
                })
              )}
            </div>
          </div>

          {/* Class allocation selection */}
          <div className="space-y-1.5">
            <label className="text-slate-700 block">Class Allocation ({selectedClassIds.length} classes)</label>
            <div className="space-y-1 max-h-36 overflow-y-auto border border-slate-200 p-2.5 rounded-xl bg-slate-50/50">
              {classes.length === 0 ? (
                <p className="p-2 text-slate-400 text-center">No classes registered.</p>
              ) : (
                classes.map((cls) => {
                  const isChecked = selectedClassIds.includes(cls.id)
                  return (
                    <label
                      key={cls.id}
                      className="flex items-center justify-between p-1.5 hover:bg-white rounded-lg cursor-pointer transition select-none"
                    >
                      <span className="font-bold text-slate-800">{cls.name}</span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedClassIds((prev) => [...prev, cls.id])
                          } else {
                            setSelectedClassIds((prev) => prev.filter((id) => id !== cls.id))
                          }
                        }}
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      />
                    </label>
                  )
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Save Group Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ============================================================================
// 3. OFFICIAL PRINTABLE & DOWNLOADABLE FEE RECEIPT MODAL (ADMIN + PARENT)
// ============================================================================
export interface ReceiptBrandingOverride {
  schoolName?: string | null
  tagline?: string | null
  address?: string | null
  logoUrl?: string | null
  principalSignatureUrl?: string | null
  principalName?: string | null
}

function escapeReceiptHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function FeeReceiptModal({
  isOpen,
  onClose,
  receipt,
  allowSignatureUpload = false,
  downloadUrl,
  brandingOverride,
}: {
  isOpen: boolean
  onClose: () => void
  receipt: any | null
  allowSignatureUpload?: boolean
  downloadUrl?: string | null
  brandingOverride?: ReceiptBrandingOverride | null
}) {
  const { branding, refreshBranding } = useSchoolBranding()
  const printAreaRef = useRef<HTMLDivElement>(null)
  const sigInputRef = useRef<HTMLInputElement>(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [uploadingSig, setUploadingSig] = useState(false)
  const [localSignatureUrl, setLocalSignatureUrl] = useState<string | null>(null)
  const [fetchedSignatureUrl, setFetchedSignatureUrl] = useState<string | null>(null)
  const [fetchedPrincipalName, setFetchedPrincipalName] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) {
      setLocalSignatureUrl(null)
      return
    }
    if (!allowSignatureUpload) return

    let active = true
    apiSlice
      .get<{ success?: boolean; data?: { principalSignatureUrl?: string | null; principalName?: string | null } }>(
        endpoints.admin.systemSettings
      )
      .then((res) => {
        if (!active) return
        if (res?.data?.principalSignatureUrl) {
          setFetchedSignatureUrl(res.data.principalSignatureUrl)
        }
        if (res?.data?.principalName) {
          setFetchedPrincipalName(res.data.principalName)
        }
      })
      .catch(() => null)

    return () => {
      active = false
    }
  }, [isOpen, allowSignatureUpload])

  if (!isOpen || !receipt) return null

  const student = receipt.invoice?.student || receipt.student || {}
  const invoice = receipt.invoice || {}
  const receiptNo = receipt.reference || receipt.transactionRef || `REC-${receipt.id || invoice.id || '0000'}`
  const paidDate = receipt.paidAt ? new Date(receipt.paidAt).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')
  const amountPaid = Number(receipt.amount || 0)
  const remainingBalance = Math.max(0, Number(invoice.balanceAmount ?? invoice.balance ?? receipt.balanceAmount ?? 0))
  const studentFullName =
    [student.firstName, student.lastName].filter(Boolean).join(' ') ||
    student.fullName ||
    'Student'
  const classNameLabel =
    [
      student.className || student.enrolls?.[0]?.class?.name || 'Classroom',
      student.sectionName || student.enrolls?.[0]?.section?.name || '',
    ]
      .filter(Boolean)
      .join(' ')
  const termLabel = invoice.termLabel || branding.currentTerm || 'Current Term'
  const paymentMethod = receipt.method || receipt.paymentMethod || 'CASH'

  const effectiveSchoolName = brandingOverride?.schoolName || branding.schoolName || 'School Dashboard'
  const effectiveTagline = brandingOverride?.tagline ?? branding.tagline ?? ''
  const effectiveAddress = brandingOverride?.address ?? branding.address ?? ''
  const effectiveLogoUrl = brandingOverride?.logoUrl || branding.logoUrl || null
  const effectivePrincipalSig =
    localSignatureUrl ||
    fetchedSignatureUrl ||
    brandingOverride?.principalSignatureUrl ||
    branding.principalSignatureUrl ||
    receipt.principalSignatureUrl ||
    null
  const effectivePrincipalName =
    brandingOverride?.principalName ||
    fetchedPrincipalName ||
    branding.principalName ||
    ''

  const resolvedDownloadUrl =
    downloadUrl ||
    (invoice.id ? endpoints.admin.downloadReceiptPdf(Number(invoice.id), receipt.id || undefined) : null)

  const handleUploadPrincipalSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a PNG, JPG, or WEBP signature image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Signature image must be 2 MB or smaller.')
      return
    }

    setUploadingSig(true)
    try {
      const base64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Failed to read image file.'))
        reader.readAsDataURL(file)
      })

      const res = await apiSlice.post<{
        success?: boolean
        data?: { principalSignatureUrl?: string | null; principalName?: string | null }
      }>(endpoints.admin.systemSettings, {
        signatureBase64: base64,
        signatureFileName: file.name || 'principal_signature.png',
      })

      const savedUrl = res?.data?.principalSignatureUrl || base64
      setLocalSignatureUrl(savedUrl)
      setFetchedSignatureUrl(savedUrl)
      if (res?.data?.principalName) {
        setFetchedPrincipalName(res.data.principalName)
      }
      await refreshBranding()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('branch-settings-updated'))
      }
      toast.success('Principal signature uploaded and saved to all receipts!')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload principal signature.')
    } finally {
      setUploadingSig(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!resolvedDownloadUrl) {
      toast.error('Receipt PDF endpoint is unavailable for this record. Use Print Receipt instead.')
      return
    }
    setDownloadingPdf(true)
    try {
      const safeReceiptNo = String(receiptNo).replace(/[\/\\\s]+/g, '_')
      await apiSlice.download(resolvedDownloadUrl, `Receipt_${safeReceiptNo}.pdf`)
      toast.success(`Receipt ${receiptNo} downloaded as PDF!`)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to download receipt PDF.')
    } finally {
      setDownloadingPdf(false)
    }
  }

  const handlePrint = () => {
    // Print ONLY the clean voucher card in an isolated offscreen iframe so
    // background modals, sidebars, and scrollbars never pollute the printout.
    const iframe = document.createElement('iframe')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    document.body.appendChild(iframe)

    const doc = iframe.contentWindow?.document
    if (!doc) {
      document.body.removeChild(iframe)
      window.print()
      return
    }

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Fee Receipt - ${escapeReceiptHtml(receiptNo)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: Georgia, "Times New Roman", serif; background: #ffffff; color: #0f172a; display: flex; justify-content: center; }
    .card { width: 100%; max-width: 560px; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 28px; background: #f8fafc; }
    .header { text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 18px; margin-bottom: 18px; }
    .logo { width: 60px; height: 60px; object-fit: contain; margin: 0 auto 8px; display: block; border-radius: 10px; }
    .school-name { font-size: 20px; font-weight: 800; letter-spacing: -0.01em; margin: 0 0 4px; text-transform: uppercase; color: #0f172a; }
    .tagline { font-size: 12px; font-style: italic; color: #64748b; margin: 0 0 4px; }
    .address { font-size: 11px; color: #64748b; margin: 0 0 8px; }
    .pill { display: inline-block; margin-top: 6px; background: #d1fae5; color: #065f46; padding: 5px 14px; border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; margin-bottom: 18px; }
    .meta-item.right { text-align: right; }
    .label { font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; display: block; margin-bottom: 3px; }
    .val { font-size: 13px; font-weight: 800; color: #0f172a; }
    .summary { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; margin-bottom: 22px; }
    .summary-head { background: #f1f5f9; border-bottom: 1px solid #e2e8f0; padding: 12px 16px; display: flex; justify-content: space-between; font-size: 12.5px; font-weight: 700; color: #334155; }
    .summary-body { padding: 14px 16px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 12.5px; }
    .row-label { color: #475569; }
    .row-val { font-weight: 700; color: #0f172a; }
    .row-total { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; font-size: 14px; font-weight: 800; }
    .total-amt { font-size: 19px; font-weight: 900; color: #047857; }
    .row-bal { display: flex; justify-content: space-between; align-items: center; padding-top: 6px; font-size: 12px; color: #64748b; }
    .bal-clear { font-weight: 700; color: #059669; }
    .bal-due { font-weight: 700; color: #d97706; }
    .footer { border-top: 1px dashed #cbd5e1; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
    .desk { font-size: 11px; color: #64748b; }
    .desk-sub { font-size: 10px; color: #94a3b8; margin-top: 2px; }
    .sig-box { text-align: center; min-width: 170px; }
    .sig-img { max-height: 46px; max-width: 150px; object-fit: contain; display: block; margin: 0 auto 4px; }
    .sig-line { border-bottom: 1px solid #64748b; margin-bottom: 4px; }
    .sig-label { font-size: 10px; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.04em; }
    .sig-name { font-size: 10px; color: #64748b; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      ${effectiveLogoUrl ? `<img class="logo" src="${escapeReceiptHtml(effectiveLogoUrl)}" alt="School Logo" />` : ''}
      <h1 class="school-name">${escapeReceiptHtml(effectiveSchoolName)}</h1>
      ${effectiveTagline ? `<p class="tagline">${escapeReceiptHtml(effectiveTagline)}</p>` : ''}
      ${effectiveAddress ? `<p class="address">${escapeReceiptHtml(effectiveAddress)}</p>` : ''}
      <div class="pill">Fee Payment Voucher &amp; Receipt</div>
    </div>

    <div class="meta">
      <div class="meta-item">
        <span class="label">Receipt No</span>
        <span class="val">${escapeReceiptHtml(receiptNo)}</span>
      </div>
      <div class="meta-item right">
        <span class="label">Payment Date</span>
        <span class="val">${escapeReceiptHtml(paidDate)}</span>
      </div>
      <div class="meta-item">
        <span class="label">Student Name</span>
        <span class="val">${escapeReceiptHtml(studentFullName.toUpperCase())}</span>
      </div>
      <div class="meta-item right">
        <span class="label">Registration No</span>
        <span class="val">${escapeReceiptHtml(student.registerNo || '—')}</span>
      </div>
      <div class="meta-item">
        <span class="label">Classroom</span>
        <span class="val">${escapeReceiptHtml(classNameLabel)}</span>
      </div>
      <div class="meta-item right">
        <span class="label">Academic Term</span>
        <span class="val">${escapeReceiptHtml(termLabel)}</span>
      </div>
    </div>

    <div class="summary">
      <div class="summary-head">
        <span>Transaction Summary</span>
        <span>Invoice #${escapeReceiptHtml(invoice.invoiceNo || 'N/A')}</span>
      </div>
      <div class="summary-body">
        <div class="row">
          <span class="row-label">Payment Mode</span>
          <span class="row-val">${escapeReceiptHtml(String(paymentMethod).toUpperCase())}</span>
        </div>
        ${receipt.reference || receipt.transactionRef ? `
        <div class="row">
          <span class="row-label">Reference / Teller ID</span>
          <span class="row-val" style="font-family: monospace;">${escapeReceiptHtml(receipt.reference || receipt.transactionRef)}</span>
        </div>` : ''}
        ${receipt.notes ? `
        <div class="row">
          <span class="row-label">Cashier Note</span>
          <span class="row-val">${escapeReceiptHtml(receipt.notes)}</span>
        </div>` : ''}
        <div class="row-total">
          <span>Total Amount Paid</span>
          <span class="total-amt">₦${amountPaid.toLocaleString()}</span>
        </div>
        <div class="row-bal">
          <span>Outstanding Balance</span>
          <span class="${remainingBalance > 0 ? 'bal-due' : 'bal-clear'}">₦${remainingBalance.toLocaleString()} ${remainingBalance <= 0 ? '(Fully Cleared)' : ''}</span>
        </div>
      </div>
    </div>

    <div class="footer">
      <div>
        <div class="desk">Generated by School Accounts Desk</div>
        <div class="desk-sub">Computer generated verified receipt.</div>
      </div>
      <div class="sig-box">
        ${effectivePrincipalSig ? `<img class="sig-img" src="${escapeReceiptHtml(effectivePrincipalSig)}" alt="Principal Signature" />` : '<div style="height: 36px;"></div>'}
        <div class="sig-line"></div>
        <div class="sig-label">Principal / Authorized Signature</div>
        ${effectivePrincipalName ? `<div class="sig-name">${escapeReceiptHtml(effectivePrincipalName)}</div>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`

    doc.open()
    doc.write(html)
    doc.close()

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
        }, 1500)
      }
    }

    const imgs = Array.from(doc.querySelectorAll('img'))
    if (imgs.length === 0) {
      setTimeout(triggerPrint, 120)
    } else {
      let settled = 0
      const done = () => {
        settled += 1
        if (settled >= imgs.length) setTimeout(triggerPrint, 120)
      }
      imgs.forEach((img) => {
        if (img.complete) done()
        else {
          img.onload = done
          img.onerror = done
        }
      })
      setTimeout(() => {
        if (settled < imgs.length) triggerPrint()
      }, 2500)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200/80 space-y-4 my-8 print:border-none print:shadow-none print:m-0 print:p-0">
        {/* Modal Top Actions (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="text-emerald-600" size={20} />
            <h2 className="text-base font-black text-slate-900">Official School Fee Receipt</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
            >
              <Printer size={14} /> Print Receipt
            </button>
            {resolvedDownloadUrl && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition disabled:opacity-60"
              >
                {downloadingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Download Receipt
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"
              aria-label="Close receipt modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Optional Principal Signature Upload Bar (Admin/Bursar Only, Hidden on Print) */}
        {allowSignatureUpload && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-xs print:hidden">
            <div className="text-indigo-900">
              <span className="font-bold">Principal Signature:</span>{' '}
              <span className="text-indigo-700">
                {effectivePrincipalSig
                  ? 'Uploaded & embedded on print and PDF receipts.'
                  : 'Not uploaded yet — upload once to appear on all admin & parent receipts.'}
              </span>
            </div>
            <div>
              <input
                ref={sigInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadPrincipalSignature}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingSig}
                onClick={() => sigInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
              >
                {uploadingSig ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                {effectivePrincipalSig ? 'Update Principal Signature' : 'Upload Principal Signature'}
              </button>
            </div>
          </div>
        )}

        {/* Printable Receipt Paper Card */}
        <div
          ref={printAreaRef}
          className="border-2 border-slate-200 rounded-2xl p-6 bg-slate-50/40 space-y-5 print:border-0 print:p-0 print:bg-white"
        >
          {/* Header Branding */}
          <div className="text-center space-y-1.5 border-b border-slate-200 pb-4">
            {effectiveLogoUrl && (
              <img
                src={effectiveLogoUrl}
                alt="School Logo"
                className="w-14 h-14 mx-auto object-contain rounded-xl"
              />
            )}
            <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight">
              {effectiveSchoolName}
            </h1>
            {effectiveTagline && (
              <p className="text-[11px] text-slate-500 font-semibold italic">{effectiveTagline}</p>
            )}
            {effectiveAddress && (
              <p className="text-[10px] text-slate-500">{effectiveAddress}</p>
            )}
            <div className="inline-block mt-1 bg-emerald-100 text-emerald-800 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">
              Fee Payment Voucher & Receipt
            </div>
          </div>

          {/* Receipt & Student Metadata */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-white p-3.5 rounded-xl border border-slate-200/80">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Receipt No</span>
              <span className="font-black text-slate-900 text-sm">{receiptNo}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Payment Date</span>
              <span className="font-bold text-slate-800">{paidDate}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Student Name</span>
              <span className="font-bold text-slate-900 uppercase">{studentFullName}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Registration No</span>
              <span className="font-bold text-slate-800">{student.registerNo || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Classroom</span>
              <span className="font-bold text-slate-800">{classNameLabel}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Academic Term</span>
              <span className="font-bold text-slate-800">{termLabel}</span>
            </div>
          </div>

          {/* Payment Breakdown Card */}
          <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
            <div className="p-3 bg-slate-100/70 border-b border-slate-200 flex justify-between text-xs font-bold text-slate-700">
              <span>Transaction Summary</span>
              <span>Invoice #{invoice.invoiceNo || 'N/A'}</span>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-600">Payment Mode</span>
                <span className="font-bold text-slate-800 uppercase">{paymentMethod}</span>
              </div>
              {(receipt.reference || receipt.transactionRef) && (
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">Reference / Teller ID</span>
                  <span className="font-mono text-slate-700">{receipt.reference || receipt.transactionRef}</span>
                </div>
              )}
              {receipt.notes && (
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">Cashier Note</span>
                  <span className="font-medium text-slate-700">{receipt.notes}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 text-sm">
                <span className="font-black text-slate-900">Total Amount Paid</span>
                <span className="font-black text-emerald-700 text-lg">₦{amountPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center pt-1 text-xs text-slate-500">
                <span>Outstanding Balance</span>
                <span className={`font-bold ${remainingBalance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  ₦{remainingBalance.toLocaleString()} {remainingBalance <= 0 ? '(Fully Cleared)' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Principal / Authorized Signature */}
          <div className="pt-4 flex justify-between items-end gap-4 border-t border-dashed border-slate-300 text-[11px] text-slate-500">
            <div>
              <p>Generated by School Accounts Desk</p>
              <p className="text-[10px] text-slate-400">Computer generated verified receipt.</p>
            </div>
            <div className="text-center min-w-[155px]">
              {effectivePrincipalSig ? (
                <img
                  src={effectivePrincipalSig}
                  alt="Principal Signature"
                  className="h-11 max-w-[140px] mx-auto object-contain mb-1"
                />
              ) : (
                <div className="h-8" />
              )}
              <div className="w-40 mx-auto border-b border-slate-400 mb-1" />
              <span className="text-[9.5px] font-bold text-slate-700 uppercase tracking-wide block">
                Principal / Authorized Signature
              </span>
              {effectivePrincipalName && (
                <span className="text-[9px] text-slate-500 block">{effectivePrincipalName}</span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 print:hidden pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
