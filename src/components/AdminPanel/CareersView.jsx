import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Search, RefreshCw, Download, Trash2, Eye, X,
  Mail, Phone, Calendar, GraduationCap, Clock, ExternalLink,
  FileText, User, Filter, ChevronLeft, ChevronRight, Award,
  ListFilter, FileSpreadsheet, Plus, Edit2, Printer, CheckCircle2, Paperclip
} from 'lucide-react';
import { api, API_BASE_URL } from '../../utils/api';
import { ConfirmDeleteModal, formatTimestamp } from './SharedComponents';
import DocumentationPanel, { CandidateDocumentsSection } from './DocumentationPanel';

function classifyApplication(app, jobsMap) {
  const rawTitle = (app?.jobTitle || '').trim();
  const titleLower = rawTitle.toLowerCase();

  const matchedJob = jobsMap.get(titleLower);
  const explicitType = (app?.type || app?.category || matchedJob?.type || '').toLowerCase();

  if (explicitType.includes('intern')) return 'Internship';
  if (explicitType.includes('contract') || explicitType.includes('freelance')) return 'Contract';
  if (explicitType.includes('full') || explicitType.includes('job') || explicitType.includes('part')) {
    if (explicitType.includes('part')) return 'Contract';
    return 'Jobs';
  }

  if (
    titleLower.includes('intern') ||
    titleLower.includes('trainee')
  ) {
    return 'Internship';
  }

  if (
    titleLower.includes('contract') ||
    titleLower.includes('freelance') ||
    titleLower.includes('consultant') ||
    titleLower.includes('part-time') ||
    titleLower.includes('part time')
  ) {
    return 'Contract';
  }

  return 'Jobs';
}

const DEFAULT_COL_WIDTHS = {
  select: 48,
  id: 80,
  name: 185,
  jobTitle: 220,
  category: 125,
  dob: 120,
  gender: 105,
  email: 215,
  phone: 140,
  qualification: 170,
  experience: 135,
  skills: 210,
  linkedin: 150,
  portfolio: 150,
  resumeFileName: 170,
  submittedAt: 185,
  actions: 120,
};

const COLUMNS = [
  { key: 'select', label: '', filterable: false, resizable: false },
  { key: 'id', label: 'ID', filterable: true, resizable: true },
  { key: 'name', label: 'Candidate Name', filterable: true, resizable: true },
  { key: 'jobTitle', label: 'Applied Role', filterable: true, resizable: true },
  { key: 'category', label: 'Category', filterable: true, resizable: true },
  { key: 'dob', label: 'DOB', filterable: true, resizable: true },
  { key: 'gender', label: 'Gender', filterable: true, resizable: true },
  { key: 'email', label: 'Email', filterable: true, resizable: true },
  { key: 'phone', label: 'Phone', filterable: true, resizable: true },
  { key: 'qualification', label: 'Qualification', filterable: true, resizable: true },
  { key: 'experience', label: 'Experience', filterable: true, resizable: true },
  { key: 'skills', label: 'Skills', filterable: true, resizable: true },
  { key: 'linkedin', label: 'LinkedIn', filterable: true, resizable: true },
  { key: 'portfolio', label: 'Portfolio', filterable: true, resizable: true },
  { key: 'resumeFileName', label: 'Resume', filterable: true, resizable: true },
  { key: 'submittedAt', label: 'Submitted', filterable: true, resizable: true },
  { key: 'actions', label: 'Actions', filterable: false, resizable: true },
];

const COL_STORAGE_KEY = 'klanvision_applications_col_widths_v2';
const DOCS_STORAGE_KEY = 'klanvision_application_docs';

const DOC_TYPES = [
  'Offer Letter',
  'Joining Letter',
  'NDA / Agreement',
  'Onboarding',
  'Assignment',
  'Other',
];

const DOC_STATUS_META = {
  Assigned: { color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.14)' },
  Draft: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  Sent: { color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.14)' },
  Signed: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
};

const DUMMY_DOCS = [
  {
    id: 'DOC-104201',
    title: 'Offer Letter - Frontend Developer',
    type: 'Offer Letter',
    status: 'Sent',
    candidateId: null,
    candidateName: 'Aarav Sharma',
    candidateEmail: 'aarav.sharma@example.com',
    candidateRole: 'Frontend Developer',
    content: 'Dear Aarav Sharma,\n\nWe are pleased to offer you the Full-Time position of Frontend Developer at Klanvision. Please review and confirm your acceptance within 5 business days.',
    attachmentName: '',
    attachmentData: '',
    createdBy: 'Admin',
    createdAt: '2026-12-09T10:30:00.000Z',
    updatedAt: '2026-12-09T10:30:00.000Z',
  },
  {
    id: 'DOC-104202',
    title: 'Remote Joining Letter - Data Engineer',
    type: 'Joining Letter',
    status: 'Signed',
    candidateId: null,
    candidateName: 'Priya Nair',
    candidateEmail: 'priya.nair@example.com',
    candidateRole: 'Data Engineer',
    content: 'Dear Priya Nair,\n\nWelcome to Klanvision as Data Engineer! Your official joining date is confirmed. You will receive your workspace credentials and orientation calendar link prior to day one.',
    attachmentName: '',
    attachmentData: '',
    createdBy: 'Admin',
    createdAt: '2026-12-08T14:15:00.000Z',
    updatedAt: '2026-12-08T14:15:00.000Z',
  },
  {
    id: 'DOC-104203',
    title: 'Standard NDA & IP Agreement',
    type: 'NDA / Agreement',
    status: 'Assigned',
    candidateId: null,
    candidateName: 'Rohan Verma',
    candidateEmail: 'rohan.verma@example.com',
    candidateRole: 'DevSecOps Engineer',
    content: 'This Non-Disclosure Agreement is entered into with Rohan Verma (DevSecOps Engineer) to protect all proprietary source code, client data, architecture designs, and business information shared during the engagement.',
    attachmentName: '',
    attachmentData: '',
    createdBy: 'Admin',
    createdAt: '2026-12-10T09:00:00.000Z',
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'DOC-104204',
    title: 'Technical Task - React.js Web Development',
    type: 'Assignment',
    status: 'Draft',
    candidateId: null,
    candidateName: 'Sneha Patel',
    candidateEmail: 'sneha.patel@example.com',
    candidateRole: 'React.js Web Development',
    content: 'Hi Sneha Patel,\nAs part of the React.js Web Development evaluation, please build a small responsive module with clean state management and submit the GitHub repo link within 48 hours.',
    attachmentName: '',
    attachmentData: '',
    createdBy: 'Admin',
    createdAt: '2026-12-10T16:45:00.000Z',
    updatedAt: '2026-12-10T16:45:00.000Z',
  },
];

