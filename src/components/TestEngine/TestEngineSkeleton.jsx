import React from 'react';

export default function TestEngineSkeleton() {
  return (
    <div className="flex h-screen flex-col bg-[#020617] text-white font-sans overflow-hidden">
      {/* Navbar Skeleton */}
      <div className="h-[72px] border-b border-white/5 flex items-center justify-between px-8 bg-[#040B1A]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-800 animate-pulse"></div>
          <div className="w-40 h-6 rounded bg-slate-800 animate-pulse"></div>
        </div>
        <div className="flex items-center gap-6">
          <div className="w-32 h-10 rounded-full bg-slate-800 animate-pulse"></div>
          <div className="w-10 h-10 rounded-full bg-slate-800 animate-pulse"></div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Skeleton */}
        <div className="w-[300px] border-r border-white/5 p-6 bg-[#030917] flex flex-col gap-8 hidden lg:flex">
          <div>
            <div className="w-48 h-6 rounded bg-slate-800 animate-pulse mb-6"></div>
            <div className="grid grid-cols-4 gap-3">
              {[...Array(20)].map((_, i) => (
                <div key={i} className="aspect-square rounded-lg bg-slate-800 animate-pulse"></div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="flex-1 p-8 lg:p-12 flex flex-col bg-[#020617]">
          {/* Question Meta */}
          <div className="flex justify-between items-center mb-8">
            <div className="w-32 h-8 rounded bg-slate-800 animate-pulse"></div>
            <div className="w-24 h-6 rounded bg-slate-800 animate-pulse"></div>
          </div>

          {/* Question Text */}
          <div className="w-full max-w-4xl h-10 rounded bg-slate-800 animate-pulse mb-4"></div>
          <div className="w-3/4 max-w-2xl h-10 rounded bg-slate-800 animate-pulse mb-12"></div>
          
          {/* Options */}
          <div className="space-y-4 max-w-3xl">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-full h-20 rounded-xl bg-slate-800/50 animate-pulse border border-white/5 flex items-center px-6">
                <div className="w-6 h-6 rounded-full bg-slate-700 animate-pulse mr-4"></div>
                <div className="w-1/2 h-4 rounded bg-slate-700 animate-pulse"></div>
              </div>
            ))}
          </div>

          {/* Bottom Actions */}
          <div className="mt-auto flex justify-between max-w-3xl pt-10 border-t border-white/5">
            <div className="w-32 h-12 rounded-lg bg-slate-800 animate-pulse"></div>
            <div className="w-40 h-12 rounded-lg bg-indigo-900/50 animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
