import React, { useState, useMemo } from 'react';
import type { Job, ProfessionalCategory } from '@/types';
import { Search, MapPin, Clock, DollarSign, ArrowRight, Briefcase, RefreshCw } from 'lucide-react';
import { US_STATES } from '@/lib/constants';

interface JobBoardProps {
  initialJobs: Job[];
}

export default function JobBoard({ initialJobs }: JobBoardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');

  const filteredJobs = useMemo(() => {
    return initialJobs.filter(job => {
      // Category Filter
      if (selectedCategory !== 'all' && job.category !== selectedCategory) {
        return false;
      }
      // State Filter
      if (selectedState !== 'all' && job.state.toUpperCase() !== selectedState.toUpperCase()) {
        return false;
      }
      // Employment Type
      if (selectedType !== 'all' && !job.employment_type.toLowerCase().includes(selectedType.toLowerCase())) {
        return false;
      }
      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = job.title.toLowerCase().includes(q);
        const matchesDesc = job.description.toLowerCase().includes(q);
        const matchesCity = job.city.toLowerCase().includes(q);
        const matchesLoc = job.location_display.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCity && !matchesLoc) {
          return false;
        }
      }
      return true;
    });
  }, [initialJobs, searchQuery, selectedCategory, selectedState, selectedType]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedState('all');
    setSelectedType('all');
  };

  const categories: { label: string; value: string }[] = [
    { label: 'All Disciplines', value: 'all' },
    { label: 'Special Education', value: 'special_education' },
    { label: 'School Therapy (SLP/OT/PT)', value: 'therapy' },
    { label: 'Behavioral Support (BCBA/RBT)', value: 'behavioral' },
    { label: 'School Psychology', value: 'school_psychology' },
    { label: 'Classroom Support & Aides', value: 'classroom_support' },
    { label: 'Healthcare — Nursing', value: 'nursing' },
    { label: 'Healthcare — Allied Health', value: 'allied_health' },
    { label: 'Light Industrial — Warehouse', value: 'warehouse' },
    { label: 'Light Industrial — Manufacturing', value: 'manufacturing' },
    { label: 'Light Industrial — Logistics', value: 'logistics' },
  ];

  return (
    <div className="space-y-8">
      
      {/* Search and Filter Control Panel */}
      <div className="p-6 rounded-3xl bg-white border border-border shadow-soft-sm space-y-4 text-left">
        
        {/* Top Search Input */}
        <div className="relative">
          <Search className="w-5 h-5 text-charcoal-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by job title, keyword, city, or skill (e.g. SLP, Resource, Autism)..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-border bg-ivory text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-charcoal-muted hover:text-charcoal"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Dropdowns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          
          {/* Category Dropdown */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted block mb-1">
              Discipline
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-ivory text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
            >
              {categories.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* State Dropdown */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted block mb-1">
              State Location
            </label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-ivory text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
            >
              <option value="all">All States</option>
              {US_STATES.map(s => (
                <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          {/* Employment Type */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted block mb-1">
              Contract Model
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-ivory text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30"
            >
              <option value="all">All Types</option>
              <option value="contract">Contract (School Year / Term)</option>
              <option value="part-time">Part-Time / Flexible</option>
            </select>
          </div>

        </div>

        {/* Active Filter Tags & Reset */}
        <div className="flex flex-wrap items-center justify-between pt-2 border-t border-border/60 text-xs text-charcoal-muted">
          <div>
            Showing <strong className="text-charcoal font-semibold">{filteredJobs.length}</strong> active position(s)
          </div>

          {(searchQuery || selectedCategory !== 'all' || selectedState !== 'all' || selectedType !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-forest font-medium hover:underline"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

      </div>

      {/* Job Cards Grid */}
      {filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {filteredJobs.map((job) => (
            <div
              key={job.id}
              className="card-premium flex flex-col justify-between hover:-translate-y-1 transition-all duration-200"
            >
              <div className="space-y-3">
                
                {/* Meta Badges */}
                <div className="flex items-center justify-between text-xs text-charcoal-muted">
                  <span className="badge-pill bg-sage text-forest font-semibold uppercase text-[10px]">
                    {job.category.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] font-medium text-charcoal-muted">
                    {job.employment_type}
                  </span>
                </div>

                {/* Job Title */}
                <h3 className="font-editorial text-xl text-charcoal leading-snug">
                  <a href={`/jobs/${job.slug}/`} className="hover:text-forest transition-colors">
                    {job.title}
                  </a>
                </h3>

                {/* Short Snippet */}
                <p className="text-xs text-charcoal-muted font-light line-clamp-3 leading-relaxed">
                  {job.description}
                </p>

                {/* Quick Attributes */}
                <div className="pt-2 text-xs text-charcoal space-y-1.5">
                  <div className="flex items-center gap-1.5 text-forest font-medium">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{job.location_display}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-charcoal-muted">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{job.schedule}</span>
                  </div>
                  {job.salary_range_display && (
                    <div className="flex items-center gap-1.5 font-semibold text-charcoal pt-0.5">
                      <DollarSign className="w-3.5 h-3.5 shrink-0 text-forest" />
                      <span>{job.salary_range_display}</span>
                    </div>
                  )}
                </div>

              </div>

              {/* Card Footer CTAs */}
              <div className="pt-5 border-t border-border mt-5 flex items-center justify-between">
                <a
                  href={`/jobs/${job.slug}/`}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  View Details &rarr;
                </a>
                <a
                  href={`/apply/${job.slug}/`}
                  className="btn-primary py-2 px-4 text-xs font-semibold"
                >
                  Apply Now
                </a>
              </div>

            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="card-premium max-w-lg mx-auto text-center py-16 px-6 space-y-4">
          <Briefcase className="w-12 h-12 text-charcoal-muted/60 mx-auto" />
          <h3 className="font-editorial text-2xl text-charcoal">
            No Matching Openings Found
          </h3>
          <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed font-light">
            We regularly post new school-based positions across US school districts. Adjust your search criteria or submit a general candidate application to be considered for upcoming assignments.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={handleResetFilters}
              className="btn-secondary text-xs py-2.5 px-4"
            >
              Reset Filters
            </button>
            <a
              href="/apply/"
              className="btn-primary text-xs py-2.5 px-5"
            >
              Submit General Candidate Profile
            </a>
          </div>
        </div>
      )}

    </div>
  );
}
