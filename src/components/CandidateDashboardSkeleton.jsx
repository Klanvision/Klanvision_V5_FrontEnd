import React from 'react';

export default function CandidateDashboardSkeleton() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      {/* Sidebar Skeleton */}
      <div className="w-[280px] bg-white border-r border-slate-200 hidden md:flex flex-col">
        <div className="h-20 flex items-center px-6 border-b border-slate-200">
          <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse"></div>
          <div className="w-32 h-6 rounded bg-slate-200 animate-pulse ml-4"></div>
        </div>
        <div className="p-4 space-y-2 mt-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-12 w-full rounded-xl bg-slate-200 animate-pulse"></div>
          ))}
        </div>
      </div>

      {/* Main Content Skeleton */}
      <div className="flex-1 flex flex-col">
        {/* Header Skeleton */}
        <div className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <div className="w-48 h-8 rounded bg-slate-200 animate-pulse"></div>
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse"></div>
            <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse"></div>
            <div className="w-12 h-12 rounded-full bg-slate-200 animate-pulse"></div>
          </div>
        </div>

        {/* Dashboard Body Skeleton */}
        <div className="p-8 space-y-8 flex-1">
          {/* Welcome Banner */}
          <div className="h-32 w-full rounded-2xl bg-slate-200 animate-pulse"></div>
          
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 w-full rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
            ))}
          </div>

          {/* Activity / Jobs Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-8 w-40 rounded bg-slate-200 animate-pulse"></div>
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 w-full rounded-xl bg-white border border-slate-200 animate-pulse"></div>
              ))}
            </div>
            <div className="space-y-6">
              <div className="h-8 w-40 rounded bg-slate-200 animate-pulse"></div>
              <div className="h-[400px] w-full rounded-2xl bg-white border border-slate-200 animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
