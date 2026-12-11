import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Plus, Search, RefreshCw, Download, Trash2, Eye, Edit2,
  Archive, Send, CheckCircle2, XCircle, Clock, Users, X, History,
  Upload, ShieldAlert, AlertTriangle, RotateCcw, FileCheck, Link2, ExternalLink
} from 'lucide-react';
import { api, API_BASE_URL } from '../../utils/api';
import { ConfirmDeleteModal, formatTimestamp } from './SharedComponents';

export const ASSIGNMENT_STATUSES = [
  'Assigned',
  'Delivered',
  'Viewed',
  'Downloaded',
  'Acknowledged',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Overdue',
  'Revoked',
];

export const ASSIGNMENT_STATUS_STYLE = {
  Assigned: { color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.14)' },
  Delivered: { color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.14)' },
  Viewed: { color: '#6366F1', bg: 'rgba(99, 102, 241, 0.14)' },
  Downloaded: { color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.14)' },
  Acknowledged: { color: '#14B8A6', bg: 'rgba(20, 184, 166, 0.14)' },
  Submitted: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  'Under Review': { color: '#F97316', bg: 'rgba(249, 115, 22, 0.14)' },
  Approved: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
  Rejected: { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)' },
  Overdue: { color: '#F43F5E', bg: 'rgba(244, 63, 94, 0.16)' },
  Revoked: { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.14)' },
};

const DOC_STATUS_STYLE = {
  Active: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
  Draft: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  Archived: { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.14)' },
};

const DEFAULT_DOC_CATEGORIES = [
  { id: 'Onboarding Documents', name: 'Onboarding Documents' },
  { id: 'Offer Letters', name: 'Offer Letters' },
  { id: 'Technical Test Documents', name: 'Technical Test Documents' },
  { id: 'Assessment Documents', name: 'Assessment Documents' },
  { id: 'Internship Documents', name: 'Internship Documents' },
  { id: 'Company Policies', name: 'Company Policies' },
  { id: 'Participation Documents', name: 'Participation Documents' },
  { id: 'Completion Documents', name: 'Completion Documents' },
  { id: 'Other Documents', name: 'Other Documents' },
];

function triggerProtectedDownload(url, fallbackName) {
  let token = null;
  try {
    const s = localStorage.getItem('klanvision_admin_session');
    if (s) token = JSON.parse(s)?.user?.token || null;
  } catch {
    // ignore
  }
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return fetch(url, { headers })
    .then(async (res) => {
      if (!res.ok) throw new Error('File unavailable');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = fallbackName || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    });
}

