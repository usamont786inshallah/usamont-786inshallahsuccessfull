import React, { useState, useEffect } from 'react';
import { 
  Menu, X, ChevronDown, Briefcase, ArrowRight, Building2, 
  GraduationCap, Stethoscope, Factory, Phone, CheckCircle2,
  HeartHandshake, ChevronRight
} from 'lucide-react';

interface HeaderNavProps {
  currentPath: string;
}

export default function HeaderNav({ currentPath }: HeaderNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [industriesDropdownOpen, setIndustriesDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileIndustryOpen, setMobileIndustryOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menus on path change
  useEffect(() => {
    setMobileMenuOpen(false);
    setIndustriesDropdownOpen(false);
  }, [currentPath]);

  const isCurrent = (path: string) => {
    if (path === '/' && currentPath === '/') return true;
    if (path !== '/' && currentPath.startsWith(path)) return true;
    return false;
  };

  const isIndustryActive = () => {
    return currentPath.includes('staffing') || currentPath.includes('/industries');
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 w-full ${
      scrolled 
        ? 'bg-[#FBFAF8]/95 backdrop-blur-md shadow-sm border-b border-slate-200/80 py-2 sm:py-2.5' 
        : 'bg-[#FBFAF8] border-b border-slate-200/60 py-2.5 sm:py-3'
    }`}>
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex items-center justify-between gap-2 lg:gap-4 xl:gap-8">
          
          {/* Brand Logo — Fixed, Never Shrinks */}
          <a 
            href="/" 
            className="shrink-0 flex items-center focus:outline-none focus:ring-2 focus:ring-[#012150]/20 rounded-lg group py-0.5"
            aria-label="USAMont Home"
          >
            <img 
              src="/images/usamont-logo.png?v=3" 
              alt="USAMont Talent & Workforce Solutions" 
              className="h-10 sm:h-11 lg:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.01]" 
              width="155"
              height="56"
              loading="eager"
            />
          </a>

          {/* Desktop Navigation — Single-Line, Guaranteed No Wrap */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 2xl:gap-2 shrink-0">
            
            {/* Home */}
            <a 
              href="/" 
              className={`px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-colors ${
                currentPath === '/' 
                  ? 'text-[#012150] bg-[#F0F4FA] font-bold' 
                  : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
              }`}
            >
              Home
            </a>

            {/* About Us */}
            <a 
              href="/about/" 
              className={`px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-colors ${
                isCurrent('/about') 
                  ? 'text-[#012150] bg-[#F0F4FA] font-bold' 
                  : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
              }`}
            >
              About Us
            </a>

            {/* Industries Mega Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setIndustriesDropdownOpen(true)}
              onMouseLeave={() => setIndustriesDropdownOpen(false)}
            >
              <a 
                href="/industries/" 
                className={`inline-flex items-center gap-1 px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-all duration-150 ${
                  isIndustryActive()
                    ? 'text-[#012150] bg-[#F0F4FA] font-bold ring-1 ring-[#012150]/15' 
                    : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
                }`}
                aria-expanded={industriesDropdownOpen}
              >
                <span>Industries</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 opacity-70 ${industriesDropdownOpen ? 'rotate-180 text-[#BC0605]' : ''}`} />
              </a>

              {/* Mega Dropdown Panel (3 Columns) */}
              {industriesDropdownOpen && (
                <div className="absolute top-full -left-20 w-[780px] xl:w-[840px] pt-2.5 z-50 animate-fadeIn">
                  <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-200/90 ring-1 ring-black/5 text-left grid grid-cols-3 gap-6">
                    
                    {/* Column 1: Education Staffing */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                        <div className="w-7 h-7 rounded-lg bg-[#012150] text-white flex items-center justify-center">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-[#012150] uppercase tracking-wider">Education</h4>
                          <span className="text-[10px] text-[#475569] block">K–12 Districts & Co-ops</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <a href="/education-staffing/" className="block py-1 text-xs font-bold text-[#012150] hover:text-[#BC0605] transition-colors">
                          Education Staffing Overview &rarr;
                        </a>
                        <a href="/education-staffing/special-education-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Special Education Staffing
                        </a>
                        <a href="/education-staffing/therapy-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          School-Based Therapy Staffing
                        </a>
                        <a href="/education-staffing/behavioral-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Behavioral & Mental Health (BCBA)
                        </a>
                        <a href="/education-staffing/school-psychology-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          School Psychology Staffing
                        </a>
                        <a href="/education-staffing/classroom-support-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Classroom Support & Paraprofessionals
                        </a>
                      </div>
                    </div>

                    {/* Column 2: Healthcare Staffing */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                        <div className="w-7 h-7 rounded-lg bg-[#BC0605] text-white flex items-center justify-center">
                          <Stethoscope className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-[#012150] uppercase tracking-wider">Healthcare</h4>
                          <span className="text-[10px] text-[#475569] block">Clinical & Acute Care</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <a href="/healthcare-staffing/" className="block py-1 text-xs font-bold text-[#012150] hover:text-[#BC0605] transition-colors">
                          Healthcare Staffing Overview &rarr;
                        </a>
                        <a href="/healthcare-staffing/nursing-staffing/" className="block py-1 text-xs font-semibold text-[#012150] hover:text-[#BC0605] transition-colors">
                          Nursing Staffing Division
                        </a>
                        <span className="text-[10px] text-[#94A3B8] block pl-2">
                          • APRN, RN, LPN, CNA, ICU, OR, Travel
                        </span>
                        <a href="/healthcare-staffing/allied-health-staffing/" className="block py-1 text-xs font-semibold text-[#012150] hover:text-[#BC0605] transition-colors pt-2">
                          Allied Health Staffing Division
                        </a>
                        <span className="text-[10px] text-[#94A3B8] block pl-2">
                          • PT, OT, SLP, RRT, Radiology, Lab, CST
                        </span>
                      </div>
                    </div>

                    {/* Column 3: Light Industrial Staffing */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                        <div className="w-7 h-7 rounded-lg bg-[#012150] text-white flex items-center justify-center">
                          <Factory className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-[#012150] uppercase tracking-wider">Light Industrial</h4>
                          <span className="text-[10px] text-[#475569] block">Supply Chain & Operations</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <a href="/light-industrial-staffing/" className="block py-1 text-xs font-bold text-[#012150] hover:text-[#BC0605] transition-colors">
                          Light Industrial Overview &rarr;
                        </a>
                        <a href="/light-industrial-staffing/warehouse-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Warehouse & Fulfillment Staffing
                        </a>
                        <a href="/light-industrial-staffing/manufacturing-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Manufacturing & Assembly Staffing
                        </a>
                        <a href="/light-industrial-staffing/production-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Production & Packaging Staffing
                        </a>
                        <a href="/light-industrial-staffing/logistics-staffing/" className="block py-1 text-[11px] text-[#475569] hover:text-[#BC0605] transition-colors">
                          Logistics & Distribution Staffing
                        </a>
                      </div>
                    </div>

                    {/* Bottom Action Strip */}
                    <div className="col-span-3 pt-3 mt-1 border-t border-slate-100 flex items-center justify-between text-xs">
                      <a href="/industries/" className="font-bold text-[#012150] hover:text-[#BC0605] inline-flex items-center gap-1">
                        <span>Browse All Workforce Verticals</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                      <a href="/request-staff/" className="font-bold text-[#BC0605] hover:underline">
                        Request Specialized Staffing Support &rarr;
                      </a>
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* Careers */}
            <a 
              href="/careers/" 
              className={`px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-colors ${
                isCurrent('/careers') 
                  ? 'text-[#012150] bg-[#F0F4FA] font-bold' 
                  : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
              }`}
            >
              Careers
            </a>

            {/* Resources */}
            <a 
              href="/resources/" 
              className={`px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-colors ${
                isCurrent('/resources') 
                  ? 'text-[#012150] bg-[#F0F4FA] font-bold' 
                  : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
              }`}
            >
              Resources
            </a>

            {/* Contact */}
            <a 
              href="/contact/" 
              className={`px-2.5 xl:px-3 py-2 rounded-lg text-[13px] xl:text-sm font-semibold tracking-tight whitespace-nowrap transition-colors ${
                isCurrent('/contact') 
                  ? 'text-[#012150] bg-[#F0F4FA] font-bold' 
                  : 'text-[#0F172A] hover:text-[#BC0605] hover:bg-slate-50'
              }`}
            >
              Contact
            </a>

          </nav>

          {/* Right Action Cluster — Guaranteed Single-Line */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
            {/* Job Board Pill */}
            <a 
              href="/jobs/" 
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold text-[#012150] bg-[#F0F4FA] hover:bg-[#E2EAF6] border border-[#D0DBEC] transition-all whitespace-nowrap"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#BC0605]" />
              <span>Job Board</span>
            </a>

            {/* Primary Action CTA — American Red */}
            <a 
              data-magnetic
              href="/request-staff/" 
              className="btn-red py-2.5 px-4 xl:px-5 rounded-xl text-xs xl:text-sm font-bold shadow-sm hover:shadow-md transition-all whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span>Request Staffing Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <a 
              href="/request-staff/" 
              className="py-1.5 px-3 rounded-lg bg-[#BC0605] text-white text-xs font-bold whitespace-nowrap shadow-sm"
            >
              Request Staff
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#012150] hover:bg-slate-100 transition-colors focus:outline-none"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[60px] bg-white border-b border-slate-200 shadow-2xl max-h-[85vh] overflow-y-auto animate-fadeIn text-left z-40">
          <div className="p-5 space-y-4">
            
            {/* Direct Links */}
            <div className="space-y-1 border-b border-slate-100 pb-3">
              <a 
                href="/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-bold ${
                  currentPath === '/' ? 'text-[#BC0605] bg-[#FDF2F2]' : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Home
              </a>

              <a 
                href="/about/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-bold ${
                  currentPath.includes('about') ? 'text-[#BC0605] bg-[#FDF2F2]' : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                About Us
              </a>

              {/* Industries Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileIndustryOpen(!mobileIndustryOpen)}
                  className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl text-sm font-bold text-[#0F172A] hover:bg-slate-100"
                >
                  <span>Industries</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileIndustryOpen ? 'rotate-180 text-[#BC0605]' : ''}`} />
                </button>

                {mobileIndustryOpen && (
                  <div className="pl-4 pr-2 py-2 space-y-3 bg-[#FBFAF8] rounded-xl mt-1 border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#012150] block mb-1">Education</span>
                      <div className="pl-2 space-y-1 text-xs">
                        <a href="/education-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#012150] font-semibold">Overview</a>
                        <a href="/education-staffing/special-education-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Special Education</a>
                        <a href="/education-staffing/therapy-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">School-Based Therapy</a>
                        <a href="/education-staffing/behavioral-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Behavioral & BCBA</a>
                        <a href="/education-staffing/school-psychology-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">School Psychology</a>
                        <a href="/education-staffing/classroom-support-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Classroom Support</a>
                      </div>
                    </div>

                    <div className="border-t border-slate-200/60 pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#BC0605] block mb-1">Healthcare</span>
                      <div className="pl-2 space-y-1 text-xs">
                        <a href="/healthcare-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#012150] font-semibold">Overview</a>
                        <a href="/healthcare-staffing/nursing-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Nursing Staffing Division</a>
                        <a href="/healthcare-staffing/allied-health-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Allied Health Staffing Division</a>
                      </div>
                    </div>

                    <div className="border-t border-slate-200/60 pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#012150] block mb-1">Light Industrial</span>
                      <div className="pl-2 space-y-1 text-xs">
                        <a href="/light-industrial-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#012150] font-semibold">Overview</a>
                        <a href="/light-industrial-staffing/warehouse-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Warehouse Staffing</a>
                        <a href="/light-industrial-staffing/manufacturing-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Manufacturing Staffing</a>
                        <a href="/light-industrial-staffing/production-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Production Staffing</a>
                        <a href="/light-industrial-staffing/logistics-staffing/" onClick={() => setMobileMenuOpen(false)} className="block py-1 text-[#475569]">Logistics Staffing</a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <a 
                href="/careers/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-bold ${
                  currentPath.includes('careers') ? 'text-[#BC0605] bg-[#FDF2F2]' : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Careers
              </a>

              <a 
                href="/jobs/" 
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-2.5 px-3 rounded-xl text-sm font-bold text-[#012150] bg-[#F0F4FA] border border-[#D0DBEC]"
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#BC0605]" />
                  <span>Job Board & Openings</span>
                </span>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded bg-[#BC0605] text-white">
                  Active
                </span>
              </a>

              <a 
                href="/resources/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-bold ${
                  currentPath.includes('resources') ? 'text-[#BC0605] bg-[#FDF2F2]' : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Resources
              </a>

              <a 
                href="/contact/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-bold ${
                  currentPath.includes('contact') ? 'text-[#BC0605] bg-[#FDF2F2]' : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Contact
              </a>
            </div>

            {/* Mobile CTAs */}
            <div className="pt-2 flex flex-col gap-2.5">
              <a 
                href="/request-staff/" 
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3.5 rounded-xl bg-[#BC0605] text-white text-center text-sm font-bold shadow-md hover:bg-[#9C0504]"
              >
                Request Staffing Support
              </a>
              <a 
                href="/apply/" 
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3.5 rounded-xl bg-[#012150] text-white text-center text-sm font-bold hover:bg-[#001637]"
              >
                Submit Candidate Profile
              </a>
            </div>

          </div>
        </div>
      )}
    </header>
  );
}
