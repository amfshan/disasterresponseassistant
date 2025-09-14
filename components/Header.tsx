
import React from 'react';
import { LogoIcon } from './icons';

export const Header: React.FC = () => {
  return (
    <header className="bg-slate-900/60 backdrop-blur-md border-b border-slate-800 sticky top-0 z-10">
      <div className="container mx-auto px-4 py-3 md:px-8 flex items-center justify-between">
        <div className="flex items-center space-x-3">
            <LogoIcon />
            <h1 className="text-xl md:text-2xl font-bold text-white">
                Disaster Response <span className="text-cyan-400">Assistant</span>
            </h1>
        </div>
        <p className="hidden md:block text-slate-400">AI-Powered Damage Assessment & Guidance</p>
      </div>
    </header>
  );
};