const DOC_EXAMPLES_BY_TYPE = {
  'Offer Letter': [
    {
      label: 'Full-Time Offer',
      text: 'Dear {{name}},\n\nWe are pleased to offer you the Full-Time position of {{role}} at Klanvision. Your skills and experience stood out during our selection process. Please review and confirm your acceptance within 5 business days.'
    },
    {
      label: 'Internship Offer',
      text: 'Dear {{name}},\n\nCongratulations! We are excited to offer you an Internship opportunity for {{role}} at Klanvision. During this program, you will work closely with our engineering team on live deliverables.'
    },
    {
      label: 'Contract Offer',
      text: 'Dear {{name}},\n\nKlanvision is pleased to engage you on a Contract basis for the {{role}} role. This engagement covers milestone-based deliverables and flexible remote collaboration.'
    },
    {
      label: 'Conditional Offer',
      text: 'Dear {{name}},\n\nWe are delighted to extend a conditional offer for the {{role}} position, subject to final document verification and reference checks. Welcome aboard!'
    },
  ],
  'Joining Letter': [
    {
      label: 'Remote Joining',
      text: 'Dear {{name}},\n\nWelcome to Klanvision as {{role}}! Your official joining date is confirmed. You will receive your workspace credentials and orientation calendar link prior to day one.'
    },
    {
      label: 'On-Site Joining',
      text: 'Dear {{name}},\n\nWe look forward to welcoming you on-site as {{role}}. Please report to the HR desk at 10:00 AM IST with a valid government ID and academic certificates.'
    },
    {
      label: 'Internship Kickoff',
      text: 'Dear {{name}},\n\nYour internship in {{role}} officially begins this week. Your mentor will walk you through the project roadmap and weekly check-in schedule.'
    },
    {
      label: 'Immediate Joining',
      text: 'Dear {{name}},\n\nThank you for confirming your immediate availability for {{role}}. Please complete your pre-joining verification form so we can finalize your onboarding.'
    },
  ],
  'NDA / Agreement': [
    {
      label: 'Standard NDA',
      text: 'This Non-Disclosure Agreement is entered into with {{name}} ({{role}}) to protect all proprietary source code, client data, architecture designs, and business information shared during the engagement.'
    },
    {
      label: 'IP Assignment',
      text: 'All software, designs, documentation, and deliverables created by {{name}} while serving as {{role}} at Klanvision shall remain the exclusive intellectual property of Klanvision.'
    },
    {
      label: 'Contractor Confidentiality',
      text: 'As an independent contractor for {{role}}, {{name}} agrees not to disclose or reuse any confidential client materials, credentials, or internal workflows.'
    },
    {
      label: 'Intern Confidentiality',
      text: 'During the {{role}} internship, {{name}} agrees to maintain strict confidentiality over all training datasets, repositories, and internal project discussions.'
    },
  ],
  'Onboarding': [
    {
      label: 'Day 1 Checklist',
      text: 'Welcome {{name}} ({{role}})!\n1. Set up company email & Slack/Teams\n2. Accept GitHub/repository invites\n3. Attend 30-min security & tools orientation\n4. Meet your team lead'
    },
    {
      label: 'Dev Environment Setup',
      text: 'Hi {{name}},\nBefore your first standup for {{role}}, please install Node.js, Git, and VS Code, and verify access to the staging environment.'
    },
    {
      label: 'HR & Payroll Setup',
      text: 'Hi {{name}},\nTo complete your {{role}} onboarding, please submit your PAN/ID proof, bank account details, and emergency contact information.'
    },
    {
      label: 'First Week Roadmap',
      text: 'Hi {{name}},\nWeek 1 goals for {{role}}:\n- Review product architecture docs\n- Shadow one sprint planning call\n- Complete your starter ticket by Friday'
    },
  ],
  'Assignment': [
    {
      label: 'Technical Task',
      text: 'Hi {{name}},\nAs part of the {{role}} evaluation, please build a small responsive module with clean state management and submit the GitHub repo link within 48 hours.'
    },
    {
      label: 'System Design Brief',
      text: 'Hi {{name}},\nFor the {{role}} round, prepare a 1-page architecture diagram and API contract covering authentication, caching, and error handling.'
    },
    {
      label: 'UI/UX Case Study',
      text: 'Hi {{name}},\nPlease design a clean 3-screen user flow for our {{role}} assessment in Figma, including component states and mobile responsiveness.'
    },
    {
      label: 'Debugging Challenge',
      text: 'Hi {{name}},\nReview the attached {{role}} code snippet, identify the performance and security issues, and provide a brief summary of your fixes.'
    },
  ],
  'Other': [
    {
      label: 'Interview Follow-Up',
      text: 'Hi {{name}},\nThank you for interviewing for {{role}} at Klanvision. Please find the next-step details and schedule notes below.'
    },
    {
      label: 'Document Request',
      text: 'Hi {{name}},\nRegarding your {{role}} application, please share your updated resume, portfolio links, and availability for a quick call.'
    },
    {
      label: 'Reference Check',
      text: 'Hi {{name}},\nAs part of finalizing your {{role}} application, kindly provide 2 professional or academic references with email and phone contact details.'
    },
    {
      label: 'General Notice',
      text: 'Hi {{name}},\nThis is an official update regarding your {{role}} application at Klanvision. Please review the details and reply with any questions.'
    },
  ],
};

const CATEGORY_META = {
  Jobs: {
    label: 'Jobs',
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.12)',
  },
  Contract: {
    label: 'Contract',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.12)',
  },
  Internship: {
    label: 'Internship',
    color: '#10B981',
    bg: 'rgba(16, 185, 129, 0.12)',
  },
};

function getColumnValue(app, colKey) {
  switch (colKey) {
    case 'id':
      return `#${app.id}`;
    case 'name':
      return app.name || 'Unnamed';
    case 'jobTitle':
      return app.jobTitle || 'General Application';
    case 'category':
      return app.category || 'Jobs';
    case 'dob':
      return app.dob || '—';
    case 'gender':
      return app.gender || '—';
    case 'email':
      return app.email || '—';
    case 'phone':
      return app.phone || '—';
    case 'qualification':
      return app.qualification || '—';
    case 'experience':
      return app.experience || '—';
    case 'skills':
      return app.skills || '—';
    case 'linkedin':
      return app.linkedin || '—';
    case 'portfolio':
      return app.portfolio || '—';
    case 'resumeFileName':
      return app.resumeFileName || '—';
    case 'submittedAt':
      return formatTimestamp(app.submittedAt) || '—';
    default:
      return '';
  }
}

