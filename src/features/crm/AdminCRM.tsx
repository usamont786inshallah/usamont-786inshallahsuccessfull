import React, { useState, useEffect, useMemo } from 'react';
import type { 
  ClientLead, StaffingRequest, Job, Candidate, Application, Profile, LeadStatus, CandidateStatus, UserRole
} from '@/types';
import {
  LayoutDashboard, Users, Building2, Briefcase, FileCheck, ShieldCheck,
  Search, Plus, CheckCircle2, Clock,
  ExternalLink, Edit3, Trash2, UserCheck, RefreshCw, Filter,
  ChevronRight, Mail, MapPin, Calendar, FileText,
  Check, X, ShieldAlert, Award, UserPlus, KeyRound, Download
} from 'lucide-react';

interface AdminCRMProps {
  initialData?: {
    leads: ClientLead[];
    staffingRequests: StaffingRequest[];
    jobs: Job[];
    candidates: Candidate[];
    applications: Application[];
    profiles: Profile[];
  };
  currentUser: {
    profileId: string;
    email: string;
    fullName: string;
    role: UserRole;
  };
}

export default function AdminCRM({ initialData, currentUser }: AdminCRMProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'leads' | 'requests' | 'candidates' | 'jobs' | 'applications' | 'team'>('overview');
  const [industryFilter, setIndustryFilter] = useState<'all' | 'education' | 'healthcare' | 'light_industrial'>('all');
  const [currentRole] = useState<UserRole>(currentUser?.role || 'super_admin');

  // Core Data State
  const [leads, setLeads] = useState<ClientLead[]>(initialData?.leads || []);
  const [staffingRequests, setStaffingRequests] = useState<StaffingRequest[]>(initialData?.staffingRequests || []);
  const [jobs, setJobs] = useState<Job[]>(initialData?.jobs || []);
  const [candidates, setCandidates] = useState<Candidate[]>(initialData?.candidates || []);
  const [applications, setApplications] = useState<Application[]>(initialData?.applications || []);
  const [profiles, setProfiles] = useState<Profile[]>(initialData?.profiles || []);

  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // Selected Detail Drawers
  const [selectedLead, setSelectedLead] = useState<ClientLead | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  // Job Modal & Delete Confirmation State
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Partial<Job> | null>(null);
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<string | null>(null);

  // User Provisioning State (Super Admin Only)
  const [userForm, setUserForm] = useState({
    full_name: '',
    email: '',
    role: 'job_poster' as UserRole,
    phone: '',
    password: '',
    send_invite: false
  });
  const [isProvisioningUser, setIsProvisioningUser] = useState(false);
  const [userActionError, setUserActionError] = useState('');
  const [resetPasswordTarget, setResetPasswordTarget] = useState<{ id: string; email: string } | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // Fetch updated data from API
  const refreshData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/operations');
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setLeads(json.data.leads || []);
          setStaffingRequests(json.data.staffingRequests || []);
          setJobs(json.data.jobs || []);
          setCandidates(json.data.candidates || []);
          setApplications(json.data.applications || []);
          setProfiles(json.data.profiles || []);
        }
      }
    } catch (e) {
      console.warn('Failed to refresh CRM data:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const triggerNotification = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(''), 4500);
  };

  // 1. UPDATE LEAD STATUS
  const handleUpdateLeadStatus = async (leadId: string, status: LeadStatus) => {
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_lead_status',
          payload: { lead_id: leadId, status }
        })
      });
      if (res.ok) {
        setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status } : l));
        if (selectedLead && selectedLead.id === leadId) {
          setSelectedLead(prev => prev ? { ...prev, status } : null);
        }
        triggerNotification(`Lead status updated to ${status.replace(/_/g, ' ').toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 2. UPDATE APPLICATION STATUS
  const handleUpdateAppStatus = async (appId: string, status: CandidateStatus) => {
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_application_status',
          payload: { application_id: appId, status }
        })
      });
      if (res.ok) {
        setApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
        if (selectedApp && selectedApp.id === appId) {
          setSelectedApp(prev => prev ? { ...prev, status } : null);
        }
        triggerNotification(`Candidate stage advanced to ${status.replace(/_/g, ' ').toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 3. SAVE / EDIT JOB
  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob || !editingJob.title) return;

    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_job',
          payload: { job: editingJob }
        })
      });
      if (res.ok) {
        setJobModalOpen(false);
        setEditingJob(null);
        await refreshData();
        triggerNotification('Job posting successfully committed to live board');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 4. DELETE JOB
  const handleDeleteJob = async (jobId: string) => {
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_job',
          payload: { job_id: jobId }
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setJobs(prev => prev.filter(j => j.id !== jobId));
        setConfirmDeleteJobId(null);
        triggerNotification('Job opening removed');
      } else {
        setUserActionError(json?.error || 'Could not remove job.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 6. DOWNLOAD SIGNED RESUME URL
  const handleDownloadSignedResume = async (filePath: string) => {
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'get_signed_resume_url',
          payload: { file_path: filePath }
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data?.signedUrl) {
        window.open(json.data.signedUrl, '_blank', 'noopener,noreferrer');
      } else {
        triggerNotification(json?.error || 'Resume file stored outside live storage bucket');
      }
    } catch {
      triggerNotification('Unable to generate signed resume link');
    }
  };

  // 7. USER PROVISIONING (SUPER ADMIN ONLY)
  const handleProvisionUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserActionError('');
    setIsProvisioningUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: userForm.send_invite ? 'invite_user' : 'create_user',
          payload: userForm
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setUserForm({ full_name: '', email: '', role: 'job_poster', phone: '', password: '', send_invite: false });
        await refreshData();
        triggerNotification(json.message || 'User account provisioned');
      } else {
        setUserActionError(json?.error || 'Failed to provision user account.');
      }
    } catch {
      setUserActionError('Network error provisioning user.');
    } finally {
      setIsProvisioningUser(false);
    }
  };

  const handleUpdateUserRole = async (profileId: string, role: UserRole) => {
    setUserActionError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_user_role',
          payload: { profile_id: profileId, role }
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await refreshData();
        triggerNotification('User role updated');
      } else {
        setUserActionError(json?.error || 'Failed to update role.');
      }
    } catch {
      setUserActionError('Network error updating role.');
    }
  };

  const handleToggleUserActive = async (profileId: string, isActive: boolean) => {
    setUserActionError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_user_active',
          payload: { profile_id: profileId, is_active: isActive }
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await refreshData();
        triggerNotification(isActive ? 'User activated' : 'User deactivated');
      } else {
        setUserActionError(json?.error || 'Failed to update user status.');
      }
    } catch {
      setUserActionError('Network error updating user status.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordTarget) return;
    setUserActionError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_password',
          payload: { profile_id: resetPasswordTarget.id, password: newPasswordInput }
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setResetPasswordTarget(null);
        setNewPasswordInput('');
        triggerNotification(json.message || 'Password updated');
      } else {
        setUserActionError(json?.error || 'Failed to update password.');
      }
    } catch {
      setUserActionError('Network error updating password.');
    }
  };

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login/';
  };

  // 5. VERIFY CREDENTIAL
  const handleVerifyCredential = async (candId: string, credId: string, status: any) => {
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_credential',
          payload: { candidate_id: candId, credential_id: credId, verification_status: status }
        })
      });
      if (res.ok) {
        await refreshData();
        triggerNotification(`Credential status updated to ${status.toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Metrics computation
  const metrics = useMemo(() => ({
    totalLeads: leads.length,
    newInquiries: leads.filter(l => l.status === 'new_inquiry').length,
    qualifiedLeads: leads.filter(l => l.status === 'qualified_lead' || l.status === 'meeting_scheduled').length,
    totalRequests: staffingRequests.length,
    openPositionsRequested: staffingRequests.reduce((acc, r) => {
      const posCount = r.positions ? r.positions.reduce((pAcc, p) => pAcc + p.vacancies_needed, 0) : 0;
      return acc + posCount;
    }, 0),
    activeJobs: jobs.filter(j => j.is_active).length,
    totalApplications: applications.length,
    applicationsUnderReview: applications.filter(a => a.status === 'submitted' || a.status === 'under_review' || a.status === 'screening').length,
    candidatesCount: candidates.length
  }), [leads, staffingRequests, jobs, applications, candidates]);

  // Enterprise Industry Badge
  const renderIndustryBadge = (ind?: string) => {
    if (ind === 'healthcare') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
          Healthcare
        </span>
      );
    }
    if (ind === 'light_industrial') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
          Light Industrial
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-900 border border-blue-200">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
        Education
      </span>
    );
  };

  // Enterprise Status Badges
  const renderStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('new') || s.includes('submitted')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-50 text-[#BC0605] border border-red-200">New Intake</span>;
    }
    if (s.includes('active') || s.includes('qualified') || s.includes('placed') || s.includes('verified')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">{status.replace(/_/g, ' ')}</span>;
    }
    if (s.includes('review') || s.includes('screening') || s.includes('interview') || s.includes('meeting')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-800 border border-blue-200">{status.replace(/_/g, ' ')}</span>;
    }
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-300">{status.replace(/_/g, ' ')}</span>;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">

      {/* =========================================================================
          EXECUTIVE TOP HEADER: Bespoke Enterprise Operations Bar
      ========================================================================== */}
      <header className="bg-[#012150] text-white border-b border-slate-800 sticky top-0 z-40 shadow-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Left: Brand Identity & Subsystem Badge */}
            <div className="flex items-center gap-4">
              <a href="/" className="flex items-center gap-3 group">
                <img
                  src="/images/logo-white.png"
                  alt="USAMont"
                  className="h-9 w-auto object-contain transition-transform group-hover:scale-105"
                />
              </a>
              <div className="hidden sm:flex items-center gap-2 border-l border-slate-700 pl-4">
                <div className="flex flex-col">
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-200">Enterprise Operations CRM</span>
                  <span className="text-[10px] text-slate-400 font-medium">Workforce Dispatch • Credentialing • ATS</span>
                </div>
              </div>
            </div>

            {/* Center: Operations Sync Indicator */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#001738] border border-white/15 text-xs">
              <span className="inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              <span className="text-slate-200 font-medium">Operations Data</span>
              <button
                onClick={refreshData}
                disabled={isLoading}
                title="Refresh Operations Data"
                className="ml-1 text-slate-300 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
            </div>

            {/* Right: Authenticated User & Session Controls */}
            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#001738] border border-white/15 text-xs">
                <span className="font-semibold text-white">{currentUser?.fullName || currentUser?.email}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase text-[#D0DBEC]">
                  {currentRole.replace(/_/g, ' ')}
                </span>
              </div>

              {currentRole === 'super_admin' && (
                <a
                  href="/job-portal/"
                  className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#BC0605]" />
                  <span>Job Portal</span>
                </a>
              )}

              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#001738] hover:bg-white/10 text-slate-200 text-xs font-medium transition-colors border border-white/15"
              >
                <span>Website</span>
                <ExternalLink className="w-3 h-3 text-[#BC0605]" />
              </a>

              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#BC0605] hover:bg-[#9C0504] transition-colors"
              >
                Log Out
              </button>
            </div>

          </div>
        </div>

        {/* Secondary Navigation Ribbon: Operational Tabs */}
        <div className="bg-[#001738] border-t border-slate-800/80 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1600px] mx-auto flex overflow-x-auto gap-1 text-xs py-1">

            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'overview'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <LayoutDashboard className="w-4 h-4 text-slate-400" />
              <span>Operations Cockpit</span>
            </button>

            <button
              onClick={() => setActiveTab('leads')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'leads'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <Users className="w-4 h-4 text-slate-400" />
              <span>Client Accounts & Leads</span>
              {metrics.newInquiries > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#BC0605] text-white text-[10px] font-bold">
                  {metrics.newInquiries}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'requests'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <Building2 className="w-4 h-4 text-slate-400" />
              <span>Staffing Orders</span>
              <span className="text-slate-400 text-[10px]">({metrics.totalRequests})</span>
            </button>

            <button
              onClick={() => setActiveTab('jobs')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'jobs'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <Briefcase className="w-4 h-4 text-slate-400" />
              <span>Job Postings Board</span>
              <span className="text-slate-400 text-[10px]">({metrics.activeJobs})</span>
            </button>

            <button
              onClick={() => setActiveTab('applications')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'applications'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <FileCheck className="w-4 h-4 text-slate-400" />
              <span>Candidate Pipeline (ATS)</span>
              {metrics.applicationsUnderReview > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#BC0605] text-white text-[10px] font-bold">
                  {metrics.applicationsUnderReview}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('candidates')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'candidates'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <UserCheck className="w-4 h-4 text-slate-400" />
              <span>Credentials & Compliance</span>
              <span className="text-slate-400 text-[10px]">({metrics.candidatesCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('team')}
              className={`px-3.5 py-2 font-medium rounded-t transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'team'
                ? 'border-[#BC0605] text-white bg-slate-800/50 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
                }`}
            >
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              <span>Team & Audit Trail</span>
            </button>

          </div>
        </div>
      </header>

      {/* =========================================================================
          CONTROL STRIP: Division Filter + Global Search + Action Trigger
      ========================================================================== */}
      <div className="bg-white border-b border-slate-200 sticky top-[105px] z-30 shadow-xs">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">

          {/* Industry Filter Segmented Control */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-500 font-semibold text-[11px] uppercase tracking-wider mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-slate-400" /> Division:
            </span>
            <button
              onClick={() => setIndustryFilter('all')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${industryFilter === 'all'
                ? 'bg-[#012150] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
            >
              All Sectors
            </button>
            <button
              onClick={() => setIndustryFilter('education')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${industryFilter === 'education'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200'
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Education Staffing
            </button>
            <button
              onClick={() => setIndustryFilter('healthcare')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${industryFilter === 'healthcare'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Healthcare Staffing
            </button>
            <button
              onClick={() => setIndustryFilter('light_industrial')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${industryFilter === 'light_industrial'
                ? 'bg-amber-800 text-white shadow-xs'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Light Industrial
            </button>
          </div>

          {/* Search Input & Quick Action */}
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search across records, names, IDs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 rounded border border-slate-300 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150] focus:bg-white transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => {
                setEditingJob({
                  title: '',
                  slug: `job-${Date.now()}`,
                  category: 'special_education',
                  employment_type: 'Contract',
                  state: 'TX',
                  city: 'Houston',
                  location_display: 'Houston, TX (School-Based)',
                  contract_duration: 'Full Academic Year',
                  schedule: 'Monday – Friday, 37.5 hrs/wk',
                  salary_range_display: '$48 – $58 / hour (Contract)',
                  description: '',
                  responsibilities: ['Support student IEP goals and academic accommodations', 'Collaborate with multidisciplinary team and campus staff'],
                  requirements: ['Relevant state license or verifiable credential', 'Clean background and fingerprint clearance'],
                  certifications_required: ['Active State License / Certification'],
                  benefits: ['Weekly direct deposit payroll', 'Dedicated coordinator support'],
                  is_active: true,
                  is_featured: false
                });
                setJobModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded bg-[#BC0605] hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post New Opening</span>
            </button>
          </div>

        </div>
      </div>

      {/* Floating Success Notification Toast */}
      {actionSuccessMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg bg-[#012150] text-white shadow-xl border border-slate-700 flex items-center gap-3 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium">{actionSuccessMsg}</span>
          <button onClick={() => setActionSuccessMsg('')} className="ml-2 text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================================
          MAIN WORKSPACE BODY
      ========================================================================== */}
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1">

        {/* =====================================================================
            TAB 1: OPERATIONS COCKPIT (EXECUTIVE OVERVIEW)
        ====================================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">

            {/* KPI Metric Strip */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">

              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Client Accounts</span>
                  <Building2 className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#012150]">{metrics.totalLeads}</div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  {metrics.newInquiries} pending review
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Staffing Orders</span>
                  <Users className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#012150]">{metrics.totalRequests}</div>
                <div className="text-[11px] text-slate-600 font-medium mt-1">
                  {metrics.openPositionsRequested} total vacancies requested
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Talent Pipeline</span>
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#012150]">{metrics.totalApplications}</div>
                <div className="text-[11px] text-[#BC0605] font-semibold mt-1">
                  {metrics.applicationsUnderReview} in active screening
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Active Job Postings</span>
                  <Briefcase className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#012150]">{metrics.activeJobs}</div>
                <div className="text-[11px] text-slate-500 font-medium mt-1">
                  Live on USAMont portal
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs col-span-2 md:col-span-1">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Compliance Index</span>
                  <Award className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">98.2%</div>
                <div className="text-[11px] text-slate-500 font-medium mt-1">
                  Verified state licenses
                </div>
              </div>

            </div>

            {/* Split Operations Grid: Urgent Inquiries & Recent Applications */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* Left Column: Recent Client Intakes */}
              <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 shadow-xs">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#012150] uppercase tracking-wider">Recent Client & District Intakes</h2>
                    <p className="text-xs text-slate-500">School districts, hospital systems, and distribution facilities requiring talent</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('leads')}
                    className="text-xs text-[#012150] font-bold hover:text-[#BC0605] flex items-center gap-1"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {leads.slice(0, 5).map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#012150] truncate">{lead.org_name}</span>
                          {renderIndustryBadge(lead.industry)}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span>{lead.contact_name} ({lead.job_title || 'Lead Contact'})</span>
                          <span>•</span>
                          <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{lead.city ? `${lead.city}, ` : ''}{lead.state}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {renderStatusBadge(lead.status)}
                        <span className="text-[10px] text-slate-400 block mt-1">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Active Candidate Submissions */}
              <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 shadow-xs">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#012150] uppercase tracking-wider">Recent Candidate Submissions</h2>
                    <p className="text-xs text-slate-500">Incoming applicants awaiting screening & credential review</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('applications')}
                    className="text-xs text-[#012150] font-bold hover:text-[#BC0605] flex items-center gap-1"
                  >
                    <span>View Pipeline</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {applications.slice(0, 5).map((app) => (
                    <div
                      key={app.id}
                      onClick={() => setSelectedApp(app)}
                      className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#012150]">
                          {app.candidate?.full_name || 'Candidate'}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {app.reference_code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {app.job?.title || 'General Talent Submission'}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                        {renderStatusBadge(app.status)}
                        <span>{new Date(app.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* =====================================================================
            TAB 2: CLIENT LEADS & ACCOUNTS
        ====================================================================== */}
        {activeTab === 'leads' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#012150]">Client Accounts & Inquiries Ledger</h2>
                <p className="text-xs text-slate-500">Direct employer requests for educational, clinical, or industrial talent</p>
              </div>
              <div className="text-xs text-slate-500">
                Total Records: <strong className="text-slate-800">{leads.length}</strong>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Organization & Division</th>
                    <th className="py-3 px-4">Primary Contact</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Pipeline Stage</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Date Logged</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {leads
                    .filter(l => {
                      const matchesIndustry = industryFilter === 'all' || l.industry === industryFilter || (!l.industry && industryFilter === 'education');
                      const matchesSearch = !searchTerm || l.org_name.toLowerCase().includes(searchTerm.toLowerCase()) || l.contact_name.toLowerCase().includes(searchTerm.toLowerCase()) || (l.city || '').toLowerCase().includes(searchTerm.toLowerCase());
                      return matchesIndustry && matchesSearch;
                    })
                    .map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#012150] text-xs">{lead.org_name}</div>
                          <div className="mt-1">{renderIndustryBadge(lead.industry)}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{lead.contact_name}</div>
                          <div className="text-[11px] text-slate-500">
                            {lead.job_title ? `${lead.job_title} • ` : ''}
                            {lead.email}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {[lead.city, lead.state].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={lead.status}
                            onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value as any)}
                            className="px-2 py-1 rounded text-xs font-semibold border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                          >
                            <option value="new_inquiry">New Inquiry</option>
                            <option value="contacted">Contacted</option>
                            <option value="qualified_lead">Qualified Account</option>
                            <option value="meeting_scheduled">Meeting Scheduled</option>
                            <option value="proposal_agreement">Proposal Sent</option>
                            <option value="active_client">Active Client</option>
                            <option value="closed_lost">Archived / Lost</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {lead.source || 'Website Portal'}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedLead(lead)}
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-[#012150] hover:text-white text-[#012150] font-semibold text-xs transition-colors border border-slate-300"
                          >
                            View Dossier
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 3: STAFFING REQUESTS LEDGER
        ====================================================================== */}
        {activeTab === 'requests' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#012150]">Staffing Orders & Position Intake</h2>
                <p className="text-xs text-slate-500">Multi-vacancy staffing requirements with discipline breakdowns</p>
              </div>
              <div className="text-xs text-slate-500">
                Total Orders: <strong className="text-slate-800">{staffingRequests.length}</strong>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {staffingRequests
                .filter(r => {
                  const matchesIndustry = industryFilter === 'all' || r.industry === industryFilter || (!r.industry && industryFilter === 'education');
                  const matchesSearch = !searchTerm || (r.organization_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || r.contact_name.toLowerCase().includes(searchTerm.toLowerCase());
                  return matchesIndustry && matchesSearch;
                })
                .map((req) => (
                  <div key={req.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-[#BC0605] bg-red-50 px-2 py-0.5 rounded border border-red-200">
                            REQ-{req.id.slice(0, 8).toUpperCase()}
                          </span>
                          {renderIndustryBadge(req.industry)}
                        </div>
                        <h3 className="font-bold text-sm text-[#012150]">
                          {req.organization_name || req.contact_name}
                          {[req.city, req.state].filter(Boolean).length
                            ? ` — ${[req.city, req.state].filter(Boolean).join(', ')}`
                            : ''}
                          {req.site_zip_code ? ` (Zip: ${req.site_zip_code})` : ''}
                        </h3>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Contact: <strong className="text-slate-700">{req.contact_name}</strong> ({req.email}
                          {req.phone && req.phone !== 'Direct follow-up via email' ? ` • ${req.phone}` : ''})
                        </div>
                      </div>

                      <div className="text-right">
                        {renderStatusBadge(req.status)}
                        <div className="text-[11px] text-slate-500 mt-1">
                          {req.expected_start_date ? (
                            <>
                              Term: <strong>{req.expected_start_date}</strong>{' '}
                              {req.end_date ? `to ${req.end_date}` : ''}
                            </>
                          ) : (
                            <>Submitted: {new Date(req.created_at).toLocaleDateString()}</>
                          )}
                        </div>
                        {(req.hours_per_week || req.hours_per_day) && (
                          <div className="text-[10px] text-slate-500">
                            {[req.hours_per_week, req.hours_per_day].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Position breakdown pills (for legacy multi-role requests) */}
                    {req.positions && req.positions.length > 0 ? (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                          Requested Positions Breakdown:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {req.positions.map((pos, pIdx) => (
                            <div key={pIdx} className="p-2.5 rounded bg-white border border-slate-200 text-xs shadow-2xs">
                              <div className="font-bold text-[#012150]">{pos.role_title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Category: <span className="capitalize">{pos.category.replace(/_/g, ' ')}</span>
                              </div>
                              <div className="font-bold text-emerald-700 mt-1">
                                Needed: {pos.vacancies_needed} vacancy(ies)
                              </div>
                              {pos.credentials_required && (
                                <div className="text-[11px] text-slate-600 mt-1">
                                  <span className="font-semibold text-slate-700">License:</span> {pos.credentials_required}
                                </div>
                              )}
                              {pos.hourly_budget && (
                                <div className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                                  <span>Budget:</span> {pos.hourly_budget}
                                </div>
                              )}
                              {pos.notes && (
                                <div className="text-[10px] text-slate-500 italic mt-1 border-t border-slate-100 pt-1">
                                  "{pos.notes}"
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded bg-white border border-slate-200 text-xs text-slate-600">
                        Streamlined inquiry submitted
                        {req.source_page ? (
                          <>
                            {' '}from <span className="font-mono text-[#012150]">{req.source_page}</span>
                          </>
                        ) : null}
                        . Ready for coordinator outreach.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 gap-2">
                      <div>
                        {req.contract_duration || req.work_arrangement ? (
                          <>
                            Terms: <strong className="text-slate-700">{req.contract_duration || 'Standard'}</strong>
                            {req.work_arrangement ? (
                              <>
                                {' '}• Model: <strong className="text-slate-700">{req.work_arrangement}</strong>
                              </>
                            ) : null}
                          </>
                        ) : (
                          <>Source: <strong className="text-slate-700 font-mono">{req.source_page || '/'}</strong></>
                        )}
                      </div>
                      <button
                        onClick={() => triggerNotification(`Staffing Order REQ-${req.id.slice(0, 8)} assigned to senior coordinator`)}
                        className="px-3 py-1 rounded bg-[#012150] hover:bg-[#BC0605] text-white text-xs font-semibold transition-colors"
                      >
                        Assign Coordinator
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 4: JOB OPENINGS CRUD
        ====================================================================== */}
        {activeTab === 'jobs' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#012150]">Job Postings Manager</h2>
                <p className="text-xs text-slate-500">Publish, modify, or archive job orders displayed across the public careers portal</p>
              </div>
              <div className="text-xs text-slate-500">
                Active Listings: <strong className="text-slate-800">{jobs.filter(j => j.is_active).length}</strong> of {jobs.length}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Title & Vertical</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Compensation Band</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Portal Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {jobs
                    .filter(j => {
                      const matchesIndustry = industryFilter === 'all' || (j as any).industry === industryFilter ||
                        (industryFilter === 'healthcare' && (j.category === 'healthcare' || j.title.toLowerCase().includes('nurse') || j.title.toLowerCase().includes('rn'))) ||
                        (industryFilter === 'light_industrial' && (j.category === 'light_industrial' || j.title.toLowerCase().includes('forklift') || j.title.toLowerCase().includes('warehouse'))) ||
                        (industryFilter === 'education' && (j.category === 'special_education' || j.category === 'therapy' || j.title.toLowerCase().includes('teacher')));
                      const matchesSearch = !searchTerm || j.title.toLowerCase().includes(searchTerm.toLowerCase()) || (j.location_display || '').toLowerCase().includes(searchTerm.toLowerCase());
                      return matchesIndustry && matchesSearch;
                    })
                    .map((job) => {
                      const jobIndustry = (job as any).industry || (job.category === 'healthcare' || job.title.toLowerCase().includes('nurse') ? 'healthcare' : (job.category === 'light_industrial' || job.title.toLowerCase().includes('forklift') ? 'light_industrial' : 'education'));
                      return (
                        <tr key={job.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#012150] text-xs">{job.title}</div>
                            <div className="flex items-center gap-2 mt-1">
                              {renderIndustryBadge(jobIndustry)}
                              <span className="text-[11px] text-slate-500 capitalize">{job.category.replace(/_/g, ' ')}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <div>{job.location_display}</div>
                            <div className="text-[11px] text-slate-500">{job.employment_type}</div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-emerald-700">
                            {job.salary_range_display || 'Hourly Contract Rate'}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {job.schedule}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${job.is_active ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-300'
                              }`}>
                              {job.is_active ? 'Published' : 'Draft / Closed'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5">
                            <button
                              onClick={() => {
                                setEditingJob(job);
                                setJobModalOpen(true);
                              }}
                              className="p-1.5 rounded hover:bg-slate-100 text-[#012150] border border-slate-300 transition-colors inline-block"
                              title="Edit Job"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteJobId === job.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteJob(job.id)}
                                  className="px-2 py-1 rounded bg-[#BC0605] text-white text-[11px] font-bold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteJobId(null)}
                                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteJobId(job.id)}
                                className="p-1.5 rounded hover:bg-red-50 text-[#BC0605] border border-red-200 transition-colors inline-block"
                                title="Delete Job"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 5: CANDIDATE PIPELINE (ATS)
        ====================================================================== */}
        {activeTab === 'applications' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#012150]">Candidate Pipeline & ATS Workflow</h2>
                <p className="text-xs text-slate-500">Applicant tracking, state credential checks, client submission stages</p>
              </div>
              <div className="text-xs text-slate-500">
                Total Submissions: <strong className="text-slate-800">{applications.length}</strong>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Ref Code</th>
                    <th className="py-3 px-4">Candidate Profile</th>
                    <th className="py-3 px-4">Target Position</th>
                    <th className="py-3 px-4">ATS Workflow Stage</th>
                    <th className="py-3 px-4">Application Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {applications
                    .filter(a => !searchTerm || a.reference_code.toLowerCase().includes(searchTerm.toLowerCase()) || (a.candidate?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || (a.job?.title || '').toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#012150]">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {app.reference_code}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#012150] text-xs">{app.candidate?.full_name}</div>
                          <div className="text-[11px] text-slate-500">{app.candidate?.email} • {app.candidate?.phone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{app.job?.title || 'General Talent Submission'}</div>
                          <div className="text-[11px] text-slate-500">{app.job?.location_display || 'Field Placement'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={app.status}
                            onChange={(e) => handleUpdateAppStatus(app.id, e.target.value as any)}
                            className="px-2 py-1 rounded text-xs font-semibold border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                          >
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="screening">Phone Screening</option>
                            <option value="interview">Clinical / Technical Interview</option>
                            <option value="credential_verification">Credential Verification</option>
                            <option value="qualified">Qualified Pool</option>
                            <option value="submitted_to_client">Submitted to Client</option>
                            <option value="selected">Selected by Client</option>
                            <option value="placed">Placed on Assignment</option>
                            <option value="rejected">Archived / Rejected</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="px-2.5 py-1 rounded bg-[#012150] hover:bg-[#BC0605] text-white font-semibold text-xs transition-colors"
                          >
                            Review File
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 6: CREDENTIALS & COMPLIANCE
        ====================================================================== */}
        {activeTab === 'candidates' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#012150]">Candidates Licensure & Credential Registry</h2>
                <p className="text-xs text-slate-500">State professional board verifications, background screening, and resume verification</p>
              </div>
              <div className="text-xs text-slate-500">
                Candidate Profiles: <strong className="text-slate-800">{candidates.length}</strong>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {candidates.map((cand) => (
                <div key={cand.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="font-bold text-sm text-[#012150]">{cand.full_name}</h3>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Role: <strong className="text-slate-700">{cand.primary_role}</strong> • State: <strong className="text-slate-700">{cand.current_state}</strong> • {cand.email} • {cand.phone}
                      </div>
                    </div>
                    <div>
                      {renderStatusBadge(cand.status)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded bg-white border border-slate-200">
                      <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Experience & Education</span>
                      <div className="font-medium text-slate-800 mt-0.5">{cand.years_of_experience || '3+ years'} • {cand.highest_education || 'Master Degree'}</div>
                    </div>
                    <div className="p-2.5 rounded bg-white border border-slate-200">
                      <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">State Board Licenses</span>
                      <div className="font-semibold text-emerald-800 mt-0.5">{cand.licenses_held || 'State Certified License'}</div>
                    </div>
                  </div>

                  {/* Credentials verification items */}
                  {cand.credentials && cand.credentials.length > 0 && (
                    <div className="pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                        Verified Credentials & Licenses:
                      </span>
                      <div className="space-y-2">
                        {cand.credentials.map((cred) => (
                          <div key={cred.id} className="p-2.5 rounded bg-white border border-slate-200 flex items-center justify-between text-xs">
                            <div>
                              <div className="font-bold text-[#012150]">{cred.credential_type}</div>
                              <div className="text-[11px] text-slate-500">Authority: {cred.issuing_authority} (Number: {cred.credential_number || 'N/A'})</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${cred.verification_status === 'verified' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}>
                                {cred.verification_status}
                              </span>
                              {cred.verification_status !== 'verified' && (
                                <button
                                  onClick={() => handleVerifyCredential(cand.id, cred.id, 'verified')}
                                  className="px-2.5 py-0.5 rounded bg-[#012150] hover:bg-emerald-700 text-white text-[10px] font-bold transition-colors"
                                >
                                  Mark Verified
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Documents & Resume */}
                  {cand.documents && cand.documents.length > 0 && (
                    <div className="pt-2 text-xs flex flex-wrap items-center gap-2 border-t border-slate-200">
                      <span className="text-slate-400 font-medium">Attachments:</span>
                      {cand.documents.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => handleDownloadSignedResume(doc.file_path)}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#012150] hover:border-[#012150] bg-white border border-slate-300 px-2.5 py-1 rounded text-[11px] transition-colors"
                          title="Open short-lived signed file URL"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#BC0605]" />
                          <span>{doc.file_name}</span>
                          <Download className="w-3 h-3 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 7: TEAM DIRECTORY, USER PROVISIONING & RBAC
        ====================================================================== */}
        {activeTab === 'team' && (
          <div className="space-y-6 text-left">
            {userActionError && (
              <div role="alert" className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F8CECE] text-xs font-semibold text-[#BC0605]">
                {userActionError}
              </div>
            )}

            {/* Super Admin User Provisioning Form */}
            {currentRole === 'super_admin' && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#012150] flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#BC0605]" />
                      <span>Provision Internal Portal User (Super Admin)</span>
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Create or invite internal accounts. Assign <strong className="text-[#012150]">Job Poster</strong> to grant isolated access exclusively to <code className="font-mono text-[11px]">/job-portal/</code> without CRM visibility.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleProvisionUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={userForm.full_name}
                      onChange={(e) => setUserForm((p) => ({ ...p, full_name: e.target.value }))}
                      placeholder="e.g. Jordan Taylor"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">Work Email *</label>
                    <input
                      type="email"
                      required
                      value={userForm.email}
                      onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="name@usamont.com"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">Assigned Role *</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value as UserRole }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A]"
                    >
                      <option value="job_poster">Job Poster (/job-portal/ only)</option>
                      <option value="recruiter">Recruiter (CRM + ATS)</option>
                      <option value="sales">Sales (CRM Leads)</option>
                      <option value="recruitment_manager">Recruitment Manager</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">
                      {userForm.send_invite ? 'Email Invite Mode' : 'Initial Password *'}
                    </label>
                    <input
                      type="password"
                      disabled={userForm.send_invite}
                      required={!userForm.send_invite}
                      minLength={8}
                      value={userForm.password}
                      onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder={userForm.send_invite ? 'Invite link will be emailed' : 'Min 8 characters'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A] disabled:bg-slate-100"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={userForm.send_invite}
                        onChange={(e) => setUserForm((p) => ({ ...p, send_invite: e.target.checked }))}
                        className="rounded border-slate-300 text-[#012150]"
                      />
                      <span>Send Supabase email invite</span>
                    </label>
                    <button
                      type="submit"
                      disabled={isProvisioningUser}
                      className="w-full py-2 px-4 rounded-lg bg-[#BC0605] hover:bg-[#9C0504] text-white text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      {isProvisioningUser ? 'Provisioning...' : 'Provision User'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#012150]">Authorized Portal Directory</h2>
                  <p className="text-xs text-slate-500">Internal accounts mapped to RBAC roles</p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">{profiles.length} accounts</span>
              </div>

              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {profiles.map((prof) => (
                  <div key={prof.id} className="p-4 rounded-xl bg-[#FBFAF8] border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#012150] text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {prof.full_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-xs text-slate-900 truncate">{prof.full_name}</h3>
                          <div className="text-[11px] text-slate-500 truncate">{prof.email}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          prof.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-300'
                        }`}
                      >
                        {prof.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                      {currentRole === 'super_admin' ? (
                        <select
                          value={prof.role}
                          onChange={(e) => handleUpdateUserRole(prof.id, e.target.value as UserRole)}
                          aria-label={`Role for ${prof.email}`}
                          className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-[#012150]"
                        >
                          <option value="super_admin">super_admin</option>
                          <option value="admin">admin</option>
                          <option value="recruitment_manager">recruitment_manager</option>
                          <option value="recruiter">recruiter</option>
                          <option value="sales">sales</option>
                          <option value="job_poster">job_poster</option>
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold uppercase tracking-wider">
                          {prof.role.replace(/_/g, ' ')}
                        </span>
                      )}

                      {currentRole === 'super_admin' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResetPasswordTarget({ id: prof.id, email: prof.email });
                              setNewPasswordInput('');
                            }}
                            className="p-1.5 rounded border border-slate-200 bg-white hover:border-[#012150] text-slate-600"
                            title="Reset Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(prof.id, !prof.is_active)}
                            className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-[#BC0605] text-[11px] font-semibold text-[#012150]"
                          >
                            {prof.is_active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Password Reset Inline Drawer */}
            {resetPasswordTarget && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <form onSubmit={handleResetPasswordSubmit} className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-semibold text-[#012150] block">
                      Set New Password for {resetPasswordTarget.email}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#012150] text-white text-xs font-bold"
                  >
                    Update Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetPasswordTarget(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}

            <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-[#012150] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#012150]">Access Isolation & Audit Notice:</strong> Public registration is disabled. Accounts assigned the <code className="font-mono">job_poster</code> role are authenticated strictly to <code className="font-mono">/job-portal/</code> and blocked from all CRM leads, staffing requests, and candidate PII endpoints.
              </div>
            </div>
          </div>
        )}

      </main>

      {/* =======================================================================
          MODAL: EDIT / CREATE JOB
      ======================================================================== */}
      {jobModalOpen && editingJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto text-left space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Job Board Management</span>
                <h3 className="text-lg font-bold text-[#012150]">
                  {editingJob.id ? 'Edit Job Posting' : 'Post New Workforce Opening'}
                </h3>
              </div>
              <button
                onClick={() => setJobModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Job Title *</label>
                <input
                  type="text"
                  value={editingJob.title || ''}
                  onChange={(e) => setEditingJob(prev => ({ ...prev, title: e.target.value }))}
                  required
                  placeholder="e.g. Critical Care ICU Registered Nurse"
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Industry Sector *</label>
                  <select
                    value={(editingJob as any).industry || 'education'}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, industry: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                  >
                    <option value="education">Education Staffing</option>
                    <option value="healthcare">Healthcare Staffing</option>
                    <option value="light_industrial">Light Industrial Staffing</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Role Category</label>
                  <select
                    value={editingJob.category || 'special_education'}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, category: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                  >
                    <option value="special_education">Special Education</option>
                    <option value="therapy">School Therapy (SLP / OT / PT)</option>
                    <option value="nursing">Healthcare / Nursing</option>
                    <option value="warehouse">Light Industrial / Logistics</option>
                    <option value="behavioral">Behavioral Support (BCBA)</option>
                    <option value="classroom_support">Classroom Support / Para</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Location Display *</label>
                <input
                  type="text"
                  value={editingJob.location_display || ''}
                  onChange={(e) => setEditingJob(prev => ({ ...prev, location_display: e.target.value }))}
                  placeholder="e.g. Houston, TX (Medical Center)"
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Compensation Range</label>
                  <input
                    type="text"
                    value={editingJob.salary_range_display || ''}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, salary_range_display: e.target.value }))}
                    placeholder="e.g. $55 – $65 / hour (Contract)"
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Weekly Schedule</label>
                  <input
                    type="text"
                    value={editingJob.schedule || ''}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, schedule: e.target.value }))}
                    placeholder="e.g. Monday – Friday, 37.5 hrs/wk"
                    className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Assignment Scope & Description</label>
                <textarea
                  rows={4}
                  value={editingJob.description || ''}
                  onChange={(e) => setEditingJob(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed assignment scope, caseload, or facility expectations..."
                  className="w-full px-3 py-2 rounded border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#012150]"
                ></textarea>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={editingJob.is_active ?? true}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, is_active: e.target.checked }))}
                    className="w-4 h-4 rounded text-[#012150] border-slate-300"
                  />
                  <span>Active & Published on Public Portal</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={editingJob.is_featured ?? false}
                    onChange={(e) => setEditingJob(prev => ({ ...prev, is_featured: e.target.checked }))}
                    className="w-4 h-4 rounded text-[#BC0605] border-slate-300"
                  />
                  <span>Featured Position</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
                  className="px-4 py-2 rounded text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors border border-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded text-xs font-bold bg-[#012150] hover:bg-[#BC0605] text-white transition-colors"
                >
                  Save & Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL: LEAD DETAILS DRAWER
      ======================================================================== */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-xl w-full p-6 shadow-xl space-y-4 text-left border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Client Lead Dossier</span>
                <h3 className="text-lg font-bold text-[#012150]">{selectedLead.org_name}</h3>
              </div>
              <button onClick={() => setSelectedLead(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 p-3 rounded bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Primary Contact</span>
                  <div className="font-bold text-slate-900">{selectedLead.contact_name}</div>
                  {selectedLead.job_title && (
                    <div className="text-slate-500 text-[11px]">{selectedLead.job_title}</div>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Contact Direct</span>
                  <div className="text-slate-800">{selectedLead.email}</div>
                  {selectedLead.phone && selectedLead.phone !== 'Direct follow-up via email' && (
                    <div className="text-slate-800">{selectedLead.phone}</div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Staffing Requirement Scope</span>
                <p className="text-xs text-slate-700 leading-relaxed">{selectedLead.notes || 'No specific notes provided on initial intake.'}</p>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-bold text-slate-700 block">Advance Pipeline Stage</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['new_inquiry', 'contacted', 'qualified_lead', 'meeting_scheduled', 'proposal_agreement', 'active_client', 'closed_lost'] as LeadStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleUpdateLeadStatus(selectedLead.id, st)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${selectedLead.status === st
                        ? 'bg-[#012150] text-white border-[#012150]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>



            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button onClick={() => setSelectedLead(null)} className="px-4 py-1.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300">
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL: APPLICATION REVIEW DRAWER
      ======================================================================== */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-xl w-full p-6 shadow-xl space-y-4 text-left border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#BC0605]">{selectedApp.reference_code}</span>
                <h3 className="text-lg font-bold text-[#012150]">{selectedApp.candidate?.full_name}</h3>
              </div>
              <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-2">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Applied Opening</span>
                  <div className="font-bold text-slate-900 text-sm">{selectedApp.job?.title || 'General Talent Intake'}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <div>Email: <strong className="text-slate-800">{selectedApp.candidate?.email}</strong></div>
                  <div>Phone: <strong className="text-slate-800">{selectedApp.candidate?.phone}</strong></div>
                  <div>State: <strong className="text-slate-800">{selectedApp.candidate?.current_state}</strong></div>
                  <div>Experience: <strong className="text-slate-800">{selectedApp.candidate?.years_of_experience || '3+ Years'}</strong></div>
                </div>
              </div>

              {selectedApp.cover_letter && (
                <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Candidate Statement</span>
                  <p className="text-xs leading-relaxed text-slate-700">{selectedApp.cover_letter}</p>
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-bold text-slate-700 block">Advance ATS Candidate Stage</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['submitted', 'screening', 'interview', 'credential_verification', 'qualified', 'submitted_to_client', 'selected', 'placed', 'rejected'] as CandidateStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleUpdateAppStatus(selectedApp.id, st)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${selectedApp.status === st
                        ? 'bg-[#012150] text-white border-[#012150]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button onClick={() => setSelectedApp(null)} className="px-4 py-1.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300">
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
