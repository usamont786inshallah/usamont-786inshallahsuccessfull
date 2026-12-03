import React, { useState, useMemo } from 'react';
import type { Job, Industry, JobStatus, UserRole } from '@/types';
import { US_STATES } from '@/lib/constants';
import {
  Briefcase, Plus, Search, Edit3, Copy, CheckCircle2, AlertCircle,
  ExternalLink, LogOut, X, MapPin, Clock, Archive
} from 'lucide-react';

interface JobPosterPortalProps {
  initialJobs: Job[];
  currentUser: {
    email: string;
    fullName: string;
    role: UserRole;
  };
}

interface EditableJobForm {
  id?: string;
  title: string;
  slug: string;
  industry: Industry;
  category: string;
  city: string;
  state: string;
  zip_code: string;
  location_display: string;
  employment_type: string;
  contract_duration: string;
  schedule: string;
  salary_range_display: string;
  credentials_summary: string;
  description: string;
  responsibilitiesText: string;
  requirementsText: string;
  certificationsText: string;
  status: JobStatus;
  is_featured: boolean;
  application_deadline: string;
}

const EMPTY_JOB_FORM: EditableJobForm = {
  title: '',
  slug: '',
  industry: 'education',
  category: 'special_education',
  city: '',
  state: 'TX',
  zip_code: '',
  location_display: '',
  employment_type: 'W-2 / 1099 Contract',
  contract_duration: 'Full Academic Year',
  schedule: 'Monday – Friday, 37.5 hrs/wk',
  salary_range_display: '',
  credentials_summary: '',
  description: '',
  responsibilitiesText: '',
  requirementsText: '',
  certificationsText: '',
  status: 'draft',
  is_featured: false,
  application_deadline: ''
};

const CATEGORY_OPTIONS: { value: string; label: string; industry: Industry }[] = [
  { value: 'special_education', label: 'Special Education', industry: 'education' },
  { value: 'therapy', label: 'School Therapy (SLP / OT / PT)', industry: 'education' },
  { value: 'behavioral', label: 'Behavioral Support (BCBA / RBT)', industry: 'education' },
  { value: 'school_psychology', label: 'School Psychology', industry: 'education' },
  { value: 'classroom_support', label: 'Classroom Support / Paraprofessional', industry: 'education' },
  { value: 'nursing', label: 'Nursing (RN / LPN / NP / CNA)', industry: 'healthcare' },
  { value: 'allied_health', label: 'Allied Health (PT / OT / SLP / Imaging / Lab)', industry: 'healthcare' },
  { value: 'warehouse', label: 'Warehouse & Forklift Operations', industry: 'light_industrial' },
  { value: 'manufacturing', label: 'Manufacturing & Assembly', industry: 'light_industrial' },
  { value: 'production', label: 'Production & Packaging', industry: 'light_industrial' },
  { value: 'logistics', label: 'Logistics & Distribution', industry: 'light_industrial' }
];