// ── Reusable Candidate Documents Section (used in Applications → Candidate Details → Documents) ──
export function CandidateDocumentsSection({ application, canEdit, triggerToast, onAssignClick }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [viewingItem, setViewingItem] = useState(null);

  const loadCandidateDocs = async () => {
    if (!application?.id) return;
    setLoading(true);
    try {
      const data = await api.getApplicationDocuments(application.id);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load candidate documents:', err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidateDocs();
  }, [application?.id]);

  const handleStatusChange = async (assignmentId, nextStatus) => {
    try {
      await api.updateAssignmentStatus(assignmentId, { status: nextStatus });
      setItems(prev => prev.map(i => (i.id === assignmentId ? { ...i, status: nextStatus } : i)));
      if (triggerToast) triggerToast(`Status updated to ${nextStatus}.`, 'Documents');
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Failed to update status.', 'Documents Error');
    }
  };

  const handleReview = async (assignmentId, decision) => {
    try {
      await api.reviewDocumentSubmission(assignmentId, { decision, reviewNotes });
      setItems(prev => prev.map(i => (i.id === assignmentId ? { ...i, status: decision, reviewNotes } : i)));
      setReviewingId(null);
      setReviewNotes('');
      if (triggerToast) triggerToast(`Submission ${decision}. Candidate notified.`, 'Documents');
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Review failed.', 'Documents Error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'white' }}>
            Assigned Documents ({items.length})
          </h4>
          <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#94A3B8' }}>
            Centralized documents linked to Application #{application?.id}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={loadCandidateDocs}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0F172A', color: '#CBD5E1', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={13} /> Refresh
          </button>
          {canEdit && onAssignClick && (
            <button
              onClick={() => onAssignClick(application)}
              style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #10B981, #059669)', color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Assign Document
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 32, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>Loading assigned documents...</div>
      ) : items.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', color: '#64748B', fontSize: 13, background: 'rgba(15, 23, 42, 0.5)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
          No documents assigned to this candidate yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map(item => {
            const st = ASSIGNMENT_STATUS_STYLE[item.status] || ASSIGNMENT_STATUS_STYLE.Assigned;
            return (
              <div
                key={item.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, color: 'white', fontSize: 14 }}>{item.documentTitle}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#818CF8', background: 'rgba(99,102,241,0.14)', padding: '2px 8px', borderRadius: 4 }}>
                        v{item.documentVersion}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, padding: '2px 8px', borderRadius: 4 }}>
                        {item.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>
                      {item.categoryName || 'Document'} • Assigned: {item.assignedDate || '—'}
                      {item.dueDate ? ` • Due: ${item.dueDate}` : ''}
                    </div>
                    {item.instructions && (
                      <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 6 }}>{item.instructions}</div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setViewingItem(item)}
                      style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #334155', background: '#0F172A', color: '#CBD5E1', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <Eye size={13} /> View
                    </button>
                    {item.fileName && (
                      <button
                        onClick={() =>
                          triggerProtectedDownload(api.getDocumentDownloadUrl(item.documentId, item.documentVersion), item.fileName)
                            .catch(() => triggerToast && triggerToast('File unavailable', 'Error'))
                        }
                        style={{ padding: '6px 10px', borderRadius: 6, border: 'none', background: 'rgba(16, 185, 129, 0.16)', color: '#34D399', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <Download size={13} /> Download
                      </button>
                    )}
                    {item.submissionFileName && (
                      <button
                        onClick={() =>
                          triggerProtectedDownload(api.getSubmissionDownloadUrl(item.id), item.submissionFileName)
                            .catch(() => triggerToast && triggerToast('Submission file unavailable', 'Error'))
                        }
                        style={{ padding: '6px 10px', borderRadius: 6, border: 'none', background: 'rgba(245, 158, 11, 0.16)', color: '#FBBF24', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <FileCheck size={13} /> Submission
                      </button>
                    )}
                    {canEdit && (
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #334155', background: '#0F172A', color: '#E2E8F0', fontSize: 11, fontWeight: 600 }}
                      >
                        {ASSIGNMENT_STATUSES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {canEdit && (item.status === 'Submitted' || item.status === 'Under Review') && (
                  <div style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    {reviewingId === item.id ? (
                      <>
                        <input
                          type="text"
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          placeholder="Review notes (optional)..."
                          style={{ flex: 1, minWidth: 180, padding: '6px 10px', borderRadius: 6, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12 }}
                        />
                        <button onClick={() => handleReview(item.id, 'Approved')} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#10B981', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                          Approve
                        </button>
                        <button onClick={() => handleReview(item.id, 'Rejected')} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#EF4444', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                          Reject
                        </button>
                        <button onClick={() => setReviewingId(null)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #334155', background: 'transparent', color: '#94A3B8', fontSize: 11, cursor: 'pointer' }}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setReviewingId(item.id)}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid rgba(245, 158, 11, 0.4)', background: 'rgba(245, 158, 11, 0.12)', color: '#FBBF24', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Review Submission (Approve / Reject)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewingItem && (
        <div style={{ padding: 16, borderRadius: 12, background: '#020617', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: 'white', fontSize: 14 }}>{viewingItem.documentTitle} (v{viewingItem.documentVersion})</strong>
            <button onClick={() => setViewingItem(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}><X size={16} /></button>
          </div>
          <p style={{ color: '#CBD5E1', fontSize: 13, margin: '0 0 8px 0' }}>{viewingItem.documentDescription || 'No description provided.'}</p>
          {viewingItem.submissionNotes && (
            <div style={{ fontSize: 12, color: '#FBBF24' }}>Candidate Notes: {viewingItem.submissionNotes}</div>
          )}
          {viewingItem.reviewNotes && (
            <div style={{ fontSize: 12, color: '#34D399', marginTop: 4 }}>Review Notes: {viewingItem.reviewNotes}</div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Documentation Management Panel ──
export default function DocumentationPanel({
  applications = [],
  canEdit = true,
  triggerToast,
  externalAssignTarget = null,
  onClearExternalAssign,
}) {
  const [subView, setSubView] = useState('repository'); // 'repository' | 'assignments' | 'activity'
  const [categories, setCategories] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [assignStatusFilter, setAssignStatusFilter] = useState('All');

  // Selection for bulk assign
  const [selectedDocIds, setSelectedDocIds] = useState([]);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Upload / Edit Form
  const [docForm, setDocForm] = useState({
    title: '',
    description: '',
    pageContent: '',
    isPublic: true,
    categoryId: '',
    status: 'Active',
    changeNotes: '',
  });
  const [docFiles, setDocFiles] = useState([]);
  const [uploadAssignAppIds, setUploadAssignAppIds] = useState([]);
  const [uploadCandidateSearch, setUploadCandidateSearch] = useState('');
  const [uploadAssignDate, setUploadAssignDate] = useState(new Date().toISOString().slice(0, 10));
  const [uploadDueDate, setUploadDueDate] = useState('');
  const [uploadInstructions, setUploadInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveCategories = categories.length > 0 ? categories : DEFAULT_DOC_CATEGORIES;

  // Assign Form
  const [assignDocIds, setAssignDocIds] = useState([]);
  const [assignAppIds, setAssignAppIds] = useState([]);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [assignDate, setAssignDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cats, docs, assigns, logs] = await Promise.all([
        api.getDocumentCategories().catch(() => []),
        api.getDocuments().catch(() => []),
        api.getAllDocumentAssignments().catch(() => []),
        api.getDocumentActivity().catch(() => []),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setDocuments(Array.isArray(docs) ? docs : []);
      setAssignments(Array.isArray(assigns) ? assigns : []);
      setActivityLogs(Array.isArray(logs) ? logs : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Open Assign Modal when triggered from Applications → Candidate Details → Documents
  useEffect(() => {
    if (externalAssignTarget?.id) {
      setAssignDocIds(documents.filter(d => d.status === 'Active').slice(0, 1).map(d => d.id));
      setAssignAppIds([externalAssignTarget.id]);
      setCandidateSearch(externalAssignTarget.name || externalAssignTarget.email || '');
      setIsAssignModalOpen(true);
      if (onClearExternalAssign) onClearExternalAssign();
    }
  }, [externalAssignTarget]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter(d => {
      if (categoryFilter !== 'All' && String(d.categoryId) !== String(categoryFilter)) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (d.title || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q) ||
        (d.fileName || '').toLowerCase().includes(q) ||
        (d.categoryName || '').toLowerCase().includes(q)
      );
    });
  }, [documents, categoryFilter, statusFilter, searchQuery]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter(a => {
      if (assignStatusFilter !== 'All' && a.status !== assignStatusFilter) return false;
      if (!q) return true;
      return (
        (a.documentTitle || '').toLowerCase().includes(q) ||
        (a.candidateName || '').toLowerCase().includes(q) ||
        (a.candidateEmail || '').toLowerCase().includes(q) ||
        (a.appliedRole || '').toLowerCase().includes(q) ||
        String(a.applicationId || '').includes(q)
      );
    });
  }, [assignments, assignStatusFilter, searchQuery]);

  const filteredCandidatesForAssign = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    return applications.filter(app => {
      if (!q) return true;
      return (
        (app.name || '').toLowerCase().includes(q) ||
        (app.email || '').toLowerCase().includes(q) ||
        (app.jobTitle || '').toLowerCase().includes(q) ||
        (app.category || '').toLowerCase().includes(q) ||
        String(app.id || '').includes(q)
      );
    });
  }, [applications, candidateSearch]);

  const stats = useMemo(() => ({
    totalDocs: documents.length,
    activeDocs: documents.filter(d => d.status === 'Active').length,
    totalAssignments: assignments.filter(a => a.status !== 'Revoked').length,
    pendingReview: assignments.filter(a => a.status === 'Submitted' || a.status === 'Under Review').length,
  }), [documents, assignments]);

  const openUploadModal = () => {
    setEditingDoc(null);
    setDocForm({
      title: '',
      description: '',
      pageContent: '',
      isPublic: true,
      categoryId: effectiveCategories[0]?.id ? String(effectiveCategories[0].id) : 'Onboarding Documents',
      status: 'Active',
      changeNotes: 'Initial upload',
    });
    setDocFiles([]);
    setUploadAssignAppIds([]);
    setUploadCandidateSearch('');
    setUploadAssignDate(new Date().toISOString().slice(0, 10));
    setUploadDueDate('');
    setUploadInstructions('');
    setIsUploadModalOpen(true);
  };

  const openEditModal = (doc) => {
    setEditingDoc(doc);
    setDocForm({
      title: doc.title || '',
      description: doc.description || '',
      pageContent: doc.pageContent || doc.description || '',
      isPublic: doc.isPublic !== 0,
      categoryId: doc.categoryId ? String(doc.categoryId) : (effectiveCategories[0]?.id ? String(effectiveCategories[0].id) : ''),
      status: doc.status || 'Active',
      changeNotes: '',
    });
    setDocFiles([]);
    setUploadAssignAppIds([]);
    setUploadCandidateSearch('');
    setIsUploadModalOpen(true);
  };

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    if (!docForm.title.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', docForm.title.trim());
      fd.append('description', docForm.description.trim());
      fd.append('pageContent', docForm.pageContent.trim());
      fd.append('isPublic', docForm.isPublic ? '1' : '0');
      if (docForm.categoryId) {
        if (/^\d+$/.test(String(docForm.categoryId))) {
          fd.append('categoryId', docForm.categoryId);
        } else {
          fd.append('categoryName', docForm.categoryId);
        }
      }
      fd.append('status', docForm.status);
      if (docForm.changeNotes) fd.append('changeNotes', docForm.changeNotes);
      if (docFiles.length > 0) {
        docFiles.forEach((f, idx) => fd.append(idx === 0 ? 'file' : `file_${idx}`, f));
      }

      let savedDoc;
      if (editingDoc) {
        savedDoc = await api.updateDocument(editingDoc.id, fd);
      } else {
        savedDoc = await api.uploadDocument(fd);
      }

      if (uploadAssignAppIds.length > 0 && savedDoc?.id) {
        await api.assignDocument({
          documentId: savedDoc.id,
          applicationIds: uploadAssignAppIds,
          assignedDate: uploadAssignDate,
          dueDate: uploadDueDate || null,
          instructions: uploadInstructions,
        });
        if (triggerToast) {
          triggerToast(
            `${editingDoc ? 'Updated' : 'Uploaded'} "${docForm.title.trim()}" and assigned to ${uploadAssignAppIds.length} candidate(s).`,
            'Documentation'
          );
        }
      } else if (triggerToast) {
        triggerToast(`${editingDoc ? 'Updated' : 'Uploaded'} "${docForm.title.trim()}".`, 'Documentation');
      }

      setIsUploadModalOpen(false);
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Failed to save document.', 'Documentation Error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveDoc = async (doc) => {
    try {
      await api.archiveDocument(doc.id);
      if (triggerToast) triggerToast(`Archived "${doc.title}".`, 'Documentation');
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Failed to archive.', 'Documentation Error');
    }
  };

  const copyShareLink = (shareToken) => {
    if (!shareToken) return;
    const url = `${window.location.origin}/docs/${shareToken}`;
    navigator.clipboard?.writeText(url);
    if (triggerToast) triggerToast('Public document page link copied!', 'Shareable Link');
  };

  const handleDeleteDoc = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteDocument(deleteTarget.id, true);
      if (triggerToast) triggerToast(`Deleted "${deleteTarget.title}".`, 'Documentation');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Failed to delete.', 'Documentation Error');
    }
  };

  const openViewDetails = async (doc) => {
    try {
      const [fullDoc, docAssigns, docLogs] = await Promise.all([
        api.getDocumentById(doc.id),
        api.getDocumentAssignments(doc.id).catch(() => []),
        api.getDocumentActivity(doc.id).catch(() => []),
      ]);
      setViewingDoc({ ...fullDoc, assignments: docAssigns, activity: docLogs });
    } catch {
      setViewingDoc(doc);
    }
  };

  const openAssignModal = (initialDocIds = []) => {
    setAssignDocIds(initialDocIds);
    setAssignAppIds([]);
    setCandidateSearch('');
    setAssignDate(new Date().toISOString().slice(0, 10));
    setDueDate('');
    setInstructions('');
    setIsAssignModalOpen(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (assignDocIds.length === 0 || assignAppIds.length === 0) {
      if (triggerToast) triggerToast('Select at least 1 document and 1 candidate.', 'Assignment');
      return;
    }
    setAssigning(true);
    try {
      const payload = {
        documentIds: assignDocIds,
        applicationIds: assignAppIds,
        assignedDate: assignDate,
        dueDate: dueDate || null,
        instructions,
      };
      const res = assignDocIds.length === 1
        ? await api.assignDocument({ ...payload, documentId: assignDocIds[0] })
        : await api.bulkAssignDocuments(payload);

      if (triggerToast) {
        triggerToast(`Assigned ${res.assignedCount || assignDocIds.length * assignAppIds.length} document assignment(s). Candidates notified.`, 'Assignment');
      }
      setIsAssignModalOpen(false);
      setSelectedDocIds([]);
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Assignment failed.', 'Assignment Error');
    } finally {
      setAssigning(false);
    }
  };

  const handleUpdateAssignmentStatus = async (assignmentId, nextStatus) => {
    try {
      await api.updateAssignmentStatus(assignmentId, { status: nextStatus });
      if (triggerToast) triggerToast(`Assignment status updated to ${nextStatus}.`, 'Assignments');
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Status update failed.', 'Assignments Error');
    }
  };

  const handleReviewAssignment = async (assignmentId, decision) => {
    try {
      await api.reviewDocumentSubmission(assignmentId, { decision });
      if (triggerToast) triggerToast(`Submission ${decision}. Candidate notified.`, 'Assignments');
      await loadAll();
    } catch (err) {
      if (triggerToast) triggerToast(err.message || 'Review failed.', 'Assignments Error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Stats Cards */}
      <div className="admin-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
        <div className="clay-card" style={{ padding: 24, borderTop: '4px solid #8B5CF6', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Total Documents</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: 'white' }}>{stats.totalDocs}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Central repository</div>
          </div>
          <div style={{ background: 'rgba(139, 92, 246, 0.18)', padding: 14, borderRadius: 14, color: '#A78BFA' }}>
            <FileText size={26} />
          </div>
        </div>

        <div className="clay-card" style={{ padding: 24, borderTop: '4px solid #10B981', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Active Documents</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: 'white' }}>{stats.activeDocs}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Ready to assign</div>
          </div>
          <div style={{ background: 'rgba(16, 185, 129, 0.18)', padding: 14, borderRadius: 14, color: '#34D399' }}>
            <CheckCircle2 size={26} />
          </div>
        </div>

        <div className="clay-card" style={{ padding: 24, borderTop: '4px solid #3B82F6', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Active Assignments</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: 'white' }}>{stats.totalAssignments}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Linked to applications</div>
          </div>
          <div style={{ background: 'rgba(59, 130, 246, 0.18)', padding: 14, borderRadius: 14, color: '#60A5FA' }}>
            <Users size={26} />
          </div>
        </div>

        <div className="clay-card" style={{ padding: 24, borderTop: '4px solid #F59E0B', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Pending Review</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: 'white' }}>{stats.pendingReview}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Candidate submissions</div>
          </div>
          <div style={{ background: 'rgba(245, 158, 11, 0.18)', padding: 14, borderRadius: 14, color: '#FBBF24' }}>
            <Clock size={26} />
          </div>
        </div>
      </div>

      {/* Sub-navigation + Primary Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'repository', label: `Document Repository (${documents.length})`, icon: FileText },
            { id: 'assignments', label: `Assignments Tracker (${assignments.length})`, icon: Users },
            { id: 'activity', label: `Audit History (${activityLogs.length})`, icon: History },
          ].map(v => (
            <button
              key={v.id}
              onClick={() => setSubView(v.id)}
              style={{
                padding: '9px 16px',
                borderRadius: 8,
                border: subView === v.id ? '1px solid #10B981' : '1px solid #1E293B',
                background: subView === v.id ? 'rgba(16, 185, 129, 0.15)' : '#0F172A',
                color: subView === v.id ? '#34D399' : '#CBD5E1',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 7
              }}
            >
              <v.icon size={14} /> {v.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={loadAll}
            style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 10, padding: '10px 16px', color: '#CBD5E1', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          {canEdit && (
            <>
              <button
                onClick={() => openAssignModal(selectedDocIds)}
                style={{ background: 'rgba(59, 130, 246, 0.16)', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: 10, padding: '10px 16px', color: '#60A5FA', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Send size={15} /> {selectedDocIds.length > 0 ? `Bulk Assign (${selectedDocIds.length})` : 'Assign Documents'}
              </button>
              <button
                onClick={openUploadModal}
                style={{ background: 'linear-gradient(135deg, #10B981, #059669)', border: 'none', borderRadius: 10, padding: '10px 18px', color: 'white', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Upload size={15} /> Upload Document
              </button>
            </>
          )}
        </div>
      </div>

      {/* Toolbar Filters */}
      {subView !== 'activity' && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px', maxWidth: 420, marginRight: 'auto', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, display: 'flex', alignItems: 'center', padding: '0 14px' }}>
            <Search size={16} color="#64748B" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={subView === 'repository' ? 'Search title, description, file name...' : 'Search document, candidate, email, app ID...'}
              style={{ background: 'transparent', border: 'none', color: '#E2E8F0', padding: '10px 12px', outline: 'none', width: '100%', fontSize: 13 }}
            />
          </div>

          {subView === 'repository' ? (
            <>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, padding: '10px 14px', color: '#CBD5E1', fontSize: 13 }}
              >
                <option value="All">All Categories</option>
                {effectiveCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, padding: '10px 14px', color: '#CBD5E1', fontSize: 13 }}
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </>
          ) : (
            <select
              value={assignStatusFilter}
              onChange={(e) => setAssignStatusFilter(e.target.value)}
              style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, padding: '10px 14px', color: '#CBD5E1', fontSize: 13 }}
            >
              <option value="All">All Assignment Statuses</option>
              {ASSIGNMENT_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* VIEW 1: Repository Table */}
      {subView === 'repository' && (
        <div className="clay-card admin-table-container" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13, minWidth: 1050 }}>
              <thead>
                <tr style={{ background: 'linear-gradient(90deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%)', borderBottom: '1px solid #1E293B', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 11 }}>
                  <th style={{ padding: '16px 14px', width: 44, textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={filteredDocs.length > 0 && filteredDocs.every(d => selectedDocIds.includes(d.id))}
                      onChange={() => {
                        const allIds = filteredDocs.map(d => d.id);
                        const allSelected = allIds.every(id => selectedDocIds.includes(id));
                        setSelectedDocIds(allSelected ? [] : allIds);
                      }}
                      style={{ accentColor: '#10B981', cursor: 'pointer' }}
                    />
                  </th>
                  <th style={{ padding: '16px 18px' }}>Document Title</th>
                  <th style={{ padding: '16px 18px' }}>Category</th>
                  <th style={{ padding: '16px 18px' }}>Version</th>
                  <th style={{ padding: '16px 18px' }}>File</th>
                  <th style={{ padding: '16px 18px' }}>Assigned</th>
                  <th style={{ padding: '16px 18px' }}>Uploaded By</th>
                  <th style={{ padding: '16px 18px' }}>Status</th>
                  <th style={{ padding: '16px 18px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="9" style={{ padding: 50, textAlign: 'center', color: '#94A3B8' }}>Loading documents...</td></tr>
                ) : filteredDocs.length === 0 ? (
                  <tr><td colSpan="9" style={{ padding: 50, textAlign: 'center', color: '#64748B' }}>No documents found. Click &ldquo;Upload Document&rdquo; to add one.</td></tr>
                ) : (
                  filteredDocs.map((doc, idx) => {
                    const st = DOC_STATUS_STYLE[doc.status] || DOC_STATUS_STYLE.Active;
                    return (
                      <motion.tr
                        key={doc.id}
                        initial={{ background: idx % 2 === 0 ? 'rgba(6, 78, 59, 0.2)' : 'rgba(15, 23, 42, 0.4)' }}
                        animate={{ background: idx % 2 === 0 ? 'rgba(6, 78, 59, 0.2)' : 'rgba(15, 23, 42, 0.4)' }}
                        whileHover={{ background: 'rgba(16, 185, 129, 0.15)', boxShadow: 'inset 4px 0 0 #10B981' }}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                      >
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={selectedDocIds.includes(doc.id)}
                            onChange={() => setSelectedDocIds(prev => prev.includes(doc.id) ? prev.filter(x => x !== doc.id) : [...prev, doc.id])}
                            style={{ accentColor: '#10B981', cursor: 'pointer' }}
                          />
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: 'white' }}>{doc.title}</div>
                          {doc.description && <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{doc.description.slice(0, 70)}{doc.description.length > 70 ? '...' : ''}</div>}
                        </td>
                        <td style={{ padding: '14px 18px', color: '#CBD5E1' }}>{doc.categoryName || 'Other Documents'}</td>
                        <td style={{ padding: '14px 18px' }}>
                          <span style={{ padding: '3px 8px', borderRadius: 4, background: 'rgba(99, 102, 241, 0.14)', color: '#818CF8', fontSize: 11, fontWeight: 700 }}>
                            v{doc.currentVersion}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px', color: '#94A3B8', fontSize: 12 }}>
                          {doc.fileName ? `${doc.fileName} (${Math.max(1, Math.round((doc.fileSize || 0) / 1024))} KB)` : 'Metadata only'}
                        </td>
                        <td style={{ padding: '14px 18px', color: '#60A5FA', fontWeight: 700 }}>{doc.assignmentCount || 0} candidate(s)</td>
                        <td style={{ padding: '14px 18px', color: '#94A3B8', fontSize: 12 }}>{doc.uploadedBy || 'Admin'}</td>
                        <td style={{ padding: '14px 18px' }}>
                          <span style={{ padding: '4px 10px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color }}>
                            {doc.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#64748B' }}>
                            {canEdit && doc.status !== 'Archived' && (
                              <Send size={15} style={{ cursor: 'pointer', color: '#60A5FA' }} title="Assign to Candidate(s)" onClick={() => openAssignModal([doc.id])} />
                            )}
                            <Eye size={15} style={{ cursor: 'pointer' }} title="View Details & Versions" onClick={() => openViewDetails(doc)} />
                            {doc.shareToken && doc.isPublic !== 0 && doc.status !== 'Archived' && (
                              <>
                                <Link2
                                  size={15}
                                  style={{ cursor: 'pointer', color: '#38BDF8' }}
                                  title="Copy Public Page Link (anyone with link can view)"
                                  onClick={() => copyShareLink(doc.shareToken)}
                                />
                                <ExternalLink
                                  size={15}
                                  style={{ cursor: 'pointer', color: '#A78BFA' }}
                                  title="Open Public Document Page"
                                  onClick={() => window.open(`/docs/${doc.shareToken}`, '_blank', 'noopener,noreferrer')}
                                />
                              </>
                            )}
                            {doc.fileName && (
                              <Download
                                size={15}
                                style={{ cursor: 'pointer', color: '#34D399' }}
                                title="Download File"
                                onClick={() => triggerProtectedDownload(api.getDocumentDownloadUrl(doc.id), doc.fileName).catch(() => triggerToast && triggerToast('File unavailable', 'Error'))}
                              />
                            )}
                            {canEdit && (
                              <>
                                <Edit2 size={15} style={{ cursor: 'pointer', color: '#FBBF24' }} title="Edit / Upload New Version" onClick={() => openEditModal(doc)} />
                                {doc.status !== 'Archived' && (
                                  <Archive size={15} style={{ cursor: 'pointer' }} title="Archive" onClick={() => handleArchiveDoc(doc)} />
                                )}
                                <Trash2 size={15} style={{ cursor: 'pointer', color: '#F87171' }} title="Delete" onClick={() => setDeleteTarget(doc)} />
                              </>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: Assignments Tracker */}
      {subView === 'assignments' && (
        <div className="clay-card admin-table-container" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13, minWidth: 1100 }}>
              <thead>
                <tr style={{ background: 'linear-gradient(90deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%)', borderBottom: '1px solid #1E293B', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 11 }}>
                  <th style={{ padding: '16px 18px' }}>App ID</th>
                  <th style={{ padding: '16px 18px' }}>Candidate</th>
                  <th style={{ padding: '16px 18px' }}>Document</th>
                  <th style={{ padding: '16px 18px' }}>Category</th>
                  <th style={{ padding: '16px 18px' }}>Ver</th>
                  <th style={{ padding: '16px 18px' }}>Assigned / Due</th>
                  <th style={{ padding: '16px 18px' }}>Status</th>
                  <th style={{ padding: '16px 18px' }}>Submission</th>
                  <th style={{ padding: '16px 18px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.length === 0 ? (
                  <tr><td colSpan="9" style={{ padding: 50, textAlign: 'center', color: '#64748B' }}>No document assignments found.</td></tr>
                ) : (
                  filteredAssignments.map((a, idx) => {
                    const st = ASSIGNMENT_STATUS_STYLE[a.status] || ASSIGNMENT_STATUS_STYLE.Assigned;
                    return (
                      <tr
                        key={a.id}
                        style={{
                          background: idx % 2 === 0 ? 'rgba(6, 78, 59, 0.2)' : 'rgba(15, 23, 42, 0.4)',
                          borderBottom: '1px solid rgba(255,255,255,0.03)'
                        }}
                      >
                        <td style={{ padding: '14px 18px', color: '#6366F1', fontWeight: 700 }}>#{a.applicationId}</td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: 'white' }}>{a.candidateName || 'Candidate'}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{a.candidateEmail} • {a.appliedRole}</div>
                        </td>
                        <td style={{ padding: '14px 18px', color: 'white', fontWeight: 600 }}>{a.documentTitle}</td>
                        <td style={{ padding: '14px 18px', color: '#CBD5E1' }}>{a.categoryName}</td>
                        <td style={{ padding: '14px 18px', color: '#818CF8', fontWeight: 700 }}>v{a.documentVersion}</td>
                        <td style={{ padding: '14px 18px', color: '#94A3B8', fontSize: 12 }}>
                          <div>Assigned: {a.assignedDate || '—'}</div>
                          <div>Due: {a.dueDate || '—'}</div>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          {canEdit ? (
                            <select
                              value={a.status}
                              onChange={(e) => handleUpdateAssignmentStatus(a.id, e.target.value)}
                              style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: st.bg, color: st.color, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                            >
                              {ASSIGNMENT_STATUSES.map(s => <option key={s} value={s} style={{ background: '#0F172A', color: 'white' }}>{s}</option>)}
                            </select>
                          ) : (
                            <span style={{ padding: '4px 10px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color }}>{a.status}</span>
                          )}
                        </td>
                        <td style={{ padding: '14px 18px', fontSize: 12 }}>
                          {a.submissionFileName ? (
                            <button
                              onClick={() => triggerProtectedDownload(api.getSubmissionDownloadUrl(a.id), a.submissionFileName).catch(() => {})}
                              style={{ background: 'rgba(245, 158, 11, 0.14)', border: 'none', color: '#FBBF24', padding: '4px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                            >
                              {a.submissionFileName}
                            </button>
                          ) : (
                            <span style={{ color: '#64748B' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', gap: 8 }}>
                            {canEdit && (a.status === 'Submitted' || a.status === 'Under Review') && (
                              <>
                                <button onClick={() => handleReviewAssignment(a.id, 'Approved')} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#10B981', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Approve</button>
                                <button onClick={() => handleReviewAssignment(a.id, 'Rejected')} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#EF4444', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Reject</button>
                              </>
                            )}
                            {canEdit && a.status !== 'Revoked' && (
                              <button onClick={() => handleUpdateAssignmentStatus(a.id, 'Revoked')} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.4)', background: 'transparent', color: '#F87171', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                                Revoke
                              </button>
                            )}
                            {canEdit && a.status === 'Revoked' && (
                              <button onClick={() => handleUpdateAssignmentStatus(a.id, 'Assigned')} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(59,130,246,0.4)', background: 'transparent', color: '#60A5FA', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <RotateCcw size={11} /> Reassign
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: Audit History */}
      {subView === 'activity' && (
        <div className="clay-card" style={{ padding: 24 }}>
          <h4 style={{ margin: '0 0 16px 0', color: 'white', fontSize: 16, fontWeight: 800 }}>Document &amp; Assignment Audit History</h4>
          {activityLogs.length === 0 ? (
            <div style={{ color: '#64748B', fontSize: 13 }}>No activity recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 480, overflowY: 'auto' }}>
              {activityLogs.map(log => (
                <div key={log.id} style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#10B981', marginRight: 8 }}>{log.action}</span>
                    <span style={{ fontSize: 13, color: 'white', fontWeight: 600 }}>{log.details}</span>
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3 }}>
                      Actor: {log.actor || 'System'}
                      {log.fromStatus ? ` • ${log.fromStatus} → ${log.toStatus || ''}` : ''}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>{formatTimestamp(log.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload / Edit Document Modal */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div onClick={() => setIsUploadModalOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 998, background: 'rgba(2, 6, 23, 0.82)', backdropFilter: 'blur(14px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="clay-card" style={{ width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto', padding: '28px 32px', position: 'relative', borderTop: '4px solid #10B981' }}>
              <button onClick={() => setIsUploadModalOpen(false)} style={{ position: 'absolute', top: 18, right: 18, width: 34, height: 34, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.06)', color: '#94A3B8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
              <h3 style={{ margin: '0 0 18px 0', fontSize: 20, fontWeight: 900, color: 'white' }}>
                {editingDoc ? `Edit Document (Current v${editingDoc.currentVersion})` : 'Upload New Document'}
              </h3>
              <form onSubmit={handleSaveDocument} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>DOCUMENT TITLE *</label>
                  <input type="text" required value={docForm.title} onChange={(e) => setDocForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g., Standard Offer Letter Template" style={{ width: '100%', padding: '11px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>CATEGORY *</label>
                    <select value={docForm.categoryId} onChange={(e) => setDocForm(p => ({ ...p, categoryId: e.target.value }))} style={{ width: '100%', padding: '11px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }}>
                      {effectiveCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>STATUS</label>
                    <select value={docForm.status} onChange={(e) => setDocForm(p => ({ ...p, status: e.target.value }))} style={{ width: '100%', padding: '11px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }}>
                      <option value="Active">Active</option>
                      <option value="Draft">Draft</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>SHORT SUMMARY</label>
                  <input type="text" value={docForm.description} onChange={(e) => setDocForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief summary of the document or task..." style={{ width: '100%', padding: '11px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>PAGE EXPLANATION / TASK DETAILS (SHOWN ON PUBLIC LINK PAGE)</label>
                  <textarea rows={4} value={docForm.pageContent} onChange={(e) => setDocForm(p => ({ ...p, pageContent: e.target.value }))} placeholder="Explain the task, steps, requirements, or document instructions in detail..." style={{ width: '100%', padding: '11px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13, lineHeight: 1.5 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>
                    {editingDoc ? 'UPLOAD NEW VERSION / EXTRA TASK FILES (OPTIONAL — PDF, DOC, DOCX, MAX 10MB)' : 'TASK DOCUMENTS / FILES (SELECT ONE OR MULTIPLE — PDF, DOC, DOCX, MAX 10MB)'}
                  </label>
                  <input type="file" multiple accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.xlsx,.csv" onChange={(e) => setDocFiles(Array.from(e.target.files || []))} style={{ color: '#CBD5E1', fontSize: 12 }} />
                  {docFiles.length > 0 && (
                    <div style={{ fontSize: 11, color: '#34D399', marginTop: 6 }}>
                      {docFiles.length} file(s) selected: {docFiles.map(f => f.name).join(', ')}
                    </div>
                  )}
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#CBD5E1', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={docForm.isPublic}
                    onChange={(e) => setDocForm(p => ({ ...p, isPublic: e.target.checked }))}
                    style={{ accentColor: '#10B981' }}
                  />
                  <span>Enable Public Shareable Page Link (anyone with the link can view &amp; download)</span>
                </label>
                {editingDoc && (
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>VERSION / CHANGE NOTES</label>
                    <input type="text" value={docForm.changeNotes} onChange={(e) => setDocForm(p => ({ ...p, changeNotes: e.target.value }))} placeholder="What changed in this update?" style={{ width: '100%', padding: '10px 14px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                  </div>
                )}

                {/* Inline Assign Details while uploading/editing */}
                <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid #334155', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#34D399', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                      Assign to Candidate(s) (Optional — {uploadAssignAppIds.length} selected)
                    </span>
                    {applications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const matching = applications.filter(a => {
                            const q = uploadCandidateSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (a.name || '').toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q) || (a.jobTitle || '').toLowerCase().includes(q) || String(a.id).includes(q);
                          }).map(a => a.id);
                          const allSel = matching.length > 0 && matching.every(id => uploadAssignAppIds.includes(id));
                          setUploadAssignAppIds(allSel ? [] : matching);
                        }}
                        style={{ background: 'none', border: 'none', color: '#60A5FA', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Toggle All
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={uploadCandidateSearch}
                    onChange={(e) => setUploadCandidateSearch(e.target.value)}
                    placeholder="Search candidate by name, email, role, or app ID..."
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12, outline: 'none' }}
                  />
                  <div style={{ maxHeight: 140, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {applications.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#64748B', padding: 6 }}>No candidate applications loaded yet.</div>
                    ) : (
                      applications
                        .filter(a => {
                          const q = uploadCandidateSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (a.name || '').toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q) || (a.jobTitle || '').toLowerCase().includes(q) || String(a.id).includes(q);
                        })
                        .map(app => (
                          <label key={app.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 8px', borderRadius: 6, background: uploadAssignAppIds.includes(app.id) ? 'rgba(16, 185, 129, 0.14)' : 'transparent', cursor: 'pointer', fontSize: 12, color: 'white' }}>
                            <input
                              type="checkbox"
                              checked={uploadAssignAppIds.includes(app.id)}
                              onChange={() => setUploadAssignAppIds(prev => prev.includes(app.id) ? prev.filter(x => x !== app.id) : [...prev, app.id])}
                              style={{ accentColor: '#10B981' }}
                            />
                            <span>#{app.id} • <strong>{app.name || 'Unnamed'}</strong> ({app.jobTitle || 'Role'}) — {app.email}</span>
                          </label>
                        ))
                    )}
                  </div>
                  {uploadAssignAppIds.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 6 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 10, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>ASSIGNED DATE</label>
                        <input type="date" value={uploadAssignDate} onChange={(e) => setUploadAssignDate(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: 6, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12 }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 10, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>DUE DATE (OPTIONAL)</label>
                        <input type="date" value={uploadDueDate} onChange={(e) => setUploadDueDate(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: 6, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12 }} />
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: 10, fontWeight: 800, color: '#94A3B8', marginBottom: 4 }}>ASSIGNMENT INSTRUCTIONS</label>
                        <input type="text" value={uploadInstructions} onChange={(e) => setUploadInstructions(e.target.value)} placeholder="Instructions for selected candidate(s)..." style={{ width: '100%', padding: '7px 10px', borderRadius: 6, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12 }} />
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <button type="button" onClick={() => setIsUploadModalOpen(false)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#CBD5E1', cursor: 'pointer' }}>Cancel</button>
                  <button type="submit" disabled={saving} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #10B981, #059669)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
                    {saving ? 'Saving...' : uploadAssignAppIds.length > 0 ? `${editingDoc ? 'Save' : 'Upload'} & Assign (${uploadAssignAppIds.length})` : editingDoc ? 'Save Changes' : 'Upload Document'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Assign / Bulk Assign Modal */}
      <AnimatePresence>
        {isAssignModalOpen && (
          <div onClick={() => setIsAssignModalOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 998, background: 'rgba(2, 6, 23, 0.82)', backdropFilter: 'blur(14px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="clay-card" style={{ width: '100%', maxWidth: 780, maxHeight: '90vh', overflowY: 'auto', padding: '28px 32px', position: 'relative', borderTop: '4px solid #3B82F6' }}>
              <button onClick={() => setIsAssignModalOpen(false)} style={{ position: 'absolute', top: 18, right: 18, width: 34, height: 34, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.06)', color: '#94A3B8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
              <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontWeight: 900, color: 'white' }}>Assign Documents to Candidates</h3>
              <p style={{ margin: '0 0 20px 0', fontSize: 13, color: '#94A3B8' }}>
                Select one or multiple documents and assign them to individual or multiple candidates.
              </p>

              <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {/* Document Selection */}
                  <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid #334155', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 8, textTransform: 'uppercase' }}>
                      1. Select Document(s) ({assignDocIds.length})
                    </div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {documents.filter(d => d.status !== 'Archived').map(doc => (
                        <label key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, background: assignDocIds.includes(doc.id) ? 'rgba(59, 130, 246, 0.14)' : 'transparent', cursor: 'pointer', fontSize: 12, color: 'white' }}>
                          <input
                            type="checkbox"
                            checked={assignDocIds.includes(doc.id)}
                            onChange={() => setAssignDocIds(prev => prev.includes(doc.id) ? prev.filter(x => x !== doc.id) : [...prev, doc.id])}
                            style={{ accentColor: '#3B82F6' }}
                          />
                          <span>{doc.title} <span style={{ color: '#94A3B8' }}>(v{doc.currentVersion})</span></span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Candidate Selection */}
                  <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid #334155', borderRadius: 12, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase' }}>
                        2. Select Candidate(s) ({assignAppIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const visibleIds = filteredCandidatesForAssign.map(a => a.id);
                          const allSel = visibleIds.length > 0 && visibleIds.every(id => assignAppIds.includes(id));
                          setAssignAppIds(allSel ? [] : visibleIds);
                        }}
                        style={{ background: 'none', border: 'none', color: '#10B981', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Toggle All
                      </button>
                    </div>
                    <input
                      type="text"
                      value={candidateSearch}
                      onChange={(e) => setCandidateSearch(e.target.value)}
                      placeholder="Search name, email, app ID, role..."
                      style={{ width: '100%', padding: '7px 10px', borderRadius: 6, background: '#020617', border: '1px solid #334155', color: 'white', fontSize: 12, marginBottom: 8, outline: 'none' }}
                    />
                    <div style={{ maxHeight: 165, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {filteredCandidatesForAssign.map(app => (
                        <label key={app.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, background: assignAppIds.includes(app.id) ? 'rgba(16, 185, 129, 0.14)' : 'transparent', cursor: 'pointer', fontSize: 12, color: 'white' }}>
                          <input
                            type="checkbox"
                            checked={assignAppIds.includes(app.id)}
                            onChange={() => setAssignAppIds(prev => prev.includes(app.id) ? prev.filter(x => x !== app.id) : [...prev, app.id])}
                            style={{ accentColor: '#10B981' }}
                          />
                          <div>
                            <div style={{ fontWeight: 600 }}>#{app.id} • {app.name || 'Unnamed'}</div>
                            <div style={{ fontSize: 11, color: '#94A3B8' }}>{app.jobTitle} • {app.email}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>ASSIGNED DATE</label>
                    <input type="date" value={assignDate} onChange={(e) => setAssignDate(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>DUE DATE (OPTIONAL)</label>
                    <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#94A3B8', marginBottom: 6 }}>ASSIGNMENT INSTRUCTIONS</label>
                  <textarea rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Add instructions for the candidate(s)..." style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: '#0F172A', border: '1px solid #334155', color: 'white', fontSize: 13 }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" onClick={() => setIsAssignModalOpen(false)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#CBD5E1', cursor: 'pointer' }}>Cancel</button>
                  <button type="submit" disabled={assigning} style={{ padding: '10px 22px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #3B82F6, #2563EB)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
                    {assigning ? 'Assigning...' : `Assign (${assignDocIds.length * assignAppIds.length})`}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* View Document Details, Versions & History Modal */}
      <AnimatePresence>
        {viewingDoc && (
          <div onClick={() => setViewingDoc(null)} style={{ position: 'fixed', inset: 0, zIndex: 998, background: 'rgba(2, 6, 23, 0.82)', backdropFilter: 'blur(14px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="clay-card" style={{ width: '100%', maxWidth: 720, maxHeight: '90vh', overflowY: 'auto', padding: '28px 32px', position: 'relative', borderTop: '4px solid #6366F1' }}>
              <button onClick={() => setViewingDoc(null)} style={{ position: 'absolute', top: 18, right: 18, width: 34, height: 34, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.06)', color: '#94A3B8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
              <h3 style={{ margin: '0 0 6px 0', fontSize: 22, fontWeight: 900, color: 'white' }}>{viewingDoc.title}</h3>
              <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 12 }}>
                {viewingDoc.categoryName} • Version {viewingDoc.currentVersion} • Status: {viewingDoc.status}
              </div>
              {viewingDoc.shareToken && viewingDoc.isPublic !== 0 && viewingDoc.status !== 'Archived' && (
                <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10, background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 12, color: '#38BDF8', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <strong>Public Link:</strong> {`${window.location.origin}/docs/${viewingDoc.shareToken}`}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => copyShareLink(viewingDoc.shareToken)} style={{ padding: '5px 10px', borderRadius: 6, border: 'none', background: '#0EA5E9', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Copy Link</button>
                    <button onClick={() => window.open(`/docs/${viewingDoc.shareToken}`, '_blank', 'noopener,noreferrer')} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #38BDF8', background: 'transparent', color: '#38BDF8', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Open Page</button>
                  </div>
                </div>
              )}
              <p style={{ color: '#CBD5E1', fontSize: 14, lineHeight: 1.6, marginBottom: 20, whiteSpace: 'pre-wrap' }}>{viewingDoc.pageContent || viewingDoc.description || 'No description.'}</p>

              {Array.isArray(viewingDoc.versions) && viewingDoc.versions.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 8 }}>Version History</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {viewingDoc.versions.map(v => (
                      <div key={v.id} style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(15,23,42,0.7)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                        <div>
                          <strong style={{ color: '#818CF8' }}>v{v.versionNumber}</strong> — {v.fileName || 'No file'} ({v.changeNotes || 'Update'})
                        </div>
                        {v.fileName && (
                          <button onClick={() => triggerProtectedDownload(api.getDocumentDownloadUrl(viewingDoc.id, v.versionNumber), v.fileName).catch(() => {})} style={{ background: 'none', border: 'none', color: '#34D399', cursor: 'pointer', fontWeight: 700, fontSize: 11 }}>
                            Download v{v.versionNumber}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(viewingDoc.assignments) && viewingDoc.assignments.length > 0 && (
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 8 }}>Assigned Candidates ({viewingDoc.assignments.length})</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {viewingDoc.assignments.map(a => (
                      <div key={a.id} style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(15,23,42,0.7)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                        <span style={{ color: 'white' }}>#{a.applicationId} • {a.candidateName} ({a.appliedRole})</span>
                        <span style={{ color: (ASSIGNMENT_STATUS_STYLE[a.status] || ASSIGNMENT_STATUS_STYLE.Assigned).color, fontWeight: 700 }}>{a.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDoc}
        title="Delete Document"
        itemName={deleteTarget?.title || ''}
        message="This will permanently delete the document, its version history, and associated assignments."
        loading={false}
      />
    </div>
  );
}