export default function CareersView({ triggerToast, canEdit = true, addActivity, currentUser }) {
  const [activeSubTab, setActiveSubTab] = useState('applications'); // 'applications' | 'documentation'
  const [applications, setApplications] = useState([]);
  const [jobsList, setJobsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [columnFilters, setColumnFilters] = useState({});
  const [activeFilterColumn, setActiveFilterColumn] = useState(null);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const filterDropdownRef = useRef(null);

  const [selectedApp, setSelectedApp] = useState(null);
  const [detailTab, setDetailTab] = useState('profile'); // 'profile' | 'documents'
  const [assignTargetApp, setAssignTargetApp] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Documentation tab state
  const [docs, setDocs] = useState(() => {
    try {
      const saved = localStorage.getItem(DOCS_STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DUMMY_DOCS;
  });
  const [docSearch, setDocSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('All');
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState(null);
  const [docForm, setDocForm] = useState({
    title: '',
    type: 'Offer Letter',
    candidateId: '',
    status: 'Assigned',
    content: '',
    attachmentName: '',
    attachmentData: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    } catch {
      // ignore
    }
  }, [docs]);

  const [colWidths, setColWidths] = useState(() => {
    try {
      const saved = localStorage.getItem(COL_STORAGE_KEY);
      if (saved) return { ...DEFAULT_COL_WIDTHS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_COL_WIDTHS };
  });
  const [resizingCol, setResizingCol] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(COL_STORAGE_KEY, JSON.stringify(colWidths));
    } catch {
      // ignore
    }
  }, [colWidths]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setActiveFilterColumn(null);
        setDropdownSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const startResize = (colKey, e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = colWidths[colKey] || DEFAULT_COL_WIDTHS[colKey] || 140;
    setResizingCol(colKey);

    const onMouseMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      const nextWidth = Math.max(70, Math.min(600, startWidth + delta));
      setColWidths(prev => ({ ...prev, [colKey]: nextWidth }));
    };

    const onMouseUp = () => {
      setResizingCol(null);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const resetColWidths = () => {
    setColWidths({ ...DEFAULT_COL_WIDTHS });
    try {
      localStorage.removeItem(COL_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (triggerToast) triggerToast('Column widths reset to default.', 'Applications');
  };

  const totalTableWidth = useMemo(
    () => COLUMNS.reduce((sum, col) => sum + (colWidths[col.key] || DEFAULT_COL_WIDTHS[col.key]), 0),
    [colWidths]
  );

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const [appsData, jobsData] = await Promise.all([
        api.getApplications(),
        api.getJobs().catch(() => [])
      ]);
      setApplications(Array.isArray(appsData) ? appsData : []);
      setJobsList(Array.isArray(jobsData) ? jobsData : []);
    } catch (err) {
      console.error('Failed to load applications:', err);
      setError('Could not load candidate applications. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const jobsMap = useMemo(() => {
    const map = new Map();
    jobsList.forEach(j => {
      if (j?.title) map.set(j.title.trim().toLowerCase(), j);
    });
    return map;
  }, [jobsList]);

  const enrichedApplications = useMemo(() => {
    return applications.map(app => ({
      ...app,
      category: classifyApplication(app, jobsMap),
    }));
  }, [applications, jobsMap]);

  const counts = useMemo(() => {
    const res = { All: enrichedApplications.length, Jobs: 0, Contract: 0, Internship: 0 };
    enrichedApplications.forEach(app => {
      if (res[app.category] !== undefined) res[app.category] += 1;
    });
    return res;
  }, [enrichedApplications]);

  const getUniqueColumnValues = (colKey) => {
    const vals = enrichedApplications.map(app => getColumnValue(app, colKey));
    return [...new Set(vals)].sort((a, b) => String(a).localeCompare(String(b)));
  };

  const handleColumnFilterToggle = (colKey, value) => {
    setColumnFilters(prev => {
      const current = prev[colKey] || [];
      const next = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];
      return { ...prev, [colKey]: next };
    });
    setCurrentPage(1);
  };

  const clearColumnFilter = (colKey) => {
    setColumnFilters(prev => {
      const copy = { ...prev };
      delete copy[colKey];
      return copy;
    });
    setCurrentPage(1);
  };

  const activeFilterCount = useMemo(
    () => Object.values(columnFilters).reduce((acc, arr) => acc + (arr?.length > 0 ? 1 : 0), 0),
    [columnFilters]
  );

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setColumnFilters({});
    setActiveFilterColumn(null);
    setDropdownSearch('');
    setCurrentPage(1);
  };

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedApplications.filter(app => {
      const matchesCategory = categoryFilter === 'All' || app.category === categoryFilter;
      if (!matchesCategory) return false;

      const passesColumnFilters = Object.entries(columnFilters).every(([colKey, selectedValues]) => {
        if (!selectedValues || selectedValues.length === 0) return true;
        return selectedValues.includes(getColumnValue(app, colKey));
      });
      if (!passesColumnFilters) return false;

      if (!q) return true;
      return (
        (app.name || '').toLowerCase().includes(q) ||
        (app.email || '').toLowerCase().includes(q) ||
        (app.phone || '').toLowerCase().includes(q) ||
        (app.jobTitle || '').toLowerCase().includes(q) ||
        (app.skills || '').toLowerCase().includes(q) ||
        (app.qualification || '').toLowerCase().includes(q) ||
        (app.experience || '').toLowerCase().includes(q) ||
        String(app.id || '').includes(q)
      );
    });
  }, [enrichedApplications, categoryFilter, columnFilters, searchQuery]);

  const totalPages = Math.ceil(filteredApplications.length / itemsPerPage) || 1;
  const paginatedApplications = filteredApplications.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const filteredIds = useMemo(() => filteredApplications.map(a => a.id), [filteredApplications]);
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => selectedIds.includes(id));

  const toggleSelectRow = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const clearSelection = () => setSelectedIds([]);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      const results = await Promise.allSettled(
        selectedIds.map(id => api.deleteApplication(id))
      );
      const deletedIds = selectedIds.filter((_, idx) => results[idx].status === 'fulfilled');
      const failedCount = selectedIds.length - deletedIds.length;

      if (deletedIds.length > 0) {
        setApplications(prev => prev.filter(a => !deletedIds.includes(a.id)));
        if (selectedApp && deletedIds.includes(selectedApp.id)) setSelectedApp(null);
        setSelectedIds(prev => prev.filter(id => !deletedIds.includes(id)));
        if (addActivity) {
          addActivity(
            currentUser?.name || 'Admin',
            'Bulk Applications Removed',
            'content',
            'warning',
            `Deleted ${deletedIds.length} candidate application(s)`
          );
        }
      }

      if (triggerToast) {
        if (failedCount === 0) {
          triggerToast(`Deleted ${deletedIds.length} selected application(s).`, 'Applications');
        } else {
          triggerToast(`Deleted ${deletedIds.length} application(s); ${failedCount} failed.`, 'Applications');
        }
      }
    } catch (err) {
      console.error('Bulk delete error:', err);
      if (triggerToast) triggerToast('Failed to delete selected applications.', 'Applications Error');
    } finally {
      setDeleting(false);
      setBulkDeleteOpen(false);
    }
  };

  const handleCategorySelect = (cat) => {
    setCategoryFilter(cat);
    setCurrentPage(1);
  };

  const handleDownloadResume = async (app) => {
    if (!app?.id) return;
    setDownloadingId(app.id);
    try {
      let token = null;
      try {
        const sessionStr = localStorage.getItem('klanvision_admin_session');
        if (sessionStr) {
          const session = JSON.parse(sessionStr);
          token = session?.user?.token || null;
        }
      } catch {
        // ignore
      }
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      let res = await fetch(`${API_BASE_URL}/applications/${app.id}/resume`, { headers });
      if (res.status === 404) {
        res = await fetch(`${API_BASE_URL}/applications/resume/${app.id}`, { headers });
      }
      if (!res.ok) {
        throw new Error('Resume not found');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = app.resumeFileName || `resume-${app.name || app.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (triggerToast) triggerToast(`Downloaded resume for ${app.name || 'candidate'}.`, 'Applications');
    } catch (err) {
      console.error('Resume download error:', err);
      if (triggerToast) triggerToast('Resume file is unavailable for this application.', 'Applications Error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteApplication(deleteTarget.id);
      setApplications(prev => prev.filter(a => a.id !== deleteTarget.id));
      if (selectedApp?.id === deleteTarget.id) setSelectedApp(null);
      if (addActivity) {
        addActivity(
          currentUser?.name || 'Admin',
          'Application Removed',
          'content',
          'warning',
          `Deleted application for ${deleteTarget.name || 'Candidate'} (${deleteTarget.jobTitle || 'Role'})`
        );
      }
      if (triggerToast) triggerToast(`Deleted application from ${deleteTarget.name || 'candidate'}.`, 'Applications');
    } catch (err) {
      console.error('Delete application error:', err);
      if (triggerToast) triggerToast('Failed to delete application.', 'Applications Error');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleExportExcel = async () => {
    if (filteredApplications.length === 0) {
      if (triggerToast) triggerToast('No filtered applications to export.', 'Applications');
      return;
    }
    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Applications');

      worksheet.columns = [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'Candidate Name', key: 'name', width: 24 },
        { header: 'Applied Role', key: 'jobTitle', width: 28 },
        { header: 'Category', key: 'category', width: 14 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Phone', key: 'phone', width: 18 },
        { header: 'DOB', key: 'dob', width: 14 },
        { header: 'Gender', key: 'gender', width: 12 },
        { header: 'Qualification', key: 'qualification', width: 22 },
        { header: 'Experience', key: 'experience', width: 16 },
        { header: 'Skills', key: 'skills', width: 32 },
        { header: 'LinkedIn', key: 'linkedin', width: 30 },
        { header: 'Portfolio', key: 'portfolio', width: 30 },
        { header: 'Resume File', key: 'resumeFileName', width: 24 },
        { header: 'Submitted At', key: 'submittedAt', width: 24 },
      ];

      worksheet.getRow(1).eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF059669' } },
          left: { style: 'thin', color: { argb: 'FF059669' } },
          bottom: { style: 'thin', color: { argb: 'FF059669' } },
          right: { style: 'thin', color: { argb: 'FF059669' } },
        };
      });

      filteredApplications.forEach((app, index) => {
        const row = worksheet.addRow({
          id: app.id,
          name: app.name || '',
          jobTitle: app.jobTitle || '',
          category: app.category || '',
          email: app.email || '',
          phone: app.phone || '',
          dob: app.dob || '',
          gender: app.gender || '',
          qualification: app.qualification || '',
          experience: app.experience || '',
          skills: app.skills || '',
          linkedin: app.linkedin || '',
          portfolio: app.portfolio || '',
          resumeFileName: app.resumeFileName || '',
          submittedAt: formatTimestamp(app.submittedAt) || app.submittedAt || '',
        });

        if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0FDF4' } };
          });
        }
      });

      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(new Blob([buffer]), `KlanVision_Applications_${categoryFilter}.xlsx`);
      if (triggerToast) triggerToast(`Exported ${filteredApplications.length} filtered application(s) to Excel.`, 'Applications');
    } catch (err) {
      console.error('Excel export error:', err);
      if (triggerToast) triggerToast('Failed to export Excel.', 'Applications Error');
    }
  };

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return docs.filter(d => {
      if (docTypeFilter !== 'All' && d.type !== docTypeFilter) return false;
      if (!q) return true;
      return (
        (d.title || '').toLowerCase().includes(q) ||
        (d.type || '').toLowerCase().includes(q) ||
        (d.candidateName || '').toLowerCase().includes(q) ||
        (d.candidateEmail || '').toLowerCase().includes(q) ||
        (d.candidateRole || '').toLowerCase().includes(q) ||
        (d.content || '').toLowerCase().includes(q)
      );
    });
  }, [docs, docTypeFilter, docSearch]);

  const docStats = useMemo(() => ({
    total: docs.length,
    assigned: docs.filter(d => d.status === 'Assigned' || d.status === 'Sent').length,
    draft: docs.filter(d => d.status === 'Draft').length,
    signed: docs.filter(d => d.status === 'Signed').length,
  }), [docs]);

  const openCreateDocModal = () => {
    setEditingDoc(null);
    setDocForm({
      title: '',
      type: 'Offer Letter',
      candidateId: enrichedApplications[0]?.id ? String(enrichedApplications[0].id) : '',
      status: 'Assigned',
      content: '',
      attachmentName: '',
      attachmentData: '',
    });
    setIsDocModalOpen(true);
  };

  const openEditDocModal = (doc) => {
    setEditingDoc(doc);
    setDocForm({
      title: doc.title || '',
      type: doc.type || 'Offer Letter',
      candidateId: doc.candidateId ? String(doc.candidateId) : '',
      status: doc.status || 'Assigned',
      content: doc.content || '',
      attachmentName: doc.attachmentName || '',
      attachmentData: doc.attachmentData || '',
    });
    setIsDocModalOpen(true);
  };

  const handleDocFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      if (triggerToast) triggerToast('Attachment must be under 2 MB.', 'Documentation');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setDocForm(prev => ({
        ...prev,
        attachmentName: file.name,
        attachmentData: reader.result || '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDoc = (e) => {
    e.preventDefault();
    if (!docForm.title.trim()) {
      if (triggerToast) triggerToast('Please enter a document title.', 'Documentation');
      return;
    }
    const candidate = enrichedApplications.find(a => String(a.id) === String(docForm.candidateId));
    const nowIso = new Date().toISOString();

    if (editingDoc) {
      setDocs(prev => prev.map(d => d.id === editingDoc.id ? {
        ...d,
        title: docForm.title.trim(),
        type: docForm.type,
        status: docForm.status,
        content: docForm.content,
        attachmentName: docForm.attachmentName,
        attachmentData: docForm.attachmentData,
        candidateId: candidate ? candidate.id : d.candidateId,
        candidateName: candidate ? (candidate.name || 'Unnamed') : (d.candidateName || 'Unassigned'),
        candidateEmail: candidate ? (candidate.email || '') : (d.candidateEmail || ''),
        candidateRole: candidate ? (candidate.jobTitle || '') : (d.candidateRole || ''),
        updatedAt: nowIso,
      } : d));
      if (triggerToast) triggerToast(`Updated documentation "${docForm.title.trim()}".`, 'Documentation');
    } else {
      const newDoc = {
        id: `DOC-${Date.now().toString().slice(-6)}`,
        title: docForm.title.trim(),
        type: docForm.type,
        status: docForm.status,
        content: docForm.content,
        attachmentName: docForm.attachmentName,
        attachmentData: docForm.attachmentData,
        candidateId: candidate ? candidate.id : null,
        candidateName: candidate ? (candidate.name || 'Unnamed') : 'Unassigned',
        candidateEmail: candidate ? (candidate.email || '') : '',
        candidateRole: candidate ? (candidate.jobTitle || '') : '',
        createdBy: currentUser?.name || 'Admin',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDocs(prev => [newDoc, ...prev]);
      if (addActivity) {
        addActivity(
          currentUser?.name || 'Admin',
          'Documentation Created',
          'content',
          'success',
          `Created "${newDoc.title}" for ${newDoc.candidateName}`
        );
      }
      if (triggerToast) triggerToast(`Created documentation and assigned to ${newDoc.candidateName}.`, 'Documentation');
    }
    setIsDocModalOpen(false);
    setEditingDoc(null);
  };

  const handleDownloadDocText = (doc) => {
    if (doc.attachmentData) {
      const a = document.createElement('a');
      a.href = doc.attachmentData;
      a.download = doc.attachmentName || `${doc.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    const textContent = [
      `DOCUMENT: ${doc.title}`,
      `TYPE: ${doc.type}`,
      `STATUS: ${doc.status}`,
      `ASSIGNED CANDIDATE: ${doc.candidateName} (${doc.candidateEmail || 'No email'})`,
      `ROLE: ${doc.candidateRole || 'N/A'}`,
      `CREATED: ${formatTimestamp(doc.createdAt) || doc.createdAt}`,
      '----------------------------------------',
      doc.content || '',
    ].join('\n');
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.replace(/[^a-z0-9-_]+/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    if (filteredApplications.length === 0) {
      if (triggerToast) triggerToast('No filtered applications to export.', 'Applications');
      return;
    }
    const headers = [
      'ID', 'Candidate Name', 'Role Applied', 'Category', 'Email', 'Phone',
      'DOB', 'Gender', 'Qualification', 'Experience', 'Skills',
      'LinkedIn', 'Portfolio', 'Resume File', 'Submitted At'
    ];
    const escapeCsv = (val) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredApplications.map(a => [
      a.id, a.name, a.jobTitle, a.category, a.email, a.phone,
      a.dob, a.gender, a.qualification, a.experience, a.skills,
      a.linkedin, a.portfolio, a.resumeFileName, formatTimestamp(a.submittedAt) || a.submittedAt
    ].map(escapeCsv).join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KlanVision_Applications_${categoryFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (triggerToast) triggerToast(`Exported ${filteredApplications.length} filtered application(s) to CSV.`, 'Applications');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 30, color: 'white', position: 'relative' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>
            Applications <span style={{ color: '#F97316' }}>Management</span>
          </h2>
          <p style={{ color: '#94A3B8', margin: '8px 0 0 0', fontSize: 14 }}>
            Manage candidate applications and create assigned candidate documentation
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {activeSubTab === 'applications' ? (
            <>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleExportCSV}
                style={{
                  background: '#0F172A',
                  color: '#CBD5E1',
                  border: '1px solid #1E293B',
                  padding: '12px 18px',
                  borderRadius: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  fontSize: 13
                }}
              >
                <Download size={16} /> Export CSV ({filteredApplications.length})
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.5)' }}
                whileTap={{ scale: 0.95 }}
                onClick={handleExportExcel}
                style={{
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '12px 22px',
                  borderRadius: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px 0 rgba(16, 185, 129, 0.39)',
                  transition: 'all 0.3s ease',
                  fontSize: 13
                }}
              >
                <FileSpreadsheet size={18} strokeWidth={2.3} /> Export Excel ({filteredApplications.length})
              </motion.button>
            </>
          ) : null}
        </div>
      </div>

      {/* Sub-Tabs: Applications | Documentation */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 14 }}>
        {[
          { id: 'applications', label: 'Applications', count: counts.All, icon: Briefcase },
          { id: 'documentation', label: 'Documentation', count: null, icon: FileText },
        ].map(tab => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                padding: '10px 20px',
                borderRadius: 10,
                border: active ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(255,255,255,0.06)',
                background: active ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.15))' : '#0F172A',
                color: active ? '#34D399' : '#94A3B8',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transition: 'all 0.2s'
              }}
            >
              <tab.icon size={15} />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255,255,255,0.06)',
                    color: active ? '#A7F3D0' : '#CBD5E1'
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeSubTab === 'applications' ? (
        <>

      {/* Stats Cards */}
      <div className="admin-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
        <motion.div
          onClick={() => handleCategorySelect('All')}
          whileHover={{ scale: 1.02, y: -5 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="clay-card clay-card-interactive"
          style={{
            padding: 24,
            borderTop: '4px solid #8B5CF6',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            cursor: 'pointer',
            outline: categoryFilter === 'All' ? '1px solid rgba(139, 92, 246, 0.5)' : 'none'
          }}
        >
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Total Applications</div>
            <div style={{ fontSize: 36, fontWeight: 800, marginBottom: 4, color: 'white' }}>{counts.All}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>All candidate submissions</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(99, 102, 241, 0.2))', padding: 14, borderRadius: 14, color: '#A78BFA' }}>
            <Award size={26} strokeWidth={2.5} />
          </div>
        </motion.div>

        <motion.div
          onClick={() => handleCategorySelect('Jobs')}
          whileHover={{ scale: 1.02, y: -5 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="clay-card clay-card-interactive"
          style={{
            padding: 24,
            borderTop: '4px solid #3B82F6',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            cursor: 'pointer',
            outline: categoryFilter === 'Jobs' ? '1px solid rgba(59, 130, 246, 0.5)' : 'none'
          }}
        >
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Jobs</div>
            <div style={{ fontSize: 36, fontWeight: 800, marginBottom: 4, color: 'white' }}>{counts.Jobs}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Full-time &amp; core roles</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(37, 99, 235, 0.2))', padding: 14, borderRadius: 14, color: '#60A5FA' }}>
            <Briefcase size={26} strokeWidth={2.5} />
          </div>
        </motion.div>

        <motion.div
          onClick={() => handleCategorySelect('Contract')}
          whileHover={{ scale: 1.02, y: -5 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="clay-card clay-card-interactive"
          style={{
            padding: 24,
            borderTop: '4px solid #F59E0B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            cursor: 'pointer',
            outline: categoryFilter === 'Contract' ? '1px solid rgba(245, 158, 11, 0.5)' : 'none'
          }}
        >
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Contract</div>
            <div style={{ fontSize: 36, fontWeight: 800, marginBottom: 4, color: 'white' }}>{counts.Contract}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Contract &amp; freelance</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(217, 119, 6, 0.2))', padding: 14, borderRadius: 14, color: '#FBBF24' }}>
            <Clock size={26} strokeWidth={2.5} />
          </div>
        </motion.div>

        <motion.div
          onClick={() => handleCategorySelect('Internship')}
          whileHover={{ scale: 1.02, y: -5 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="clay-card clay-card-interactive"
          style={{
            padding: 24,
            borderTop: '4px solid #10B981',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            cursor: 'pointer',
            outline: categoryFilter === 'Internship' ? '1px solid rgba(16, 185, 129, 0.5)' : 'none'
          }}
        >
          <div>
            <div style={{ color: '#94A3B8', fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Internship</div>
            <div style={{ fontSize: 36, fontWeight: 800, marginBottom: 4, color: 'white' }}>{counts.Internship}</div>
            <div style={{ color: '#64748B', fontSize: 13 }}>Internship &amp; trainees</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2))', padding: 14, borderRadius: 14, color: '#34D399' }}>
            <GraduationCap size={26} strokeWidth={2.5} />
          </div>
        </motion.div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
        <div style={{ flex: '1 1 300px', maxWidth: 420, marginRight: 'auto', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, display: 'flex', alignItems: 'center', padding: '0 14px', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)' }}>
          <Search size={16} color="#64748B" />
          <input
            type="text"
            placeholder="Search candidate name, role, email, skills..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            style={{ background: 'transparent', border: 'none', color: '#E2E8F0', padding: '10px 12px', outline: 'none', width: '100%', fontSize: 14, letterSpacing: '0.3px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['All', 'Jobs', 'Contract', 'Internship'].map(cat => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => handleCategorySelect(cat)}
                style={{
                  background: active ? 'rgba(16, 185, 129, 0.15)' : '#0F172A',
                  border: active ? '1px solid #10B981' : '1px solid #1E293B',
                  borderRadius: 8,
                  padding: '9px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: active ? '#34D399' : '#CBD5E1',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                <Filter size={13} /> {cat} ({counts[cat]})
              </button>
            );
          })}
        </div>

        {(activeFilterCount > 0 || searchQuery || categoryFilter !== 'All') && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={clearAllFilters}
            style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 6, color: '#F87171', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
          >
            <X size={14} /> Clear Filters
          </motion.button>
        )}

        <motion.button
          whileHover={{ scale: 1.05, borderColor: '#3B82F6', color: '#60A5FA' }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            clearAllFilters();
            fetchApplications();
          }}
          style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, color: '#CBD5E1', cursor: 'pointer', transition: 'all 0.3s', fontSize: 13 }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05, borderColor: '#8B5CF6', color: '#A78BFA' }}
          whileTap={{ scale: 0.95 }}
          onClick={resetColWidths}
          title="Reset column sizes to default"
          style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8, color: '#CBD5E1', cursor: 'pointer', transition: 'all 0.3s', fontSize: 13 }}
        >
          Reset Columns
        </motion.button>
      </div>

      {/* Multi-Select Action Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              padding: '12px 20px',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#34D399' }}>
                {selectedIds.length} application{selectedIds.length > 1 ? 's' : ''} selected
              </span>
              {!allFilteredSelected && filteredIds.length > 0 && (
                <button
                  onClick={toggleSelectAllFiltered}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#E2E8F0',
                    borderRadius: 8,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Select All ({filteredIds.length})
                </button>
              )}
              <button
                onClick={clearSelection}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#CBD5E1',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Clear Selection
              </button>
            </div>
            {canEdit && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setBulkDeleteOpen(true)}
                style={{
                  background: 'rgba(239, 68, 68, 0.18)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: '#F87171',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Trash2 size={15} /> Delete Selected ({selectedIds.length})
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="clay-card admin-table-container"
        style={{ overflow: 'visible', display: 'flex', flexDirection: 'column', minHeight: '520px' }}
      >
        <div style={{ overflowX: 'auto', flex: 1 }}>
          <table style={{ width: totalTableWidth, minWidth: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <colgroup>
              {COLUMNS.map(col => (
                <col key={col.key} style={{ width: colWidths[col.key] }} />
              ))}
            </colgroup>
            <thead>
              <tr style={{ background: 'linear-gradient(90deg, rgba(30,41,59,1) 0%, rgba(15,23,42,1) 100%)', borderBottom: '1px solid #1E293B', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 11, userSelect: resizingCol ? 'none' : 'auto' }}>
                {COLUMNS.map((col) => {
                  if (col.key === 'select') {
                    return (
                      <th
                        key={col.key}
                        style={{
                          padding: '16px 14px',
                          textAlign: 'center',
                          verticalAlign: 'middle'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          title={allFilteredSelected ? 'Deselect all' : 'Select all filtered applications'}
                          style={{ accentColor: '#10B981', cursor: 'pointer', width: 15, height: 15 }}
                        />
                      </th>
                    );
                  }
                  const selectedValues = columnFilters[col.key] || [];
                  const isFilterActive = selectedValues.length > 0;
                  const isDropdownOpen = activeFilterColumn === col.key;
                  const uniqueValues = col.filterable && isDropdownOpen ? getUniqueColumnValues(col.key) : [];
                  const filteredDropdownValues = uniqueValues.filter(v =>
                    String(v).toLowerCase().includes(dropdownSearch.toLowerCase())
                  );

                  return (
                    <th
                      key={col.key}
                      style={{
                        padding: '16px 20px',
                        fontWeight: 700,
                        position: 'relative',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <div
                        onClick={(e) => {
                          if (!col.filterable) return;
                          e.stopPropagation();
                          setDropdownSearch('');
                          setActiveFilterColumn(isDropdownOpen ? null : col.key);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: col.filterable ? 'pointer' : 'default',
                          color: isFilterActive ? '#10B981' : 'inherit',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{col.label}</span>
                        {col.filterable && (
                          <ListFilter
                            size={12}
                            color={isFilterActive ? '#10B981' : '#64748B'}
                            style={{ flexShrink: 0 }}
                          />
                        )}
                      </div>

                      {/* Column Filter Dropdown */}
                      <AnimatePresence>
                        {col.filterable && isDropdownOpen && (
                          <motion.div
                            ref={filterDropdownRef}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              position: 'absolute',
                              top: '100%',
                              left: 8,
                              background: '#1E293B',
                              border: '1px solid #334155',
                              borderRadius: 10,
                              padding: 12,
                              zIndex: 200,
                              minWidth: 220,
                              maxWidth: 280,
                              boxShadow: '0 15px 35px rgba(0,0,0,0.6)',
                              textTransform: 'none',
                              letterSpacing: 0
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700 }}>
                                Filter {col.label}
                              </span>
                              <div style={{ display: 'flex', gap: 10 }}>
                                <button
                                  onClick={() => {
                                    setColumnFilters(prev => ({ ...prev, [col.key]: uniqueValues }));
                                    setCurrentPage(1);
                                  }}
                                  style={{ background: 'none', border: 'none', color: '#10B981', fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                                >
                                  Select All
                                </button>
                                {isFilterActive && (
                                  <button
                                    onClick={() => clearColumnFilter(col.key)}
                                    style={{ background: 'none', border: 'none', color: '#F87171', fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                            </div>

                            <input
                              type="text"
                              value={dropdownSearch}
                              onChange={(e) => setDropdownSearch(e.target.value)}
                              placeholder={`Search ${col.label}...`}
                              style={{
                                width: '100%',
                                padding: '6px 10px',
                                borderRadius: 6,
                                background: '#0F172A',
                                border: '1px solid #334155',
                                color: 'white',
                                fontSize: 12,
                                outline: 'none',
                                marginBottom: 8
                              }}
                            />

                            <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                              {filteredDropdownValues.length === 0 ? (
                                <div style={{ fontSize: 12, color: '#64748B', padding: '6px 0' }}>No matching values</div>
                              ) : (
                                filteredDropdownValues.map(val => (
                                  <label
                                    key={val}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      padding: '6px 2px',
                                      cursor: 'pointer',
                                      fontSize: 12,
                                      color: 'white',
                                      fontWeight: 500
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={selectedValues.includes(val)}
                                      onChange={() => handleColumnFilterToggle(col.key, val)}
                                      style={{ accentColor: '#10B981', cursor: 'pointer', width: 14, height: 14, flexShrink: 0 }}
                                    />
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={String(val)}>
                                      {val}
                                    </span>
                                  </label>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Column Resize Handle */}
                      <div
                        onMouseDown={(e) => startResize(col.key, e)}
                        title="Drag to resize column"
                        style={{
                          position: 'absolute',
                          top: 0,
                          right: 0,
                          width: 8,
                          height: '100%',
                          cursor: 'col-resize',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 2
                        }}
                      >
                        <div
                          style={{
                            width: 2,
                            height: '55%',
                            borderRadius: 2,
                            background: resizingCol === col.key ? '#10B981' : 'rgba(148, 163, 184, 0.25)',
                            transition: 'background 0.15s'
                          }}
                        />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={COLUMNS.length} style={{ padding: '60px', textAlign: 'center', color: '#94A3B8' }}>
                    Loading candidate applications...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={COLUMNS.length} style={{ padding: '60px', textAlign: 'center', color: '#F87171' }}>
                    {error}
                  </td>
                </tr>
              ) : paginatedApplications.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
                    No applications found matching your criteria.
                  </td>
                </tr>
              ) : (
                paginatedApplications.map((app, index) => {
                  const meta = CATEGORY_META[app.category] || CATEGORY_META.Jobs;
                  const isSelected = selectedIds.includes(app.id);
                  return (
                    <motion.tr
                      key={app.id}
                      initial={{ background: index % 2 === 0 ? 'rgba(6, 78, 59, 0.2)' : 'rgba(15, 23, 42, 0.4)' }}
                      animate={{ background: isSelected ? 'rgba(16, 185, 129, 0.14)' : index % 2 === 0 ? 'rgba(6, 78, 59, 0.2)' : 'rgba(15, 23, 42, 0.4)' }}
                      whileHover={{ background: 'rgba(16, 185, 129, 0.15)', boxShadow: 'inset 4px 0 0 #10B981' }}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'all 0.25s ease' }}
                    >
                      <td style={{ padding: '16px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(app.id)}
                          style={{ accentColor: '#10B981', cursor: 'pointer', width: 15, height: 15 }}
                        />
                      </td>
                      <td style={{ padding: '16px 20px', color: '#6366F1', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>#{app.id}</td>
                      <td style={{ padding: '16px 20px', fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.name || ''}>{app.name || 'Unnamed'}</td>
                      <td style={{ padding: '16px 20px', color: '#CBD5E1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.jobTitle || ''}>{app.jobTitle || 'General Application'}</td>
                      <td style={{ padding: '16px 20px', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            background: meta.bg,
                            color: meta.color,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.dob || ''}>{app.dob || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.gender || ''}>{app.gender || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.email || ''}>{app.email || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.phone || ''}>{app.phone || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#CBD5E1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.qualification || ''}>{app.qualification || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.experience || ''}>{app.experience || '—'}</td>
                      <td style={{ padding: '16px 20px', color: '#CBD5E1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.skills || ''}>{app.skills || '—'}</td>
                      <td style={{ padding: '16px 20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {app.linkedin ? (
                          <a
                            href={app.linkedin.startsWith('http') ? app.linkedin : `https://${app.linkedin}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#60A5FA', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                            title={app.linkedin}
                          >
                            <ExternalLink size={12} /> Link
                          </a>
                        ) : (
                          <span style={{ color: '#64748B' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '16px 20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {app.portfolio ? (
                          <a
                            href={app.portfolio.startsWith('http') ? app.portfolio : `https://${app.portfolio}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#C4B5FD', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                            title={app.portfolio}
                          >
                            <ExternalLink size={12} /> Link
                          </a>
                        ) : (
                          <span style={{ color: '#64748B' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '16px 20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {app.resumeFileName ? (
                          <button
                            onClick={() => handleDownloadResume(app)}
                            disabled={downloadingId === app.id}
                            title={`Download ${app.resumeFileName}`}
                            style={{
                              background: 'rgba(16, 185, 129, 0.12)',
                              border: '1px solid rgba(16, 185, 129, 0.3)',
                              color: '#34D399',
                              borderRadius: 6,
                              padding: '4px 10px',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              maxWidth: '100%',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            <Download size={12} style={{ flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{app.resumeFileName}</span>
                          </button>
                        ) : (
                          <span style={{ color: '#64748B' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '16px 20px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {formatTimestamp(app.submittedAt) || '—'}
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', gap: 14, color: '#64748B', alignItems: 'center' }}>
                          <motion.div
                            whileHover={{ color: '#3B82F6', scale: 1.15 }}
                            onClick={() => { setDetailTab('profile'); setSelectedApp(app); }}
                            title="View Application"
                          >
                            <Eye size={16} style={{ cursor: 'pointer' }} />
                          </motion.div>
                          {app.resumeFileName && (
                            <motion.div
                              whileHover={{ color: '#10B981', scale: 1.15 }}
                              onClick={() => handleDownloadResume(app)}
                              title={`Download ${app.resumeFileName}`}
                            >
                              <Download size={16} style={{ cursor: downloadingId === app.id ? 'wait' : 'pointer' }} />
                            </motion.div>
                          )}
                          {canEdit && (
                            <motion.div
                              whileHover={{ color: '#EF4444', scale: 1.15 }}
                              onClick={() => setDeleteTarget(app)}
                              title="Delete Application"
                            >
                              <Trash2 size={16} style={{ cursor: 'pointer' }} />
                            </motion.div>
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

        {/* Pagination Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #1E293B', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: '#94A3B8' }}>
          <div>
            Showing {filteredApplications.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredApplications.length)} of {filteredApplications.length} applications
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              style={{ background: '#0F172A', border: '1px solid #1E293B', color: currentPage === 1 ? '#475569' : '#CBD5E1', padding: '6px 10px', borderRadius: 6, cursor: currentPage === 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ padding: '0 8px', fontWeight: 600 }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              style={{ background: '#0F172A', border: '1px solid #1E293B', color: currentPage >= totalPages ? '#475569' : '#CBD5E1', padding: '6px 10px', borderRadius: 6, cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </motion.div>
        </>
      ) : (
        <DocumentationPanel
          applications={enrichedApplications}
          canEdit={canEdit}
          triggerToast={triggerToast}
          externalAssignTarget={assignTargetApp}
          onClearExternalAssign={() => setAssignTargetApp(null)}
        />
      )}

      {/* Candidate Details Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div
            onClick={() => setSelectedApp(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 998,
              background: 'rgba(2, 6, 23, 0.8)',
              backdropFilter: 'blur(14px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="clay-card"
              style={{
                width: '100%',
                maxWidth: 680,
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: '32px 36px',
                position: 'relative',
                borderTop: `4px solid ${(CATEGORY_META[selectedApp.category] || CATEGORY_META.Jobs).color}`
              }}
            >
              <button
                onClick={() => setSelectedApp(null)}
                style={{
                  position: 'absolute',
                  top: 20,
                  right: 20,
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: 'none',
                  background: 'rgba(255,255,255,0.06)',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: 22,
                    fontWeight: 900
                  }}
                >
                  {(selectedApp.name || 'C').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 style={{ fontSize: 22, fontWeight: 900, color: 'white', margin: 0 }}>
                    {selectedApp.name || 'Unnamed Candidate'}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#CBD5E1' }}>
                      {selectedApp.jobTitle || 'General Application'}
                    </span>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: (CATEGORY_META[selectedApp.category] || CATEGORY_META.Jobs).color,
                        background: (CATEGORY_META[selectedApp.category] || CATEGORY_META.Jobs).bg
                      }}
                    >
                      {selectedApp.category}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 12 }}>
                {[
                  { id: 'profile', label: 'Profile Details' },
                  { id: 'documents', label: 'Documents' },
                ].map(dt => (
                  <button
                    key={dt.id}
                    onClick={() => setDetailTab(dt.id)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 8,
                      border: detailTab === dt.id ? '1px solid #10B981' : '1px solid #334155',
                      background: detailTab === dt.id ? 'rgba(16, 185, 129, 0.16)' : '#0F172A',
                      color: detailTab === dt.id ? '#34D399' : '#CBD5E1',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {dt.label}
                  </button>
                ))}
              </div>

              {detailTab === 'documents' ? (
                <CandidateDocumentsSection
                  application={selectedApp}
                  canEdit={canEdit}
                  triggerToast={triggerToast}
                  onAssignClick={(app) => {
                    setSelectedApp(null);
                    setActiveSubTab('documentation');
                    setAssignTargetApp(app);
                  }}
                />
              ) : (
                <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
                {[
                  { icon: Mail, label: 'Email', value: selectedApp.email },
                  { icon: Phone, label: 'Phone', value: selectedApp.phone },
                  { icon: Calendar, label: 'Date of Birth', value: selectedApp.dob },
                  { icon: User, label: 'Gender', value: selectedApp.gender },
                  { icon: GraduationCap, label: 'Qualification', value: selectedApp.qualification },
                  { icon: Briefcase, label: 'Experience', value: selectedApp.experience },
                  { icon: Clock, label: 'Submitted At', value: formatTimestamp(selectedApp.submittedAt) },
                  { icon: FileText, label: 'Resume File', value: selectedApp.resumeFileName },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.06)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 900, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>
                      <item.icon size={12} /> {item.label}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#E2E8F0', wordBreak: 'break-word' }}>
                      {item.value || '—'}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>
                  Key Skills
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(selectedApp.skills || '').split(',').map(s => s.trim()).filter(Boolean).length > 0 ? (
                    selectedApp.skills.split(',').map(s => s.trim()).filter(Boolean).map((sk, i) => (
                      <span
                        key={i}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          color: '#34D399',
                          fontSize: 12,
                          fontWeight: 700
                        }}
                      >
                        {sk}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 13, color: '#64748B' }}>No skills listed</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                {selectedApp.linkedin && (
                  <a
                    href={selectedApp.linkedin.startsWith('http') ? selectedApp.linkedin : `https://${selectedApp.linkedin}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '10px 16px',
                      borderRadius: 10,
                      background: 'rgba(59, 130, 246, 0.15)',
                      color: '#60A5FA',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <ExternalLink size={14} /> LinkedIn Profile
                  </a>
                )}
                {selectedApp.portfolio && (
                  <a
                    href={selectedApp.portfolio.startsWith('http') ? selectedApp.portfolio : `https://${selectedApp.portfolio}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '10px 16px',
                      borderRadius: 10,
                      background: 'rgba(139, 92, 246, 0.15)',
                      color: '#C4B5FD',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <ExternalLink size={14} /> Portfolio / GitHub
                  </a>
                )}
                {selectedApp.resumeFileName && (
                  <button
                    onClick={() => handleDownloadResume(selectedApp)}
                    disabled={downloadingId === selectedApp.id}
                    style={{
                      padding: '10px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(135deg, #10B981, #059669)',
                      color: 'white',
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      marginLeft: 'auto'
                    }}
                  >
                    <Download size={15} /> {downloadingId === selectedApp.id ? 'Downloading...' : 'Download Resume'}
                  </button>
                )}
              </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Application"
        itemName={deleteTarget ? `${deleteTarget.name || 'Candidate'} (${deleteTarget.jobTitle || 'Role'})` : ''}
        message="This will permanently remove this candidate application and its attached resume from the database."
        loading={deleting}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected Applications"
        itemName={`${selectedIds.length} selected application(s)`}
        message="This will permanently remove all selected candidate applications and their attached resumes from the database."
        loading={deleting}
      />

    </div>
  );
}