function slugifyJob(title: string, city?: string, state?: string): string {
  return [title, city, state]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export default function JobPosterPortal({ initialJobs, currentUser }: JobPosterPortalProps) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [searchTerm, setSearchTerm] = useState('');
  const [industryFilter, setIndustryFilter] = useState<'all' | Industry>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | JobStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingForm, setEditingForm] = useState<EditableJobForm>(EMPTY_JOB_FORM);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 5000);
  };

  const stats = useMemo(() => {
    const published = jobs.filter((j) => (j.status ? j.status === 'published' : j.is_active)).length;
    const drafts = jobs.filter((j) => j.status === 'draft').length;
    const closed = jobs.filter((j) => j.status === 'closed' || (!j.status && !j.is_active)).length;
    return { total: jobs.length, published, drafts, closed };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const effectiveStatus: JobStatus = job.status || (job.is_active ? 'published' : 'closed');
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
      const effectiveIndustry = job.industry || 'education';
      if (industryFilter !== 'all' && effectiveIndustry !== industryFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hit =
          job.title.toLowerCase().includes(q) ||
          (job.location_display || '').toLowerCase().includes(q) ||
          (job.city || '').toLowerCase().includes(q) ||
          (job.state || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [jobs, searchTerm, industryFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingForm(EMPTY_JOB_FORM);
    setModalOpen(true);
  };

  const openEditModal = (job: Job) => {
    const effectiveStatus: JobStatus = job.status || (job.is_active ? 'published' : 'closed');
    setEditingForm({
      id: job.id,
      title: job.title,
      slug: job.slug,
      industry: job.industry || 'education',
      category: job.category || 'special_education',
      city: job.city || '',
      state: job.state || 'TX',
      zip_code: job.zip_code || '',
      location_display: job.location_display || '',
      employment_type: job.employment_type || 'W-2 / 1099 Contract',
      contract_duration: job.contract_duration || 'Contract Assignment',
      schedule: job.schedule || job.shift_hours || '',
      salary_range_display: job.salary_range_display || '',
      credentials_summary: job.credentials_summary || '',
      description: job.description || '',
      responsibilitiesText: (job.responsibilities || []).join('\n'),
      requirementsText: (job.requirements || []).join('\n'),
      certificationsText: (job.certifications_required || []).join('\n'),
      status: effectiveStatus,
      is_featured: Boolean(job.is_featured),
      application_deadline: job.application_deadline ? job.application_deadline.slice(0, 10) : ''
    });
    setModalOpen(true);
  };

  const refreshJobs = async () => {
    const res = await fetch('/api/job-portal/jobs');
    if (res.ok) {
      const json = await res.json();
      if (json.data?.jobs) setJobs(json.data.jobs);
    }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const resolvedLocation =
      editingForm.location_display.trim() ||
      [editingForm.city, editingForm.state, editingForm.zip_code].filter(Boolean).join(', ');

    const payload = {
      id: editingForm.id,
      title: editingForm.title,
      slug: editingForm.slug.trim() || slugifyJob(editingForm.title, editingForm.city, editingForm.state),
      industry: editingForm.industry,
      category: editingForm.category,
      city: editingForm.city,
      state: editingForm.state,
      zip_code: editingForm.zip_code,
      location_display: resolvedLocation,
      employment_type: editingForm.employment_type,
      contract_duration: editingForm.contract_duration,
      schedule: editingForm.schedule,
      shift_hours: editingForm.schedule,
      salary_range_display: editingForm.salary_range_display,
      credentials_summary: editingForm.credentials_summary,
      description: editingForm.description,
      responsibilities: editingForm.responsibilitiesText,
      requirements: editingForm.requirementsText,
      certifications_required: editingForm.certificationsText || editingForm.credentials_summary,
      status: editingForm.status,
      is_active: editingForm.status === 'published',
      is_featured: editingForm.is_featured,
      application_deadline: editingForm.application_deadline || null
    };

    try {
      const res = await fetch('/api/job-portal/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_job', payload: { job: payload } })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setModalOpen(false);
        await refreshJobs();
        notify('success', json.message || 'Job saved.');
      } else {
        notify('error', json?.error || 'Could not save job posting.');
      }
    } catch {
      notify('error', 'Network error while saving job.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (jobId: string, status: JobStatus) => {
    try {
      const res = await fetch('/api/job-portal/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_job_status', payload: { job_id: jobId, status } })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await refreshJobs();
        notify('success', json.message || `Status updated to ${status}.`);
      } else {
        notify('error', json?.error || 'Failed to update job status.');
      }
    } catch {
      notify('error', 'Network error updating status.');
    }
  };

  const handleDuplicate = async (jobId: string) => {
    try {
      const res = await fetch('/api/job-portal/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'duplicate_job', payload: { job_id: jobId } })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await refreshJobs();
        notify('success', 'Job duplicated as draft.');
      } else {
        notify('error', json?.error || 'Failed to duplicate job.');
      }
    } catch {
      notify('error', 'Network error duplicating job.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/job-portal/login/';
  };

  return (
    <div className="min-h-screen bg-[#FBFAF8] text-[#0F172A]">
      {/* Top Bar */}
      <header className="bg-[#012150] text-white border-b border-[#001637] sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/images/logo-white.png" alt="USAMont" className="h-8 w-auto object-contain" />
            <div className="hidden sm:block h-5 w-px bg-white/20" />
            <div>
              <div className="text-sm font-bold tracking-tight">Job Publishing Portal</div>
              <div className="text-[11px] text-[#D0DBEC]">Public Career Openings Manager</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/jobs/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10 transition-colors"
            >
              <span>Public Job Board</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            {currentUser.role === 'super_admin' && (
              <a
                href="/admin/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <span>Open CRM</span>
              </a>
            )}

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/15 text-xs">
              <span className="text-white/90 font-medium">{currentUser.fullName}</span>
              <span className="px-2 py-0.5 rounded bg-white/15 text-[11px] text-[#D0DBEC]">
                {currentUser.role.replace(/_/g, ' ')}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#BC0605] hover:bg-[#9C0504] text-white text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 space-y-6 text-left">
        {/* Inline Notification Banner */}
        {statusBanner && (
          <div
            role={statusBanner.type === 'error' ? 'alert' : 'status'}
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
              statusBanner.type === 'error'
                ? 'bg-[#FDF2F2] border-[#F8CECE] text-[#BC0605]'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button type="button" onClick={() => setStatusBanner(null)} aria-label="Dismiss notification">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs font-medium text-[#475569]">Total Postings</span>
            <div className="text-2xl font-bold text-[#012150] mt-1 tabular-nums">{stats.total}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs font-medium text-[#475569]">Published Live</span>
            <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{stats.published}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs font-medium text-[#475569]">Drafts</span>
            <div className="text-2xl font-bold text-[#012150] mt-1 tabular-nums">{stats.drafts}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs font-medium text-[#475569]">Closed</span>
            <div className="text-2xl font-bold text-slate-500 mt-1 tabular-nums">{stats.closed}</div>
          </div>
        </div>

        {/* Filter & Action Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search jobs by title, city, or state"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#FBFAF8] text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
              />
            </div>

            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value as any)}
              aria-label="Filter by industry"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#FBFAF8] text-xs font-medium text-[#012150]"
            >
              <option value="all">All Industries</option>
              <option value="education">Education Staffing</option>
              <option value="healthcare">Healthcare Staffing</option>
              <option value="light_industrial">Light Industrial</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter by status"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#FBFAF8] text-xs font-medium text-[#012150]"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#BC0605] hover:bg-[#9C0504] text-white text-xs font-bold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Job Posting</span>
          </button>
        </div>

        {/* Jobs Ledger */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FBFAF8] text-[#475569] font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Role & Vertical</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Pay & Arrangement</th>
                  <th className="py-3.5 px-4">Shift / Schedule</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredJobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No job postings match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredJobs.map((job) => {
                    const effectiveStatus: JobStatus = job.status || (job.is_active ? 'published' : 'closed');
                    return (
                      <tr key={job.id} className="hover:bg-[#FBFAF8] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#012150]">{job.title}</div>
                          <div className="text-[11px] text-[#475569] mt-0.5 capitalize">
                            {(job.industry || 'education').replace(/_/g, ' ')} • {job.category.replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569]">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{job.location_display}</span>
                          </div>
                          {job.zip_code && <div className="text-[11px] text-slate-400 pl-4">Zip {job.zip_code}</div>}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#012150] tabular-nums">
                            {job.salary_range_display || 'Rate per qualification'}
                          </div>
                          <div className="text-[11px] text-[#475569]">{job.employment_type}</div>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569]">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{job.shift_hours || job.schedule}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              effectiveStatus === 'published'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : effectiveStatus === 'draft'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {effectiveStatus === 'published' ? 'Published' : effectiveStatus === 'draft' ? 'Draft' : 'Closed'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(job)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#012150] text-[#012150] font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Edit Job"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            {effectiveStatus !== 'published' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(job.id, 'published')}
                                className="px-2.5 py-1.5 rounded-lg bg-[#012150] hover:bg-[#001637] text-white font-semibold transition-colors"
                              >
                                Publish
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(job.id, 'draft')}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[#475569] font-semibold transition-colors"
                              >
                                Unpublish
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDuplicate(job.id)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#012150] text-[#475569] transition-colors"
                              title="Duplicate as Draft"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            {effectiveStatus !== 'closed' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(job.id, 'closed')}
                                className="p-1.5 rounded-lg border border-[#F8CECE] bg-[#FDF2F2] hover:bg-[#BC0605] hover:text-white text-[#BC0605] transition-colors"
                                title="Close Job"
                              >
                                <Archive className="w-3.5 h-3.5" />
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
      </main>

      {/* Authoring / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto border border-slate-200 space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-[11px] font-semibold text-[#BC0605] block">Public Careers Listing</span>
                <h2 className="text-lg font-bold text-[#012150]">
                  {editingForm.id ? 'Edit Job Posting' : 'Create New Job Posting'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={editingForm.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingForm((prev) => ({
                        ...prev,
                        title: val,
                        slug: prev.id ? prev.slug : slugifyJob(val, prev.city, prev.state)
                      }));
                    }}
                    placeholder="e.g. Special Education Teacher (Resource / Inclusion)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">URL Slug</label>
                  <input
                    type="text"
                    value={editingForm.slug}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, slug: e.target.value }))}
                    placeholder="auto-generated-from-title"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-[#475569] focus:outline-none focus:ring-2 focus:ring-[#012150]/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Publishing Status</label>
                  <select
                    value={editingForm.status}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, status: e.target.value as JobStatus }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  >
                    <option value="draft">Draft (Internal Only)</option>
                    <option value="published">Published (Live on /jobs/)</option>
                    <option value="closed">Closed (Archived)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Industry *</label>
                  <select
                    value={editingForm.industry}
                    onChange={(e) => {
                      const nextInd = e.target.value as Industry;
                      const firstCat = CATEGORY_OPTIONS.find((c) => c.industry === nextInd)?.value || 'special_education';
                      setEditingForm((prev) => ({ ...prev, industry: nextInd, category: firstCat }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  >
                    <option value="education">Education Staffing</option>
                    <option value="healthcare">Healthcare Staffing</option>
                    <option value="light_industrial">Light Industrial Staffing</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Role Category *</label>
                  <select
                    value={editingForm.category}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">City *</label>
                  <input
                    type="text"
                    required
                    value={editingForm.city}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g. Houston"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">State *</label>
                    <select
                      value={editingForm.state}
                      onChange={(e) => setEditingForm((prev) => ({ ...prev, state: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                    >
                      {US_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">Zip Code</label>
                    <input
                      type="text"
                      value={editingForm.zip_code}
                      onChange={(e) => setEditingForm((prev) => ({ ...prev, zip_code: e.target.value }))}
                      placeholder="77450"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Employment / Tax Type</label>
                  <select
                    value={editingForm.employment_type}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, employment_type: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  >
                    <option value="W-2 / 1099 Contract">W-2 or 1099 Contract</option>
                    <option value="W-2 Direct Contract">W-2 Direct Contract</option>
                    <option value="1099 Independent Contractor">1099 Independent Contractor</option>
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Temp-to-Hire">Temp-to-Hire</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Pay Rate / Hourly Range</label>
                  <input
                    type="text"
                    value={editingForm.salary_range_display}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, salary_range_display: e.target.value }))}
                    placeholder="e.g. $48 – $58 / hour (W-2 or 1099)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Shift / Weekly Hours</label>
                  <input
                    type="text"
                    value={editingForm.schedule}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, schedule: e.target.value }))}
                    placeholder="e.g. Monday – Friday, 37.5 hrs/wk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Contract Duration</label>
                  <input
                    type="text"
                    value={editingForm.contract_duration}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, contract_duration: e.target.value }))}
                    placeholder="e.g. Academic Year 2026–2027 or 13-Week Block"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">
                    Required Licenses / Credentials (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editingForm.certificationsText}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, certificationsText: e.target.value }))}
                    placeholder="e.g. Active State Special Education License or Reciprocity&#10;AHA BLS Certification"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Role Overview & Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={editingForm.description}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe assignment scope, setting, and caseload or shift details..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">
                    Key Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={editingForm.responsibilitiesText}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, responsibilitiesText: e.target.value }))}
                    placeholder="One responsibility per line"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">
                    Qualifications (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={editingForm.requirementsText}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, requirementsText: e.target.value }))}
                    placeholder="One qualification per line"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#012150] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingForm.is_featured}
                      onChange={(e) => setEditingForm((prev) => ({ ...prev, is_featured: e.target.checked }))}
                      className="w-4 h-4 rounded border-slate-300 text-[#BC0605]"
                    />
                    <span>Feature on Homepage</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#012150] block">Application Deadline</label>
                  <input
                    type="date"
                    value={editingForm.application_deadline}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, application_deadline: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-[#0F172A]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#475569] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#BC0605] hover:bg-[#9C0504] text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save Job Posting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
